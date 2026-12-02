import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(__dirname, '..', '..');

type AppJson = {
  expo: {
    ios?: {
      privacyManifests?: {
        NSPrivacyAccessedAPITypes?: {
          NSPrivacyAccessedAPIType: string;
          NSPrivacyAccessedAPITypeReasons: string[];
        }[];
        NSPrivacyCollectedDataTypes?: {
          NSPrivacyCollectedDataType: string;
          NSPrivacyCollectedDataTypeTracking: boolean;
        }[];
      };
    };
    plugins?: (string | [string, Record<string, unknown>])[];
  };
};

type EasJson = {
  submit?: {
    'preview-testflight'?: { ios?: { ascAppId?: string; appleTeamId?: string } };
    production?: { ios?: { ascAppId?: string; appleTeamId?: string } };
  };
};

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(REPO_ROOT, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
}

describe('Release configuration conventions', () => {
  it('uses German permission prompts across all plugins in app.json', () => {
    const appJson = readJson<AppJson>('app.json');
    const permissionValues: string[] = [];

    for (const plugin of appJson.expo.plugins ?? []) {
      if (!Array.isArray(plugin) || !plugin[1]) continue;
      const options = plugin[1];
      for (const [key, value] of Object.entries(options)) {
        if (typeof value === 'string' && /permission|description/i.test(key)) {
          permissionValues.push(`${plugin[0]}.${key}: ${value}`);
        }
      }
    }

    expect(permissionValues.length).toBeGreaterThan(0);
    for (const entry of permissionValues) {
      expect(entry).not.toMatch(/\b(needs access to|capture photos|record audio)\b/i);
    }
  });

  it('declares required iOS privacy accessed APIs and collected data types in app.json', () => {
    const appJson = readJson<AppJson>('app.json');
    const manifests = appJson.expo.ios?.privacyManifests;
    const apiTypes = (manifests?.NSPrivacyAccessedAPITypes ?? []).map(
      (entry) => entry.NSPrivacyAccessedAPIType,
    );
    const dataTypes = new Map(
      (manifests?.NSPrivacyCollectedDataTypes ?? []).map((entry) => [
        entry.NSPrivacyCollectedDataType,
        entry.NSPrivacyCollectedDataTypeTracking,
      ]),
    );

    expect(apiTypes).toEqual(
      expect.arrayContaining([
        'NSPrivacyAccessedAPICategoryUserDefaults',
        'NSPrivacyAccessedAPICategoryFileTimestamp',
        'NSPrivacyAccessedAPICategorySystemBootTime',
        'NSPrivacyAccessedAPICategoryDiskSpace',
      ]),
    );

    expect(dataTypes.has('NSPrivacyCollectedDataTypeEmailAddress')).toBe(true);
    expect(dataTypes.has('NSPrivacyCollectedDataTypeCrashData')).toBe(true);
    expect(dataTypes.has('NSPrivacyCollectedDataTypePurchaseHistory')).toBe(true);
    expect(dataTypes.get('NSPrivacyCollectedDataTypeDeviceID')).toBe(true);
    expect(dataTypes.get('NSPrivacyCollectedDataTypeAdvertisingData')).toBe(true);
  });

  it('sets ascAppId on the production iOS submit profile in eas.json', () => {
    const easJson = readJson<EasJson>('eas.json');
    const previewAppId = easJson.submit?.['preview-testflight']?.ios?.ascAppId;
    const prodAppId = easJson.submit?.production?.ios?.ascAppId;

    expect(previewAppId).toBeTruthy();
    expect(prodAppId).toBe(previewAppId);
  });

  it('uses CURRENT_PROJECT_VERSION instead of a hardcoded CFBundleVersion in Watch Info.plist', () => {
    const plist = fs.readFileSync(path.join(REPO_ROOT, 'targets/watch/Info.plist'), 'utf8');

    expect(plist).toContain('<key>CFBundleVersion</key>');
    expect(plist).toContain('<string>$(CURRENT_PROJECT_VERSION)</string>');
    expect(plist).not.toMatch(/<key>CFBundleVersion<\/key>\s*<string>\d+<\/string>/u);
  });
});
