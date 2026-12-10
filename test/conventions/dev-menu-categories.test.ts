import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const APP_SETTINGS_DIR = path.join(REPO_ROOT, 'src/app/settings');
const DEV_FEATURE_DIR = path.join(REPO_ROOT, 'src/features/settings/dev');
const DEV_MENU_PATH = path.join(DEV_FEATURE_DIR, 'dev-tools-screen.tsx');

const CATEGORY_SPECS = [
  {
    labelKey: 'settings.developer.menu.ocr',
    screenTitleKey: 'settings.developer.ocr.title',
    route: '/settings/dev-ocr-inspector',
    screenFile: 'ocr/ocr-inspector-screen.tsx',
    routeFile: 'dev-ocr-inspector.tsx',
    componentName: 'OcrInspectorScreen',
    sourceFiles: ['ocr/ocr-inspector-screen.tsx'],
    markers: ['settings.developer.ocr.selectImage', 'settings.developer.ocr.refreshModelStatus'],
  },
  {
    labelKey: 'settings.developer.menu.environment',
    screenTitleKey: 'settings.developer.environment.title',
    route: '/settings/dev-environment',
    screenFile: 'dev-environment-screen.tsx',
    routeFile: 'dev-environment.tsx',
    componentName: 'DevEnvironmentScreen',
    sourceFiles: ['dev-environment-screen.tsx'],
    markers: [
      'settings.developer.environment.sectionTitle',
      'settings.developer.environment.session',
    ],
  },
  {
    labelKey: 'settings.developer.menu.overrides',
    screenTitleKey: 'settings.developer.overrides.title',
    route: '/settings/dev-overrides',
    screenFile: 'dev-overrides-screen.tsx',
    routeFile: 'dev-overrides.tsx',
    componentName: 'DevOverridesScreen',
    sourceFiles: [
      'dev-overrides-screen.tsx',
      'feature-flag-controls.tsx',
      'tracking-method-controls.tsx',
    ],
    markers: [
      'settings.developer.overrides.premiumAndAds',
      'settings.developer.overrides.featureStatus',
      '<FeatureFlagControls />',
      'settings.developer.overrides.analytics.title',
      '<TrackingMethodControls />',
      'settings.developer.overrides.analytics.reset',
      'settings.developer.overrides.toggleTitle',
    ],
  },
  {
    labelKey: 'settings.developer.menu.aiModels',
    screenTitleKey: 'settings.developer.aiModelTest.title',
    route: '/settings/dev-ai-models',
    screenFile: 'ai-model-test-screen.tsx',
    routeFile: 'dev-ai-models.tsx',
    componentName: 'AiModelTestScreen',
    sourceFiles: ['ai-model-test-screen.tsx'],
    markers: [
      'settings.developer.aiModelTest.providerSection',
      'settings.developer.aiModelTest.modelId',
      'settings.developer.aiModelTest.testPromptTitle',
    ],
  },
  {
    labelKey: 'settings.developer.menu.data',
    screenTitleKey: 'settings.developer.data.title',
    route: '/settings/dev-data',
    screenFile: 'dev-data-screen.tsx',
    routeFile: 'dev-data.tsx',
    componentName: 'DevDataScreen',
    sourceFiles: ['dev-data-screen.tsx'],
    markers: [
      'settings.developer.data.localDatabase',
      'settings.developer.data.offDump',
      'settings.developer.data.reload',
      'settings.developer.data.deleteDatabase',
      'settings.developer.data.refreshNow',
      'settings.developer.data.reinstallBaseline',
      'settings.developer.data.checkIntegrity',
      'settings.developer.data.openSyncDiagnostics',
      "router.push('/settings/sync-debug')",
    ],
  },
  {
    labelKey: 'settings.developer.menu.lifecycle',
    screenTitleKey: 'settings.developer.lifecycle.title',
    route: '/settings/dev-lifecycle',
    screenFile: 'dev-lifecycle-screen.tsx',
    routeFile: 'dev-lifecycle.tsx',
    componentName: 'DevLifecycleScreen',
    sourceFiles: ['dev-lifecycle-screen.tsx'],
    markers: ['settings.developer.lifecycle.session', 'settings.developer.lifecycle.events'],
  },
  {
    labelKey: 'settings.developer.menu.telemetry',
    screenTitleKey: 'settings.developer.menu.telemetry',
    route: '/settings/dev-telemetry',
    screenFile: 'dev-telemetry-screen.tsx',
    routeFile: 'dev-telemetry.tsx',
    componentName: 'DevTelemetryScreen',
    sourceFiles: ['dev-telemetry-screen.tsx'],
    markers: [
      'settings.developer.telemetry.testSignals',
      'settings.developer.telemetry.sendSentryTestError',
      'settings.developer.telemetry.sendTestNotification',
      'settings.developer.telemetry.sendObserveTestEvent',
      'settings.developer.telemetry.checkPosthogConnection',
      'settings.developer.telemetry.sendTelemetryTestEvent',
    ],
  },
  {
    labelKey: 'settings.developer.menu.previews',
    screenTitleKey: 'settings.developer.previews.title',
    route: '/settings/dev-previews',
    screenFile: 'dev-previews-screen.tsx',
    routeFile: 'dev-previews.tsx',
    componentName: 'DevPreviewsScreen',
    sourceFiles: ['dev-previews-screen.tsx'],
    markers: [
      'settings.developer.previews.sectionTitle',
      'settings.developer.previews.designSystem',
      'settings.developer.previews.draxDemo',
      'settings.developer.previews.authPreview',
      'settings.developer.previews.receiptScanner',
      'settings.developer.previews.plusPaywall',
      'settings.developer.previews.aiPaywall',
      "router.push('/settings/design-system')",
      "router.push('/settings/drax-demo')",
      "router.push('/settings/auth-preview')",
      "pathname: '/settings/plus-and-ai', params: { tier: 'plus' }",
      "pathname: '/settings/plus-and-ai', params: { tier: 'ai' }",
    ],
  },
] as const;

const menuSource = fs.readFileSync(DEV_MENU_PATH, 'utf8');

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (
    ts.isAsExpression(current) ||
    ts.isTypeAssertionExpression(current) ||
    ts.isParenthesizedExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function getStringProperty(object: ts.ObjectLiteralExpression, name: string): string | undefined {
  const property = object.properties.find(
    (candidate): candidate is ts.PropertyAssignment =>
      ts.isPropertyAssignment(candidate) &&
      ts.isIdentifier(candidate.name) &&
      candidate.name.text === name,
  );
  const initializer = property && unwrapExpression(property.initializer);
  return initializer && ts.isStringLiteral(initializer) ? initializer.text : undefined;
}

function parseCategoryEntries(source: string): Array<{ labelKey: string; route: string }> {
  const sourceFile = ts.createSourceFile(
    DEV_MENU_PATH,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const declaration = sourceFile.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find(
      (candidate) => ts.isIdentifier(candidate.name) && candidate.name.text === 'DEV_CATEGORIES',
    );
  const initializer = declaration?.initializer && unwrapExpression(declaration.initializer);
  if (!initializer || !ts.isArrayLiteralExpression(initializer)) return [];

  return initializer.elements.flatMap((element) => {
    if (!ts.isObjectLiteralExpression(element)) return [];
    const labelKey = getStringProperty(element, 'labelKey');
    const route = getStringProperty(element, 'route');
    return labelKey && route ? [{ labelKey, route }] : [];
  });
}

const categoryEntries = parseCategoryEntries(menuSource);

describe('Dev-Menü-Kategorien', () => {
  it('definiert acht Kategorien mit gültigen Route-Wrappern', () => {
    expect(categoryEntries).toEqual(
      CATEGORY_SPECS.map(({ labelKey, route }) => ({ labelKey, route })),
    );

    for (const category of CATEGORY_SPECS) {
      const routeSource = fs.readFileSync(path.join(APP_SETTINGS_DIR, category.routeFile), 'utf8');
      expect(routeSource).toContain(
        `@/features/settings/dev/${category.screenFile.replace('.tsx', '')}`,
      );
      expect(routeSource).toContain(`return <${category.componentName} />`);
    }
  });

  it('rendert nur den Kategorie-Index ohne generischen Aktionen-Sammelpunkt', () => {
    expect(menuSource).toContain('router.push(category.route)');
    expect(menuSource).toContain('<SettingsGroup>');
    expect(menuSource).toContain('<SettingsRow');
    expect(menuSource).not.toContain('<Card');
    expect(menuSource).not.toContain('<Button');
    expect(menuSource).not.toContain('<SectionHeading');
    expect(menuSource).not.toContain('title="Aktionen"');
  });

  it('ordnet jede ausgelagerte Karte und Aktion genau einem Zielscreen zu', () => {
    const categorySources = new Map(
      CATEGORY_SPECS.map((category) => [
        category,
        category.sourceFiles.map((file) =>
          fs.readFileSync(path.join(DEV_FEATURE_DIR, file), 'utf8'),
        ),
      ]),
    );

    for (const category of CATEGORY_SPECS) {
      const sources = categorySources.get(category) ?? [];
      const source = sources.join('\n');
      expect(source).toContain(`title={t('${category.screenTitleKey}')}`);
      expect(source).toContain(
        "back={{ label: t('settings.developer.title'), href: '/settings/dev' }}",
      );
      expect(source).not.toContain('<ContentCard title="Aktionen">');

      for (const marker of category.markers) {
        const owners = CATEGORY_SPECS.filter((candidate) =>
          categorySources
            .get(candidate)
            ?.some((candidateSource) => candidateSource.includes(marker)),
        );
        expect(owners).toHaveLength(1);
        expect(owners[0]).toBe(category);
      }
    }
  });
});
