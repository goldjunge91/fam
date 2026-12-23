import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AESEncryptionKey,
  AESKeySize,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const LEGACY_KEY = 'fam.supabase-auth.encryption-key.v1';
const PAYLOAD_PREFIX = 'v2:';

function projectKey(storageKey: string): string {
  return `fam.supabase-auth.encryption-key.v2.${storageKey}`;
}

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions =
  Platform.OS === 'ios'
    ? {
        // Auto-refresh stops while inactive, so iOS only needs this key while
        // unlocked. The device-only class also excludes migration via backup.
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }
    : {};
const PKCE_FLOW_INDEX_SUFFIX = '-flows-code-verifier';
const PKCE_VERIFIER_SUFFIX = '-code-verifier';

function getAuthStorageKey(key: string): string {
  if (key.endsWith(PKCE_FLOW_INDEX_SUFFIX)) {
    return key.slice(0, -PKCE_FLOW_INDEX_SUFFIX.length);
  }
  if (key.endsWith(PKCE_VERIFIER_SUFFIX)) {
    const flowMarker = key.lastIndexOf('-flow-');
    return flowMarker === -1
      ? key.slice(0, -PKCE_VERIFIER_SUFFIX.length)
      : key.slice(0, flowMarker);
  }
  if (key.endsWith('-user')) return key.slice(0, -'-user'.length);
  return key;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function encodeUtf8(value: string): string {
  return bytesToBase64(new TextEncoder().encode(value));
}

function decodeUtf8(value: string): string {
  return new TextDecoder().decode(base64ToBytes(value));
}

/**
 * Supabase Auth storage with the session encrypted at rest.
 *
 * The AES-256-GCM key lives in SecureStore; the encrypted session lives in
 * AsyncStorage. SecureStore is intentionally used only for the small key,
 * while AsyncStorage holds the arbitrarily sized ciphertext.
 */
export class LocalSupabaseSessionStorage {
  private readonly encryptionKeys = new Map<string, Promise<AESEncryptionKey>>();
  private unreadableSession: string | null = null;

  get hasUnreadableSession(): boolean {
    return this.unreadableSession !== null;
  }

  private async loadOrCreateEncryptionKey(name: string): Promise<AESEncryptionKey> {
    const storedKey = await SecureStore.getItemAsync(name);
    if (storedKey) return AESEncryptionKey.import(storedKey, 'base64');

    const key = await AESEncryptionKey.generate(AESKeySize.AES256);
    await SecureStore.setItemAsync(name, await key.encoded('base64'), SECURE_STORE_OPTIONS);
    return key;
  }

  private async getEncryptionKey(name: string): Promise<AESEncryptionKey> {
    const cached = this.encryptionKeys.get(name);
    if (cached) return cached;
    const loading = this.loadOrCreateEncryptionKey(name);
    this.encryptionKeys.set(name, loading);
    try {
      return await loading;
    } catch (error) {
      if (this.encryptionKeys.get(name) === loading) this.encryptionKeys.delete(name);
      throw error;
    }
  }

  async getItem(key: string): Promise<string | null> {
    const encrypted = await AsyncStorage.getItem(key);
    if (encrypted === null) return null;

    // Alte Sitzungen behalten ihren Schlüssel bis zum nächsten regulären Schreibzugriff.
    const storageKey = getAuthStorageKey(key);
    const scoped = encrypted.startsWith(PAYLOAD_PREFIX);
    const storedKey = await SecureStore.getItemAsync(scoped ? projectKey(storageKey) : LEGACY_KEY);
    if (storedKey) {
      try {
        const encryptionKey = await AESEncryptionKey.import(storedKey, 'base64');
        const sealedData = AESSealedData.fromCombined(
          scoped ? encrypted.slice(PAYLOAD_PREFIX.length) : encrypted,
        );
        const plaintext = await aesDecryptAsync(sealedData, encryptionKey, { output: 'base64' });
        if (typeof plaintext === 'string') {
          const value = decodeUtf8(plaintext);
          if (key === this.unreadableSession) this.unreadableSession = null;
          return value;
        }
      } catch {
        // Verschlüsselten Eintrag behalten. Speicherzugriffe außerhalb dieses Blocks bleiben wiederholbar.
      }
    }

    if (key === storageKey) this.unreadableSession = key;
    return null;
  }

  async setItem(key: string, value: string): Promise<void> {
    const encryptionKey = await this.getEncryptionKey(projectKey(getAuthStorageKey(key)));
    const sealedData = await aesEncryptAsync(encodeUtf8(value), encryptionKey);
    await AsyncStorage.setItem(key, PAYLOAD_PREFIX + (await sealedData.combined('base64')));
    if (key === this.unreadableSession) this.unreadableSession = null;
  }

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    if (key === this.unreadableSession) this.unreadableSession = null;

    const storageKey = getAuthStorageKey(key);
    const remaining = (await AsyncStorage.getAllKeys()).map(getAuthStorageKey);
    if (remaining.includes(storageKey)) return;

    const name = projectKey(storageKey);
    this.encryptionKeys.delete(name);
    await SecureStore.deleteItemAsync(name);
    // Der alte Schlüssel kann noch zu Sitzungen oder Anmeldevorgängen anderer Projekte gehören.
    if (!remaining.some((entry) => entry.startsWith('sb-') && entry.endsWith('-auth-token'))) {
      await SecureStore.deleteItemAsync(LEGACY_KEY);
    }
  }
}
