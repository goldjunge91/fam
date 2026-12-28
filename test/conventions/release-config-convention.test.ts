import fs from 'node:fs';
import path from 'node:path';
import { checkProductionEnvironment } from '../../scripts/ios-release-environment';

const REPO_ROOT = path.resolve(__dirname, '..', '..');

type AppJson = {
  expo: {
    ios?: {
      privacyManifests?: {
        NSPrivacyTracking?: boolean;
        NSPrivacyTrackingDomains?: string[];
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
  build: { production: { ios: { env?: { USE_CCACHE?: string } } } };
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
  it('disables the incompatible compiler wrapper for the production iOS watch target', () => {
    expect(readJson<EasJson>('eas.json').build.production.ios.env?.USE_CCACHE).toBe('0');
  });

  it('rejects missing production configuration and a test-store key', () => {
    const url = 'EXPO_PUBLIC_SUPABASE_URL=https://ivvebtqasotqpikuydov.supabase.co';
    const keys =
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example\nEXPO_PUBLIC_REVENUECAT_IOS_API_KEY=appl_example';
    expect(checkProductionEnvironment(keys).problems).toHaveLength(1);
    expect(checkProductionEnvironment(url).problems).toHaveLength(2);
    const valid = [url, keys, 'EXPO_PUBLIC_ADS_ENABLED=false'].join('\n');
    expect(checkProductionEnvironment(valid.replace('false', 'true')).problems).toHaveLength(1);
    expect(checkProductionEnvironment(valid).problems).toEqual([]);
    const conflicting = `${valid}\nEXPO_PUBLIC_DEV_TOOLS=true\nEXPO_PUBLIC_DEV_TOOLS=false`;
    expect(checkProductionEnvironment(conflicting).problems).toEqual([
      'EXPO_PUBLIC_DEV_TOOLS muss in Produktion ausgeschaltet bleiben.',
    ]);
    expect(checkProductionEnvironment(valid.replace('appl_', 'test_')).problems).toHaveLength(1);
    expect(checkProductionEnvironment(valid.replace('https:', 'http:')).problems).toHaveLength(1);
  });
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
    expect(manifests?.NSPrivacyCollectedDataTypes).toContainEqual({
      NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeName',
      NSPrivacyCollectedDataTypeLinked: true,
      NSPrivacyCollectedDataTypeTracking: false,
      NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
    });
    expect(dataTypes.has('NSPrivacyCollectedDataTypeCrashData')).toBe(true);
    expect(dataTypes.has('NSPrivacyCollectedDataTypePurchaseHistory')).toBe(true);
    expect(dataTypes.get('NSPrivacyCollectedDataTypeDeviceID')).toBe(false);
    expect(dataTypes.has('NSPrivacyCollectedDataTypeAdvertisingData')).toBe(false);
    expect(manifests?.NSPrivacyTracking).toBe(false);
    expect(manifests?.NSPrivacyTrackingDomains ?? []).toEqual([]);
    expect(dataTypes.has('NSPrivacyCollectedDataTypeHealthAndFitness')).toBe(false);
    for (const type of ['Health', 'Fitness', 'PhotosorVideos', 'OtherUserContent']) {
      expect(dataTypes.get(`NSPrivacyCollectedDataType${type}`)).toBe(false);
    }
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
