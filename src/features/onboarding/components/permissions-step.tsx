import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Linking, Switch, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, Press, Txt } from '@/constants/ui';
import { AiConsentSwitch } from '@/features/ai-consent/ai-consent-switch';
import { useMicrophonePermission } from '@/lib/platform/microphone-permissions';
import {
  getNotificationPermissionStatus,
  type NotificationPermissionStatus,
  requestNotificationPermissions,
} from '@/lib/platform/notifications';
import { useOnboarding } from '../onboarding-store';

// Defensiver Import: expo-camera ist nur in einem nativen Dev-Build verfügbar.
// Gleiches Hook-Pattern wie in barcode-scanner-modal.tsx, damit der Systemdialog
// wirklich über die native Kamera-API ausgelöst wird.
type CameraPermission = { granted: boolean; canAskAgain: boolean };
type CameraPermissionHook = () => [
  CameraPermission | null,
  () => Promise<CameraPermission>,
  () => Promise<CameraPermission>,
];

let useCameraPermissionsHook: CameraPermissionHook = () => [
  null,
  async () => ({ granted: false, canAskAgain: false }),
  async () => ({ granted: false, canAskAgain: false }),
];
try {
  const ExpoCamera = require('expo-camera');
  if (ExpoCamera?.useCameraPermissions) {
    useCameraPermissionsHook = ExpoCamera.useCameraPermissions;
  }
} catch {
  // Kein natives Modul verfügbar (z. B. Expo Go) — Fallback bleibt aktiv.
}

interface PermissionsStepFormProps {
  onNext: () => void;
  onSkip: () => void;
}

const styles = StyleSheet.create((theme) => ({
  root: {
    gap: theme.space.lg,
  },
  list: {
    gap: theme.space.sm,
    marginTop: theme.space.xs,
  },
  card: {
    padding: theme.space.lg,
    borderWidth: theme.borderWidth.base,
    borderRadius: theme.radius.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  text: {
    flex: 1,
    paddingRight: theme.space.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.space.sm,
    marginTop: theme.space.lg,
  },
  flex: {
    flex: 1,
  },
}));

export function PermissionsStepForm({ onNext, onSkip }: PermissionsStepFormProps) {
  const { t } = useTranslation();
  const { updatePermissionsData } = useOnboarding();
  const [cameraPermission, requestCameraPermission, getCameraPermission] =
    useCameraPermissionsHook();
  const [microphonePermission, requestMicrophonePermission] = useMicrophonePermission();
  const [locationPermission, requestLocationPermission, getLocationPermission] =
    Location.useForegroundPermissions();

  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionStatus>({
      granted: false,
      canAskAgain: true,
    });

  useEffect(() => {
    let active = true;

    async function refreshNotifications() {
      const nextStatus = await getNotificationPermissionStatus();
      if (active) setNotificationPermission(nextStatus);
    }

    void refreshNotifications();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') void refreshNotifications();
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState !== 'active') return;
      void getCameraPermission();
      void getLocationPermission();
    });

    return () => subscription.remove();
  }, [getCameraPermission, getLocationPermission]);

  // Spiegelt den echten Systemstatus wider, sobald einmal abgefragt wurde.
  const notifications = notificationPermission.granted;
  const camera = cameraPermission?.granted ?? false;
  const microphone = microphonePermission?.granted ?? false;
  const location = locationPermission?.granted ?? false;

  const handleToggleNotifications = async (value: boolean) => {
    if (!value) {
      if (notifications) Linking.openSettings();
      return;
    }
    if (!notificationPermission.canAskAgain) {
      Linking.openSettings();
      return;
    }
    // Löst den echten System-Dialog sofort beim Umschalten aus, nicht erst bei "Weiter".
    await requestNotificationPermissions();
    setNotificationPermission(await getNotificationPermissionStatus());
  };

  // Apps können iOS/Android-Berechtigungen nicht selbst zurücknehmen — beim
  // Versuch, eine bereits erteilte Berechtigung auszuschalten, bleibt nur der
  // Weg über die Systemeinstellungen.
  const handleToggleCamera = async (value: boolean) => {
    if (!value) {
      if (camera) Linking.openSettings();
      return;
    }
    if (cameraPermission != null && !cameraPermission.canAskAgain) {
      Linking.openSettings();
      return;
    }
    // Löst den echten Kamera-Permission-Dialog sofort beim Umschalten aus.
    await requestCameraPermission();
  };

  const handleToggleLocation = async (value: boolean) => {
    if (!value) {
      if (location) Linking.openSettings();
      return;
    }
    if (locationPermission != null && !locationPermission.canAskAgain) {
      Linking.openSettings();
      return;
    }
    await requestLocationPermission();
  };

  const handleToggleMicrophone = async (value: boolean) => {
    if (!value) {
      if (microphone) Linking.openSettings();
      return;
    }
    if (microphonePermission != null && !microphonePermission.canAskAgain) {
      Linking.openSettings();
      return;
    }
    await requestMicrophonePermission();
  };

  const handleNext = () => {
    updatePermissionsData({
      notificationsRequested: notifications,
      cameraRequested: camera,
      microphoneRequested: microphone,
      locationRequested: location,
    });
    onNext();
  };

  return (
    <View style={styles.root}>
      <AccessibleHeading label={t('onboarding.permissions.heading')} />
      <Txt variant="body" tone="secondary">
        {t('onboarding.permissions.description')}
      </Txt>

      <View style={styles.list}>
        <Press
          onPress={() => void handleToggleNotifications(!notifications)}
          accessibilityRole="switch"
          accessibilityLabel={t('onboarding.permissions.notifications.label')}
          accessibilityState={{ checked: notifications }}
          haptic="selection"
          selected={notifications}
          style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <Txt variant="body" weight="700" tone="primary">
                🔔 {t('onboarding.permissions.notifications.label')}
              </Txt>
              <Txt variant="label" tone="secondary">
                {t('onboarding.permissions.notifications.description')}
              </Txt>
            </View>
            <Switch value={notifications} accessible={false} pointerEvents="none" />
          </View>
        </Press>

        <Press
          onPress={() => void handleToggleCamera(!camera)}
          accessibilityRole="switch"
          accessibilityLabel={t('onboarding.permissions.camera.label')}
          accessibilityState={{ checked: camera }}
          haptic="selection"
          selected={camera}
          style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <Txt variant="body" weight="700" tone="primary">
                📷 {t('onboarding.permissions.camera.label')}
              </Txt>
              <Txt variant="label" tone="secondary">
                {t('onboarding.permissions.camera.description')}
              </Txt>
            </View>
            <Switch value={camera} accessible={false} pointerEvents="none" />
          </View>
        </Press>

        <Press
          onPress={() => void handleToggleMicrophone(!microphone)}
          accessibilityRole="switch"
          accessibilityLabel={t('onboarding.permissions.microphone.label')}
          accessibilityState={{ checked: microphone }}
          haptic="selection"
          selected={microphone}
          style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <Txt variant="body" weight="700" tone="primary">
                🎙️ {t('onboarding.permissions.microphone.label')}
              </Txt>
              <Txt variant="label" tone="secondary">
                {t('onboarding.permissions.microphone.description')}
              </Txt>
            </View>
            <Switch value={microphone} accessible={false} pointerEvents="none" />
          </View>
        </Press>

        <Press
          onPress={() => void handleToggleLocation(!location)}
          accessibilityRole="switch"
          accessibilityLabel={t('onboarding.permissions.location.label')}
          accessibilityState={{ checked: location }}
          haptic="selection"
          selected={location}
          style={styles.card}>
          <View style={styles.row}>
            <View style={styles.text}>
              <Txt variant="body" weight="700" tone="primary">
                📍 {t('onboarding.permissions.location.label')}
              </Txt>
              <Txt variant="label" tone="secondary">
                {t('onboarding.permissions.location.description')}
              </Txt>
            </View>
            <Switch value={location} accessible={false} pointerEvents="none" />
          </View>
        </Press>
        <View style={styles.card}>
          <AiConsentSwitch onboarding />
        </View>
      </View>

      <View style={styles.buttonRow}>
        <View style={styles.flex}>
          <Button title={t('onboarding.permissions.next')} onPress={handleNext} />
        </View>
        <View style={styles.flex}>
          <Button title={t('onboarding.permissions.skip')} variant="secondary" onPress={onSkip} />
        </View>
      </View>
    </View>
  );
}
