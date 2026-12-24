import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';
import type { ReactNode, Ref } from 'react';
import {
  Alert,
  Keyboard,
  type KeyboardEvent,
  type PressableProps,
  type TextInputProps,
} from 'react-native';
import type { ReportTarget } from '@/features/feedback/report-content-sheet';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';
import { AI_ASSISTANT_RECIPE_INTENT_CASES } from '../../../../test/contracts/ai-assistant-recipe-intent';
import { useAssistantAccess } from '../hooks/use-assistant-access';
import { useAssistantThreads } from '../hooks/use-assistant-threads';
import type { AssistantReply, AssistantThread } from '../types';
import { AssistantScreen, getAssistantKeyboardBehavior } from './assistant-screen';

async function chooseShoppingMode(label = 'Nein, nur aus dem Vorrat') {
  const choice = jest
    .mocked(Alert.alert)
    .mock.calls.at(-1)?.[2]
    ?.find((button) => button.text === label);
  expect(choice).toBeDefined();
  await act(async () => choice?.onPress?.());
}

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockScrollToEnd = jest.fn();
const mockLoadThreads = jest.fn();
const mockSaveThreads = jest.fn();
const mockDeleteAssistantThread = jest.fn();
const mockGetCreditStatus = jest.fn();
const mockSendMessage = jest.fn();
const mockInvokeGateway = jest.fn();
const mockApplyProposal = jest.fn();
const mockApplyIngredientSwap = jest.fn();
const mockApplyShoppingList = jest.fn();
const mockAddShoppingItem = jest.fn();
const mockRestorePurchases = jest.fn();
const mockRefreshPremium = jest.fn();
const mockSyncEntitlement = jest.fn();
const mockPollEntitlement = jest.fn();
const mockInvalidate = jest.fn();
const mockRequestImagePermission = jest.fn();
const mockLaunchImageLibrary = jest.fn();
const mockGetDocument = jest.fn();
const mockEncodeAttachments = jest.fn();
let mockAssistantLanguage: 'de' | 'en' = 'de';
let mockUserId: string | null = 'user-1';
let mockHouseholdId: string | null = 'household-1';
let mockHasAI = true;
let mockThreads: AssistantThread[] = [];
let mockInventoryItems: LocalInventoryItem[] = [];
let mockRouteParams: Record<string, string | string[]> = {};
let mockReportTarget: ReportTarget | null = null;

jest.mock('@/features/feedback/report-content-sheet', () => ({
  ReportContentSheet: ({ target }: { target: ReportTarget | null }) => {
    mockReportTarget = target;
    return null;
  },
}));

type MockTheme = {
  space: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number };
  radius: { sm: number; md: number; lg: number; pill: number };
  backgroundElement: string;
  backgroundSoft: string;
  accent: string;
  text: string;
};
type MockButtonProps = Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityLabel'> & {
  title: string;
  children?: ReactNode;
};
type MockHeaderProps = { header: { title: string; trailing?: ReactNode }; children: ReactNode };

jest.mock('@/features/ai-consent/ai-consent', () => ({
  ensureAiConsent: jest.fn().mockResolvedValue(true),
}));

jest.mock('@shopify/flash-list', () => {
  const React = require('react');
  const { ScrollView: NativeScrollView } = require('react-native');
  const FlashList = React.forwardRef(
    (
      {
        data,
        renderItem,
        ListHeaderComponent,
        ListEmptyComponent,
        maintainVisibleContentPosition,
        testID,
      }: {
        data: unknown[];
        renderItem: (args: { item: unknown }) => ReactNode;
        ListHeaderComponent?: ReactNode;
        ListEmptyComponent?: ReactNode | (() => ReactNode);
        maintainVisibleContentPosition?: {
          autoscrollToBottomThreshold?: number;
          startRenderingFromBottom?: boolean;
        };
        testID?: string;
      },
      ref: Ref<unknown>,
    ) => {
      React.useImperativeHandle(ref, () => ({
        scrollToEnd: (...args: unknown[]) => mockScrollToEnd(...args),
      }));
      return React.createElement(
        NativeScrollView,
        { testID, maintainVisibleContentPosition },
        ListHeaderComponent,
        data.length
          ? data.map((item, index) =>
              React.createElement(React.Fragment, { key: index }, renderItem({ item })),
            )
          : typeof ListEmptyComponent === 'function'
            ? React.createElement(ListEmptyComponent)
            : ListEmptyComponent,
      );
    },
  );
  return {
    FlashList,
  };
});

jest.mock('react-i18next', () => {
  const translate = (language: 'de' | 'en', key: string, options?: Record<string, unknown>) => {
    const [namespace, ...segments] = key.split('.');
    const loadedCatalog =
      namespace === 'common'
        ? language === 'de'
          ? require('@/i18n/features/common.de.json')
          : require('@/i18n/features/common.en.json')
        : namespace === 'feedback'
          ? language === 'de'
            ? require('@/i18n/features/feedback.de.json')
            : require('@/i18n/features/feedback.en.json')
          : language === 'de'
            ? require('@/i18n/features/ai-assistant.de.json')
            : require('@/i18n/features/ai-assistant.en.json');
    const mockCatalog = loadedCatalog.default ?? loadedCatalog;
    const resolveValue = (path: string[]) =>
      path.reduce<unknown>((current, segment) => {
        if (typeof current !== 'object' || current === null) return undefined;
        return (current as Record<string, unknown>)[segment];
      }, mockCatalog);
    let value = resolveValue(segments);
    if (typeof value !== 'string' && typeof options?.count === 'number') {
      const suffix = options.count === 1 ? 'one' : 'other';
      const lastSegment = segments.at(-1);
      value = lastSegment
        ? resolveValue([...segments.slice(0, -1), `${lastSegment}_${suffix}`])
        : undefined;
    }
    if (typeof value !== 'string') return key;
    return value.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, name: string) =>
      String(options?.[name] ?? ''),
    );
  };

  const translations = {
    de: (key: string, options?: Record<string, unknown>) => translate('de', key, options),
    en: (key: string, options?: Record<string, unknown>) => translate('en', key, options),
  };

  return {
    initReactI18next: jest.requireActual('react-i18next').initReactI18next,
    useTranslation: () => ({
      i18n: {
        language: mockAssistantLanguage,
        getFixedT: (language: 'de' | 'en') => translations[language],
      },
      t: translations[mockAssistantLanguage],
    }),
  };
});
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: (...args: unknown[]) => mockInvalidate(...args) }),
  useQuery: () => ({ data: null }),
}));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: () => mockRouterBack(),
  },
  useLocalSearchParams: () => mockRouteParams,
}));
jest.mock('@/features/recipes/components/recipe-preview-card', () => {
  const React = require('react');
  const { Pressable: NativePressable, Text: NativeText } = require('react-native');
  return {
    RecipePreviewCard: ({
      title,
      onPress,
      language,
    }: {
      title: string;
      onPress: () => void;
      language?: 'de' | 'en';
    }) =>
      React.createElement(
        NativePressable,
        { accessibilityRole: 'button', accessibilityLabel: title, onPress },
        React.createElement(NativeText, null, title),
        language
          ? React.createElement(NativeText, null, language === 'de' ? 'Rezept' : 'Recipe')
          : null,
      ),
  };
});
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: (...args: unknown[]) => mockRequestImagePermission(...args),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibrary(...args),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockGetDocument(...args),
}));
jest.mock('react-native-unistyles', () => ({
  StyleSheet: {
    create: (factory: (theme: MockTheme) => unknown) =>
      factory({
        space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 },
        radius: { sm: 8, md: 12, lg: 16, pill: 999 },
        backgroundElement: '#fff',
        backgroundSoft: '#eee',
        accent: '#a56',
        text: '#222',
      }),
  },
}));
jest.mock('@/components/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      accent: '#a56',
      background: '#fff',
      backgroundSoft: '#eee',
      danger: '#c33',
      onAccent: '#fff',
    },
  }),
}));
jest.mock('@/components/layout/hub-screen', () => ({
  HubScreen: ({ header, children }: MockHeaderProps) => {
    const React = require('react');
    const { Text: NativeText, View: NativeView } = require('react-native');
    return React.createElement(
      NativeView,
      null,
      React.createElement(NativeText, null, header.title),
      header.trailing,
      children,
    );
  },
}));
jest.mock('@/components/layout/back-button', () => ({
  BackButton: ({ label, onPress }: { label: string; onPress?: () => void }) => {
    const React = require('react');
    const { Pressable: NativePressable, Text: NativeText } = require('react-native');
    return React.createElement(
      NativePressable,
      { accessibilityRole: 'button', onPress: onPress ?? jest.fn() },
      React.createElement(NativeText, null, label),
    );
  },
}));
jest.mock('@/constants/ui', () => {
  const React = require('react');
  const {
    Pressable: NativePressable,
    Text: NativeText,
    TextInput: NativeInput,
    View: NativeView,
  } = require('react-native');
  const Button = ({ title, accessibilityLabel, onPress, disabled, children }: MockButtonProps) =>
    React.createElement(
      NativePressable,
      {
        accessibilityRole: 'button',
        accessibilityLabel: accessibilityLabel ?? title,
        disabled,
        onPress,
      },
      children ?? React.createElement(NativeText, null, title),
    );
  return {
    Button,
    Card: ({ children }: { children: ReactNode }) =>
      React.createElement(NativeView, null, children),
    IconButton: ({
      accessibilityLabel,
      onPress,
      disabled,
    }: {
      accessibilityLabel: string;
      onPress: () => void;
      disabled?: boolean;
    }) =>
      React.createElement(
        NativePressable,
        { accessibilityRole: 'button', accessibilityLabel, onPress, disabled },
        React.createElement(NativeText, null, accessibilityLabel),
      ),
    Badge: ({
      label,
      tone,
      icon,
      solid,
    }: {
      label: string;
      tone?: string;
      icon?: string;
      solid?: boolean;
    }) =>
      React.createElement(
        NativeText,
        {
          accessibilityLabel: `${label} (${tone ?? 'pantry'}, ${icon ?? 'none'}, ${solid ? 'solid' : 'soft'})`,
        },
        label,
      ),
    Pill: ({ label }: { label: string }) => React.createElement(NativeText, null, label),
    Press: ({
      children,
      onPress,
      onLongPress,
      accessibilityLabel,
      accessibilityRole,
      disabled,
    }: Pick<
      PressableProps,
      | 'children'
      | 'onPress'
      | 'onLongPress'
      | 'accessibilityLabel'
      | 'accessibilityRole'
      | 'disabled'
    >) =>
      React.createElement(
        NativePressable,
        {
          accessibilityRole: accessibilityRole ?? 'button',
          accessibilityLabel,
          onPress,
          onLongPress,
          disabled,
        },
        children,
      ),
    Surface: ({ children }: { children: ReactNode }) =>
      React.createElement(NativeView, null, children),
    TextField: (props: TextInputProps) => React.createElement(NativeInput, props),
    Txt: ({ accessibilityRole, children }: { accessibilityRole?: 'header'; children: ReactNode }) =>
      React.createElement(NativeText, { accessibilityRole }, children),
  };
});
jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: mockUserId ? { user: { id: mockUserId } } : null }),
}));
jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: mockHouseholdId }),
}));
jest.mock('@/features/inventory/use-inventory-items', () => ({
  useInventoryItems: () => ({ data: mockInventoryItems }),
}));
jest.mock('@/features/premium/premium-provider', () => ({
  usePremium: () => ({ hasAI: mockHasAI, refresh: mockRefreshPremium }),
}));
jest.mock('@/features/premium/household-entitlement-sync', () => ({
  pollHouseholdUntilEntitlementActive: (...args: unknown[]) => mockPollEntitlement(...args),
}));
jest.mock('@/features/premium/revenuecat-entitlement-sync', () => ({
  syncRevenueCatAiEntitlement: (...args: unknown[]) => mockSyncEntitlement(...args),
}));
jest.mock('@/features/recipes/data/household-recipe-images', () => ({
  useRecipeCoverUrl: () => ({ data: null }),
}));
jest.mock('@/lib/backend/revenuecat', () => ({
  hasAIEntitlement: jest.fn((customerInfo: { active?: boolean }) => customerInfo.active === true),
  restorePurchases: (...args: unknown[]) => mockRestorePurchases(...args),
}));
jest.mock('@/lib/db/local-client', () => ({ getDatabase: jest.fn() }));
jest.mock('@/features/shopping-list/hooks/use-shopping-list-mutations', () => ({
  useAddShoppingItem: () => ({ mutateAsync: (...args: unknown[]) => mockAddShoppingItem(...args) }),
}));
jest.mock('../data/apply-meal-plan-proposal', () => ({
  ApplyMealPlanProposalError: class extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  },
  applyAssistantMealPlanProposal: (...args: unknown[]) => mockApplyProposal(...args),
}));
jest.mock('../data/apply-ingredient-swap-proposal', () => ({
  ApplyIngredientSwapProposalError: class extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  },
  applyAssistantIngredientSwapProposal: (...args: unknown[]) => mockApplyIngredientSwap(...args),
}));
jest.mock('../data/apply-shopping-list-proposal', () => ({
  applyAssistantShoppingListProposal: (...args: unknown[]) => mockApplyShoppingList(...args),
}));
jest.mock('../data/assistant-api', () => ({
  getAiCreditStatus: (...args: unknown[]) => mockGetCreditStatus(...args),
  sendAssistantMessage: (...args: unknown[]) => mockSendMessage(...args),
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({ functions: { invoke: mockInvokeGateway } }),
}));
jest.mock('../data/assistant-attachments', () => ({
  encodeAssistantAttachments: (...args: unknown[]) => mockEncodeAttachments(...args),
}));
jest.mock('../data/assistant-storage', () => ({
  deleteAssistantThread: (...args: unknown[]) => mockDeleteAssistantThread(...args),
  loadAssistantThreads: (...args: unknown[]) => mockLoadThreads(...args),
  saveAssistantThreads: (...args: unknown[]) => mockSaveThreads(...args),
}));

const mealPlanProposal = {
  kind: 'meal_plan_proposal.v1' as const,
  foodRulesUpdatedAt: 'rules-v1',
  foodRuleCoverage: {
    status: 'clear' as const,
    rulesUpdatedAt: 'rules-v1',
    recipeVersions: [
      { recipeId: 'recipe-1', recipeUpdatedAt: 'recipe-v1', coverageVersion: 'map-v1' },
    ],
  },
  meals: [
    {
      date: '2026-11-09',
      mealSlot: 'dinner' as const,
      recipeId: 'recipe-1',
      recipeTitle: 'Linsensuppe',
      recipeUpdatedAt: 'recipe-v1',
      portions: 4,
      rationale: 'Passt zum Vorrat.',
    },
  ],
  safetyNote: 'Allergien und Regeln wurden abgeglichen.',
};

const ingredientSwap = {
  kind: 'ingredient_swap_proposal.v1' as const,
  foodRulesUpdatedAt: null,
  foodRuleCoverage: {
    status: 'clear' as const,
    rulesUpdatedAt: null,
    recipeVersions: [
      { recipeId: 'recipe-1', recipeUpdatedAt: 'recipe-v1', coverageVersion: 'map-v1' },
    ],
  },
  recipeId: 'recipe-1',
  recipeTitle: 'Linsensuppe',
  ingredientName: 'Sahne',
  replacement: 'Hafercuisine',
  rationale: 'Laktosefrei.',
  safetyNote: 'Etikett prüfen.',
};

const shoppingItemProposal = {
  kind: 'shopping_list_item_proposal.v1' as const,
  name: 'Hafermilch',
  quantity: 2,
  unit: 'package' as const,
  foodRuleStatus: 'unknown' as const,
};

const shoppingListProposalWithUnknownItem = {
  kind: 'shopping_list_proposal.v1' as const,
  summary: 'Hafermilch und Linsen ergänzen',
  items: [
    {
      name: 'Hafermilch',
      quantity: 2,
      unit: 'package' as const,
      foodRuleStatus: 'unknown' as const,
    },
    { name: 'Linsen', quantity: 500, unit: 'g' as const, foodRuleStatus: 'clear' as const },
  ],
};

function assistantThread(messages: AssistantThread['messages'] = []): AssistantThread {
  return {
    id: 'thread-1',
    title: 'Abendessen',
    model: 'model',
    messages,
    createdAt: '2026-11-08T00:00:00Z',
    updatedAt: '2026-11-08T00:00:00Z',
  };
}

function expiringInventoryItem(id: string, name: string, expiryDate: string): LocalInventoryItem {
  return {
    id,
    household_id: 'household-1',
    location_id: null,
    product_id: null,
    name,
    quantity: 1,
    unit: 'piece',
    package_size: null,
    package_size_unit: null,
    expiry_date: expiryDate,
    opened_at: null,
    added_by: 'user-1',
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    location_kind: null,
    location_name: null,
  };
}

async function renderAssistant() {
  const result = await render(<AssistantScreen />);
  await waitFor(() => {
    expect(
      Boolean(
        screen.queryByText('AI-Abo erforderlich') ||
          screen.queryByText('AI subscription required') ||
          screen.queryByRole('header', { name: 'AI-Abo erforderlich' }) ||
          screen.queryByRole('header', { name: 'AI subscription required' }) ||
          screen.queryByText('Wähle zuerst einen aktiven Haushalt.') ||
          screen.queryByText('Choose an active household first.') ||
          screen.queryByLabelText('Nachricht an den Assistant') ||
          screen.queryByLabelText('Message the Assistant'),
      ),
    ).toBe(true);
  });
  return result;
}

describe('AssistantScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAssistantLanguage = 'de';
    mockUserId = 'user-1';
    mockHouseholdId = 'household-1';
    mockHasAI = true;
    mockThreads = [];
    mockInventoryItems = [];
    mockRouteParams = {};
    mockReportTarget = null;
    mockLoadThreads.mockImplementation(async () => mockThreads);
    mockSaveThreads.mockResolvedValue(undefined);
    mockDeleteAssistantThread.mockResolvedValue(undefined);
    mockGetCreditStatus.mockResolvedValue({
      creditsUsed: 2,
      creditsRemaining: 8,
      creditLimit: 10,
      warningReached: false,
      blocked: false,
    });
    mockSendMessage.mockResolvedValue({
      result: {
        text: 'Hier sind Ideen.',
        suggestions: ['Mit Reis'],
        proposals: [ingredientSwap],
        toolTrace: ['search_recipes', 'get_inventory'],
      },
    });
    mockApplyProposal.mockResolvedValue({ addedCount: 1 });
    mockApplyIngredientSwap.mockResolvedValue({ changed: true });
    mockApplyShoppingList.mockResolvedValue({ addedCount: 2, alreadyApplied: false });
    mockAddShoppingItem.mockResolvedValue('shopping-item-1');
    mockRestorePurchases.mockResolvedValue({ ok: true, customerInfo: { active: true } });
    mockSyncEntitlement.mockResolvedValue(true);
    mockPollEntitlement.mockResolvedValue(true);
    mockRequestImagePermission.mockResolvedValue({ granted: true });
    mockLaunchImageLibrary.mockResolvedValue({ canceled: true, assets: [] });
    mockGetDocument.mockResolvedValue({ canceled: true, assets: [] });
    mockEncodeAttachments.mockImplementation(
      async (files: Array<{ name: string; mimeType: string }>) =>
        files.map(({ name, mimeType }) => ({ filename: name, mimeType, data: 'encoded' })),
    );
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['ios', 'padding'],
    ['android', 'height'],
    ['web', undefined],
  ] as const)('uses %s keyboard behavior', (platform, behavior) =>
    expect(getAssistantKeyboardBehavior(platform)).toBe(behavior),
  );

  it('keeps the hub header, messages, and composer inside keyboard avoidance', async () => {
    await renderAssistant();

    const keyboardAvoidance = screen.getByTestId('assistant-keyboard-avoidance');
    expect(keyboardAvoidance).toContainElement(screen.getByText('Scrappy'));
    expect(keyboardAvoidance).toContainElement(screen.getByTestId('assistant-message-list'));
    expect(keyboardAvoidance).toContainElement(
      screen.getByRole('button', { name: 'Nachricht senden' }),
    );
  });

  it('adds iOS keyboard height as bottom padding on the whole assistant screen', async () => {
    const windowHeight = 812;
    const keyboardTop = 512;
    const keyboardListener = jest.spyOn(Keyboard, 'addListener');
    jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);

    await renderAssistant();

    const keyboardAvoidance = screen.getByTestId('assistant-keyboard-avoidance');
    const onKeyboardWillShow = keyboardListener.mock.calls.find(
      ([eventName]) => eventName === 'keyboardWillShow',
    )?.[1];
    expect(onKeyboardWillShow).toBeDefined();

    await fireEvent(keyboardAvoidance, 'layout', {
      nativeEvent: {
        layout: { x: 0, y: 0, width: 375, height: windowHeight },
      },
      persist: jest.fn(),
    });

    await act(async () => {
      onKeyboardWillShow?.({
        duration: 250,
        easing: 'keyboard',
        endCoordinates: {
          screenX: 0,
          screenY: keyboardTop,
          width: 375,
          height: windowHeight - keyboardTop,
        },
        startCoordinates: {
          screenX: 0,
          screenY: windowHeight,
          width: 375,
          height: 0,
        },
        isEventFromThisApp: true,
      } satisfies KeyboardEvent);
      await Promise.resolve();
    });

    expect(keyboardAvoidance).toHaveStyle({ paddingBottom: windowHeight - keyboardTop });
  });

  it('asks the user to sign in when the session is missing', async () => {
    mockUserId = null;
    const signedOut = await render(<AssistantScreen />);
    expect(
      screen.getByText('Bitte melde dich an, um den Assistant zu verwenden.'),
    ).toBeOnTheScreen();
    signedOut.unmount();
  });

  it('asks for an active household before opening the assistant', async () => {
    mockHouseholdId = null;
    await renderAssistant();
    expect(screen.getByText('Wähle zuerst einen aktiven Haushalt.')).toBeOnTheScreen();
  });

  it('does not load or persist conversation data without a household', async () => {
    const { result } = await renderHook(() => useAssistantThreads('user-1', null));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await expect(result.current.deleteThread('thread-1')).resolves.toBe(false);
      await result.current.persistThreads([]);
    });

    expect(mockLoadThreads).not.toHaveBeenCalled();
    expect(mockDeleteAssistantThread).not.toHaveBeenCalled();
    expect(mockSaveThreads).not.toHaveBeenCalled();
  });

  it('applies thread updates to the latest persisted list', async () => {
    mockThreads = [assistantThread()];
    const { result } = await renderHook(() => useAssistantThreads('user-1', 'household-1'));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.persistThreads((currentThreads) => {
        const [currentThread] = currentThreads;
        if (!currentThread) return [...currentThreads];
        return [
          {
            ...currentThread,
            title: 'Updated conversation',
          },
        ];
      });
    });

    const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[];
    expect(savedThreads[0]?.title).toBe('Updated conversation');
  });

  it('renders the assistant shell and tool trace in English', async () => {
    mockAssistantLanguage = 'en';
    await renderAssistant();

    expect(
      screen.getByRole('header', { name: 'What would you like to cook today?' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'What can I cook today?' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Message the Assistant')).toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'What can I cook today?' }));
    await chooseShoppingMode('No, use only my stock');
    await user.press(screen.getByRole('button', { name: 'Send message' }));

    expect(await screen.findByText('Checked pantry')).toBeOnTheScreen();
    expect(screen.getByText('Searched recipes')).toBeOnTheScreen();
  });

  it('groups zero lower bounds only in saved assistant drafts, without rewriting the chat', async () => {
    const text = [
      'Rezeptentwurf: Salat',
      'Noch nicht gespeichert',
      'Zutaten',
      '• 100 g Salat (Mindestens 0 g vorhanden; Fehlmenge unklar)',
      '• 10 ml Öl (Mindestens 0 ml vorhanden; Fehlmenge unklar)',
      '',
      'Zubereitung',
      '1. Mischen.',
    ].join('\n');
    mockThreads = [
      assistantThread([
        { id: 'question', role: 'user', text, createdAt: 'now' },
        { id: 'answer', role: 'assistant', text, createdAt: 'now', replyLanguage: 'de' },
      ]),
    ];
    await renderAssistant();
    expect(screen.getByText(/Salat • 10 ml Öl Bitte prüfe deinen Vorrat\./)).toBeOnTheScreen();
    expect(screen.getAllByText(/Mindestens 0 g/)).toHaveLength(1);
    expect(mockThreads[0]?.messages[1]?.text).toBe(text);
  });

  it('keeps the selected conversation when the language changes', async () => {
    mockThreads = [
      {
        ...assistantThread([
          { id: 'new-message', role: 'assistant', text: 'Newest response', createdAt: 'now' },
        ]),
        id: 'thread-newest',
        title: 'Newest conversation',
        updatedAt: '2026-11-09T00:00:00Z',
      },
      {
        ...assistantThread([
          { id: 'old-message', role: 'assistant', text: 'Older response', createdAt: 'now' },
        ]),
        id: 'thread-older',
        title: 'Older conversation',
        updatedAt: '2026-11-08T00:00:00Z',
      },
    ];

    await renderAssistant();
    expect(screen.getByText('Newest response')).toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Gesprächsverlauf öffnen' }));
    await user.press(screen.getByRole('button', { name: 'Older conversation' }));
    expect(screen.getByText('Older response')).toBeOnTheScreen();

    mockAssistantLanguage = 'en';
    await screen.rerender(<AssistantScreen />);

    expect(screen.getByText('Older response')).toBeOnTheScreen();
    expect(screen.queryByText('Newest response')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeOnTheScreen();
  });

  it('keeps soon-to-use inventory details out of the assistant chat', async () => {
    mockAssistantLanguage = 'en';
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-milk', 'Milk', soon),
      expiringInventoryItem('lot-eggs', 'Eggs', soon),
    ];

    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'What can I cook today?' }));
    expect(screen.queryByText('Milk')).not.toBeOnTheScreen();
    expect(screen.queryByText('Eggs')).not.toBeOnTheScreen();
    expect(screen.queryByText(soon)).not.toBeOnTheScreen();
  });

  it('localizes restore and attachment permission copy in English', async () => {
    mockAssistantLanguage = 'en';
    mockHasAI = false;
    mockRestorePurchases.mockResolvedValue({ ok: false, error: new Error('Store offline') });
    mockRequestImagePermission.mockResolvedValue({ granted: false });

    const paywall = await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Restore purchases' }));
    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('Restore failed', 'Store offline'),
    );
    await paywall.unmount();

    mockHasAI = true;
    await renderAssistant();
    await user.press(screen.getByRole('button', { name: 'Add attachment' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Choose image')?.onPress?.());
    expect(screen.getByText('Allow photo access to choose an attachment.')).toBeOnTheScreen();
  });

  it('localizes proposal cards and accessible actions in English', async () => {
    mockAssistantLanguage = 'en';
    mockThreads = [
      assistantThread([
        {
          id: 'reply-english',
          role: 'assistant',
          text: 'Suggestion',
          createdAt: 'now',
          proposals: [mealPlanProposal, shoppingItemProposal],
        },
      ]),
    ];

    await renderAssistant();

    expect(screen.getByText('Suggestion for 1 meals')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'To shopping list' })).toBeOnTheScreen();
    expect(screen.getByText('2 packages · Hafermilch')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Apply shopping item: Hafermilch' }),
    ).toBeOnTheScreen();
  });

  it('uses a plural warning for unknown items in a multi-item shopping proposal', async () => {
    mockAssistantLanguage = 'en';
    mockThreads = [
      assistantThread([
        {
          id: 'reply-multi-item-warning',
          role: 'assistant',
          text: 'Shopping list suggestion',
          createdAt: 'now',
          proposals: [shoppingListProposalWithUnknownItem],
        },
      ]),
    ];

    await renderAssistant();

    expect(
      screen.getByText(
        'At least one free-text item is not linked to a checked food mapping. Check the product label and personal rules.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.queryByText(
        'This free-text item is not linked to a checked food mapping. Check the product label and personal rules.',
      ),
    ).toBeNull();
  });

  it('shows the household AI paywall and handles failed restoration', async () => {
    mockHasAI = false;
    mockRestorePurchases.mockResolvedValue({ ok: false, error: new Error('Store offline') });
    const view = await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'AI ansehen' }));
    expect(mockRouterPush).toHaveBeenCalledWith('/settings/plus-and-ai?tier=ai');
    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));
    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('Wiederherstellen fehlgeschlagen', 'Store offline'),
    );
    view.unmount();
  });

  it('restores an active AI entitlement for the current household', async () => {
    mockHasAI = false;
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));
    await waitFor(() =>
      expect(mockSyncEntitlement).toHaveBeenCalledWith('household-1', { active: true }),
    );
    expect(mockPollEntitlement).toHaveBeenCalledWith({
      tier: 'ai',
      userId: 'user-1',
      activeHouseholdId: 'household-1',
    });
    expect(Alert.alert).toHaveBeenCalledWith('Erfolgreich', 'Dein KI-Abo wurde wiederhergestellt.');
  });

  it('reports when restored purchases do not include the AI entitlement', async () => {
    mockHasAI = false;
    mockRestorePurchases.mockResolvedValueOnce({ ok: true, customerInfo: { active: false } });
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Kein aktives KI-Abo gefunden',
        'Mit deiner Apple-ID wurde kein aktives Abo für Scrappy AI gefunden.',
      ),
    );
    expect(mockSyncEntitlement).not.toHaveBeenCalled();
  });

  it('uses the generic restore error when the store returns a non-Error failure', async () => {
    mockHasAI = false;
    mockRestorePurchases.mockResolvedValueOnce({ ok: false, error: 'store offline' });
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Wiederherstellen fehlgeschlagen',
        'Deine Käufe konnten nicht wiederhergestellt werden.',
      ),
    );
  });

  it('reports an inconclusive restore when the user ID is unavailable', async () => {
    const { result } = await renderHook(() => useAssistantAccess(undefined, 'household-1'));

    await act(async () => {
      await result.current.restoreAIEntitlement();
    });

    expect(mockSyncEntitlement).toHaveBeenCalledWith('household-1', { active: true });
    expect(mockPollEntitlement).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      'Wiederherstellen fehlgeschlagen',
      'Deine Käufe konnten nicht wiederhergestellt werden.',
    );
  });

  it('meldet den Restore nicht als inaktiv, wenn der Haushalts-Pull fehlschlägt', async () => {
    mockHasAI = false;
    mockPollEntitlement.mockResolvedValueOnce(null);
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Wiederherstellen fehlgeschlagen',
        'Deine Käufe konnten nicht wiederhergestellt werden.',
      ),
    );
    expect(Alert.alert).not.toHaveBeenCalledWith(
      'Haushaltsfreigabe noch nicht aktiv',
      expect.any(String),
      expect.any(Array),
    );
  });

  it('bietet einen erneuten Haushaltsabgleich an, wenn die Freigabe noch nicht aktiv ist', async () => {
    mockHasAI = false;
    mockPollEntitlement.mockResolvedValueOnce(false);
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Haushaltsfreigabe noch nicht aktiv',
        'Dein KI-Abo wurde gefunden, aber die Freigabe für den Haushalt ist noch nicht aktiv. Du kannst es jetzt erneut versuchen.',
        [
          { text: 'Später', style: 'cancel' },
          { text: 'Erneut versuchen', onPress: expect.any(Function) },
        ],
      ),
    );

    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    const retryButton = buttons?.find((button) => button.text === 'Erneut versuchen');
    expect(retryButton?.onPress).toEqual(expect.any(Function));

    await act(async () => {
      retryButton?.onPress?.();
    });
    await waitFor(() => expect(mockRestorePurchases).toHaveBeenCalledTimes(2));
  });

  it('opens the assistant with a recipe context from route params and lets the user remove it', async () => {
    mockRouteParams = { pageContextKind: 'recipe', pageContextRecipeId: ['recipe-1', 'ignored'] };
    mockThreads = [
      assistantThread([
        {
          id: 'recipe-check',
          role: 'user',
          text: 'Habe ich alles für dieses Rezept?',
          createdAt: '2026-11-08T00:00:00Z',
          pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
          recipeContext: { focusedInventoryLotIds: ['lot-spinach'] },
        },
        {
          id: 'recipe-answer',
          role: 'assistant',
          text: 'Dem Rezept fehlen Zutaten.',
          createdAt: '2026-11-08T00:00:01Z',
        },
      ]),
    ];
    await renderAssistant();
    expect(screen.getByText('Rezept als Seitenkontext')).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Seitenkontext entfernen' }));
    expect(screen.queryByText('Rezept als Seitenkontext')).toBeNull();

    await waitFor(() => expect(mockSaveThreads).toHaveBeenCalled());
    const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[];
    expect(savedThreads[0]?.messages[0]).toMatchObject({ pageContext: null, recipeContext: null });
    expect(Date.parse(savedThreads[0]?.updatedAt ?? '')).toBeGreaterThan(
      Date.parse('2026-11-08T00:00:00Z'),
    );

    await user.type(
      screen.getByLabelText('Nachricht an den Assistant'),
      'Welche Mengen fehlen noch?',
    );
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    expect(Alert.alert).not.toHaveBeenCalled();
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('pageContext');
    expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('focusedInventoryLotIds');
  });

  it('asks for a shopping choice when a recipe page gets a named stock question', async () => {
    mockRouteParams = { pageContextKind: 'recipe', pageContextRecipeId: 'recipe-1' };
    await renderAssistant();
    const user = userEvent.setup();
    const message = 'Habe ich alles für den Kartoffelauflauf im Vorrat?';
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), message);
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Dürfen Zutaten eingekauft werden?',
      expect.any(String),
      expect.any(Array),
    );
    expect(mockSendMessage).not.toHaveBeenCalled();
    await chooseShoppingMode('Nein, nur aus dem Vorrat');

    await waitFor(() =>
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message,
          recipeShoppingMode: 'inventory_only',
          pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
        }),
      ),
    );
  });

  it.each(['Habe ich genug Kartoffelsalat im Vorrat?', 'How many eggs are in the pantry?'])(
    'keeps "%s" out of a reopened recipe check',
    async (message) => {
      mockThreads = [
        assistantThread([
          {
            id: 'recipe-check',
            role: 'user',
            text: 'Habe ich alles für den Kartoffelauflauf im Vorrat?',
            createdAt: '2026-11-08T00:00:00Z',
            pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
            recipeContext: {},
          },
          {
            id: 'recipe-answer',
            role: 'assistant',
            text: 'Der Vorrat reicht für den Auflauf.',
            createdAt: '2026-11-08T00:00:01Z',
          },
        ]),
      ];
      await renderAssistant();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText('Nachricht an den Assistant'), message);
      await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

      await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
      expect(Alert.alert).not.toHaveBeenCalled();
      expect(mockSendMessage.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ message }));
      expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('recipeShoppingMode');
      expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('pageContext');
    },
  );

  it('restores a saved recipe page context and shopping mode for a missing-amount follow-up', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'recipe-check',
          role: 'user',
          text: 'Habe ich alles für dieses Rezept?',
          createdAt: '2026-11-08T00:00:00Z',
          pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
          recipeShoppingMode: 'inventory_only',
          recipeContext: {},
        },
        {
          id: 'recipe-answer',
          role: 'assistant',
          text: 'Der Vorrat reicht nicht vollständig.',
          createdAt: '2026-11-08T00:00:01Z',
          recipeReferences: [],
        },
      ]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText('Nachricht an den Assistant'),
      'Welche Mengen fehlen noch?',
    );
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    expect(Alert.alert).toHaveBeenCalledWith(
      'Dürfen Zutaten eingekauft werden?',
      expect.any(String),
      expect.any(Array),
    );
    expect(mockSendMessage).not.toHaveBeenCalled();
    await chooseShoppingMode('Nein, nur aus dem Vorrat');

    await waitFor(() =>
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Welche Mengen fehlen noch?',
          recipeShoppingMode: 'inventory_only',
          pageContext: { kind: 'recipe', recipeId: 'recipe-1' },
        }),
      ),
    );
  });

  it('sends a Chef-Koch handover once in a new conversation', async () => {
    mockThreads = [
      assistantThread([
        { id: 'old-reply', role: 'assistant', text: 'Alte Antwort', createdAt: 'now' },
      ]),
    ];
    mockRouteParams = {
      initialMessage: ['Erstelle ein Rezept aus diesen Vorräten.\nTomate, Spinat'],
      newThread: '1',
      focusedInventoryLotIds: 'lot-tomato',
      recipeShoppingMode: 'inventory_only',
    };

    await renderAssistant();
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Erstelle ein Rezept aus diesen Vorräten.\nTomate, Spinat',
        history: [],
        focusedInventoryLotIds: ['lot-tomato'],
      }),
    );

    const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[] | undefined;
    expect(savedThreads).toHaveLength(2);
    expect(savedThreads?.[0]?.id).not.toBe('thread-1');
    expect(savedThreads?.[0]?.messages[0]).toEqual(
      expect.objectContaining({
        role: 'user',
        text: 'Erstelle ein Rezept aus diesen Vorräten.\nTomate, Spinat',
      }),
    );
  });

  it('sends the selected week as page context while household rules remain included', async () => {
    mockRouteParams = {
      pageContextKind: 'meal_plan',
      pageContextWeekStart: '2026-11-09',
    };
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    await waitFor(() =>
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          includeHouseholdContext: true,
          pageContext: { kind: 'meal_plan', weekStartDate: '2026-11-09' },
        }),
      ),
    );
  });

  it('starts a new handover when only the shopping choice changes', async () => {
    mockRouteParams = {
      initialMessage: 'Kochen mit Tomate',
      newThread: '1',
      focusedInventoryLotIds: 'lot-tomato',
      recipeShoppingMode: 'inventory_only',
    };
    const view = await renderAssistant();
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    mockRouteParams = { ...mockRouteParams, recipeShoppingMode: 'shopping_allowed' };
    await view.rerender(<AssistantScreen />);
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(2));
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({ recipeShoppingMode: 'shopping_allowed', history: [] }),
    );
  });

  it('adds image and PDF attachments, then can send an attachment without message text', async () => {
    await renderAssistant();
    const user = userEvent.setup();
    mockLaunchImageLibrary.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://wrong.txt', fileName: 'Notiz.txt', mimeType: 'text/plain' }],
    });

    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    let options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Bild auswählen')?.onPress?.());
    expect(mockRequestImagePermission).toHaveBeenCalled();
    expect(screen.getByText('Bitte wähle JPEG-, PNG- oder WebP-Bilder aus.')).toBeOnTheScreen();

    mockLaunchImageLibrary.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'file://recipe.png', fileName: 'Rezept.png', mimeType: 'image/png' },
        { uri: 'file://wrong.txt', fileName: 'Notiz.txt', mimeType: 'text/plain' },
      ],
    });
    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Bild auswählen')?.onPress?.());
    expect(screen.getByText('Rezept.png')).toBeOnTheScreen();
    expect(screen.queryByText('Bitte wähle JPEG-, PNG- oder WebP-Bilder aus.')).toBeNull();

    mockGetDocument.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://recipe.pdf', name: 'Rezept.pdf' }],
    });
    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'PDF auswählen')?.onPress?.());
    expect(screen.getByText('Rezept.pdf')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await waitFor(() =>
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '',
          attachments: [
            { filename: 'Rezept.png', mimeType: 'image/png', data: 'encoded' },
            { filename: 'Rezept.pdf', mimeType: 'application/pdf', data: 'encoded' },
          ],
        }),
      ),
    );
    expect(mockEncodeAttachments).toHaveBeenCalledWith([
      { uri: 'file://recipe.png', name: 'Rezept.png', mimeType: 'image/png' },
      { uri: 'file://recipe.pdf', name: 'Rezept.pdf', mimeType: 'application/pdf' },
    ]);
  });

  it('handles denied photo access and canceled or empty PDF selections', async () => {
    mockRequestImagePermission.mockResolvedValueOnce({ granted: false });
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    let options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Bild auswählen')?.onPress?.());
    expect(
      screen.getByText('Erlaube den Zugriff auf Fotos, um einen Anhang auszuwählen.'),
    ).toBeOnTheScreen();
    expect(mockLaunchImageLibrary).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'PDF auswählen')?.onPress?.());
    expect(screen.queryByText('Rezept.pdf')).toBeNull();

    mockGetDocument.mockResolvedValueOnce({ canceled: false, assets: [] });
    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'PDF auswählen')?.onPress?.());
    expect(screen.queryByText('Rezept.pdf')).toBeNull();
  });

  it('öffnet das bestehende Vorratsauswahlmenü aus dem Assistant', async () => {
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Aus Vorrat kochen' }));

    expect(mockRouterPush).toHaveBeenCalledWith('/chef-koch');
  });

  it('shows starter prompts without an expiring picker in an empty chat', async () => {
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-mushrooms', 'Champignons', soon),
      expiringInventoryItem('lot-cream', 'Saure Sahne', soon),
    ];
    await renderAssistant();

    expect(screen.getByRole('button', { name: 'Was kann ich heute kochen?' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Was sollten wir bald verbrauchen?' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Plane unsere Woche' })).toBeOnTheScreen();
    expect(screen.queryByText('Bald ablaufend')).not.toBeOnTheScreen();
  });

  it.each([
    ['Nein, nur aus dem Vorrat', 'inventory_only'],
    ['Ja, Einkauf ist okay', 'shopping_allowed'],
  ])('fragt vor der Kochanfrage kostenlos nach der Wahl: %s', async (label, mode) => {
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-mushrooms', 'Champignons', soon),
      expiringInventoryItem('lot-cream', 'Saure Sahne', soon),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    const creditCalls = mockGetCreditStatus.mock.calls.length;

    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    expect(mockSendMessage).not.toHaveBeenCalled();
    expect(mockSaveThreads).not.toHaveBeenCalled();
    expect(mockGetCreditStatus).toHaveBeenCalledTimes(creditCalls);
    await chooseShoppingMode(label);
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('Lass mich schauen, was bald abläuft …')).not.toBeOnTheScreen();
    expect(screen.queryByText('Bald ablaufend')).not.toBeOnTheScreen();
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        message: 'Was kann ich heute kochen?',
        recipeShoppingMode: mode,
      }),
    );
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).not.toHaveProperty('inventoryFocus');
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).not.toHaveProperty('focusedInventoryLotIds');
  });

  it.each([
    'Bitte schlage ein Rezept mit Brokkoli vor.',
    'Hast du eine Abendessen-Idee?',
    'Hast du eine Mittagessen-Idee?',
    'Was koche ich aus Brokkoli?',
    'Was mache ich mit Brokkoli?',
    'Gericht mit Brokkoli',
    'Nenne eine einfache Idee fürs Abendessen.',
    'Was gibt es heute zu essen?',
    'Was könntest du aus Brokkoli zubereiten?',
    'Erstelle ein Tomatenrezept.',
    'Was können wir kochen?',
    'Schlage eine einfache Eierpfanne mit 2 Eiern und 30 g Gouda vor.',
    'Empfiehl mir eine Eierpfanne mit Spinat.',
    'Schlage eine schnelle Eierpfanne mit 2 Eiern, 30 g Gouda und 75 g Blattspinat vor.',
    'Schlage eine Brokkoli-Ei-Frittata mit 150 g Brokkoli, 2 Eiern und 150 g Blattspinat vor. Zeige den fehlenden Einkauf genau.',
    'Schlage eine Tomatensuppe vor.',
    'Schlage einen Kartoffelauflauf vor.',
    'Schlage einen Kartoffelsalat vor.',
    'Schlage eine einfache Brokkoli-Spinat-Ei-Pfanne vor. Nutze 2 Eier und 150 g Blattspinat. Bitte verwende einen schlichten Rezepttitel als normalen Text. Zeige die benötigte Menge und den vorhandenen Bestand jeder Zutat.',
    ...AI_ASSISTANT_RECIPE_INTENT_CASES.filter(
      ({ requiresRecipeChoice }) => requiresRecipeChoice,
    ).map(({ message }) => message),
  ])(
    'fragt bei einer freien Rezeptanfrage lokal vor dem ersten AI-Aufruf nach: %s',
    async (text) => {
      await renderAssistant();
      const user = userEvent.setup();
      const creditCalls = mockGetCreditStatus.mock.calls.length;
      await user.type(screen.getByLabelText('Nachricht an den Assistant'), text);
      await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

      expect(Alert.alert).toHaveBeenCalledWith(
        'Dürfen Zutaten eingekauft werden?',
        expect.any(String),
        expect.any(Array),
      );
      expect(mockSendMessage).not.toHaveBeenCalled();
      expect(mockSaveThreads).not.toHaveBeenCalled();
      expect(mockGetCreditStatus).toHaveBeenCalledTimes(creditCalls);

      await chooseShoppingMode('Ja, Einkauf ist okay');
      await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: text,
          recipeShoppingMode: 'shopping_allowed',
        }),
      );
    },
  );

  it('fragt für eine Folgefrage erneut und behält die genaue Vorratsauswahl', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'cook',
          role: 'user',
          text: 'Kochen',
          createdAt: 'now',
          recipeContext: { focusedInventoryLotIds: ['lot-tomato'] },
        },
      ]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Noch eine Idee');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    expect(mockSendMessage).not.toHaveBeenCalled();
    await chooseShoppingMode('Ja, Einkauf ist okay');
    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        recipeShoppingMode: 'shopping_allowed',
        focusedInventoryLotIds: ['lot-tomato'],
      }),
    );
  });

  it('does not carry recipe choice or inventory context into an explicit shopping-list request', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'cook',
          role: 'user',
          text: 'Kochen',
          createdAt: 'now',
          recipeContext: { focusedInventoryLotIds: ['lot-tomato'] },
        },
      ]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText('Nachricht an den Assistant'),
      'Setze die Zutaten fürs Tomatenrezept auf die Einkaufsliste',
    );
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(Alert.alert).not.toHaveBeenCalled();
    const payload = mockSendMessage.mock.calls[0]?.[0];
    expect(payload).toEqual(
      expect.objectContaining({
        message: 'Setze die Zutaten fürs Tomatenrezept auf die Einkaufsliste',
      }),
    );
    expect(payload?.recipeShoppingMode).toBeUndefined();
    expect(payload?.focusedInventoryLotIds).toBeUndefined();
    expect(payload?.inventoryFocus).toBeUndefined();
  });

  it('keeps an explicit shopping-list action out of the recipe-choice flow', async () => {
    await renderAssistant();
    const user = userEvent.setup();
    const message =
      'Schlage eine Brokkoli-Spinat-Pfanne vor und setze die Zutaten auf die Einkaufsliste';

    await user.type(screen.getByLabelText('Nachricht an den Assistant'), message);
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(mockSendMessage.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ message }));
    expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('recipeShoppingMode');
  });

  it.each([
    'Schlage eine Bratpfanne für meinen Induktionsherd vor',
    'Schlage eine Eisenpfanne für meinen Induktionsherd vor',
  ])('does not ask for recipe mode when the user asks about cookware: %s', async (message) => {
    await renderAssistant();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Nachricht an den Assistant'), message);
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(mockSendMessage.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ message }));
    expect(mockSendMessage.mock.calls[0]?.[0]).not.toHaveProperty('recipeShoppingMode');
  });

  it('does not start the expiring flow for another starter prompt', async () => {
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-mushrooms', 'Champignons', soon),
      expiringInventoryItem('lot-cream', 'Saure Sahne', soon),
    ];
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Plane unsere Woche' }));

    expect(screen.getByDisplayValue('Plane unsere Woche')).toBeOnTheScreen();
    expect(screen.queryByText('Lass mich schauen, was bald abläuft …')).not.toBeOnTheScreen();
    expect(screen.queryByText('Bald ablaufend')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalled());
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).not.toHaveProperty('focusedInventoryLotIds');
  });

  it('does not attach focused lots to a free message', async () => {
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-mushrooms', 'Champignons', soon),
      expiringInventoryItem('lot-cream', 'Saure Sahne', soon),
    ];
    await renderAssistant();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Freie Nachricht');
    expect(screen.queryByText('Bald ablaufend')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalled());
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).not.toHaveProperty('focusedInventoryLotIds');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('asks locally before retrying a free-text recipe rejected for missing choice', async () => {
    mockSendMessage.mockRejectedValueOnce(
      Object.assign(new Error('Bitte Einkaufswahl treffen'), {
        retryable: true,
        requiresRecipeShoppingChoice: true,
      }),
    );
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Freie Nachricht');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await user.press(await screen.findByRole('button', { name: 'Erneut versuchen' }));
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
    await chooseShoppingMode('Ja, Einkauf ist okay');
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({ recipeShoppingMode: 'shopping_allowed' }),
    );
  });

  it('sends the cooking question with attachments and server-selected inventory', async () => {
    const soon = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    mockInventoryItems = [
      expiringInventoryItem('lot-mushrooms', 'Champignons', soon),
      expiringInventoryItem('lot-cream', 'Saure Sahne', soon),
    ];
    mockGetDocument.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://recipe.pdf', name: 'Rezept.pdf' }],
    });
    await renderAssistant();
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Anhang hinzufügen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    options?.find((option) => option.text === 'PDF auswählen')?.onPress?.();
    expect(await screen.findByText('Rezept.pdf')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    expect(screen.queryByText('Lass mich schauen, was bald abläuft …')).not.toBeOnTheScreen();
    expect(screen.queryByText('Bald ablaufend')).not.toBeOnTheScreen();
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalled());
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        message: 'Was kann ich heute kochen?',
        attachments: [expect.objectContaining({ filename: 'Rezept.pdf' })],
      }),
    );
    expect(mockSendMessage.mock.calls.at(-1)?.[0]).not.toHaveProperty('inventoryFocus');
  });

  it('sends messages without another prompt when consent is active', async () => {
    await renderAssistant();
    expect(screen.getByText('Scrappy')).toBeOnTheScreen();
    expect(screen.queryByText('Deine Essensplanung')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Datenverarbeitung freigeben/u)).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Anhang hinzufügen' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Rezept importieren' })).not.toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await waitFor(() =>
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          householdId: 'household-1',
          includeHouseholdContext: true,
          message: 'Was kann ich heute kochen?',
          history: [],
        }),
      ),
    );
    expect(screen.getByText('Hier sind Ideen.')).toBeOnTheScreen();
    expect(screen.getByText('Vorrat geprüft')).toBeOnTheScreen();
    expect(screen.getByText('Rezepte durchsucht')).toBeOnTheScreen();
    expect(screen.getByLabelText('Vorrat geprüft (grocery, archive, solid)')).toBeOnTheScreen();
    expect(screen.getByLabelText('Rezepte durchsucht (grocery, search, solid)')).toBeOnTheScreen();
    expect(screen.queryByText('Hinterlegte Regeln abgeglichen')).not.toBeOnTheScreen();
    expect(screen.getByText('Linsensuppe: Sahne → Hafercuisine')).toBeOnTheScreen();
    expect(screen.getByText('8 Credits übrig')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Mit Reis' }));
    await chooseShoppingMode();
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(2));
    expect(mockSendMessage.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({ message: 'Mit Reis' }),
    );
  });

  it('renders recipe cards and opens catalog recipes from assistant results', async () => {
    mockSendMessage.mockResolvedValueOnce({
      result: {
        text: 'Dazu passt dieses Gericht.',
        suggestions: [],
        recipeShoppingMode: 'shopping_allowed',
        recipeReferences: [
          {
            recipeId: 'catalog-1',
            title: 'Kichererbsenpfanne',
            source: 'catalog',
            slug: 'kichererbsenpfanne',
            coverImagePath: 'catalog/kichererbsenpfanne.jpg',
            inventoryComplete: true,
            inventory: [
              {
                id: 'catalog-1-0',
                name: 'Kichererbsen',
                recipeQuantity: 250,
                recipeUnit: 'g',
                status: 'unlinked',
                availableQuantity: null,
                missingQuantity: 250,
                unit: 'g',
              },
              {
                id: 'catalog-1-1',
                name: 'Spinat',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'insufficient',
                availableQuantity: 125,
                missingQuantity: 175,
                unit: 'g',
                pastBestBeforeDate: '2026-12-01',
              },
              {
                id: 'catalog-1-2',
                name: 'Gouda',
                recipeQuantity: null,
                recipeUnit: null,
                status: 'unlinked',
                availableQuantity: null,
                missingQuantity: null,
                unit: null,
              },
              {
                id: 'catalog-1-3',
                name: 'Paprika',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'unknown',
                availableQuantity: 125,
                missingQuantity: null,
                unit: 'g',
              },
              {
                id: 'catalog-1-oil',
                name: 'Öl',
                recipeQuantity: 10,
                recipeUnit: 'ml',
                status: 'unknown',
                availableQuantity: 0,
                missingQuantity: null,
                unit: 'ml',
                isLowerBound: true,
              },
              {
                id: 'catalog-1-4',
                name: 'Zucchini',
                recipeQuantity: 1,
                recipeUnit: 'kg',
                status: 'unknown',
                availableQuantity: 0,
                missingQuantity: null,
                unit: 'kg',
                incompatibleUnits: ['piece'],
              },
              {
                id: 'catalog-1-5',
                name: 'Karotte',
                recipeQuantity: 2,
                recipeUnit: 'kg',
                status: 'unknown',
                availableQuantity: 1,
                missingQuantity: null,
                unit: 'kg',
                incompatibleUnits: ['piece'],
              },
            ],
          },
          {
            recipeId: 'catalog-2',
            title: 'Kartoffelpfanne',
            source: 'catalog',
            slug: 'kartoffelpfanne',
            alternative: true,
          },
        ],
        proposals: [],
        toolTrace: ['search_recipes'],
      },
    });
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(await screen.findByText('Kichererbsenpfanne')).toBeOnTheScreen();
    expect(await screen.findByText('Alternative')).toBeOnTheScreen();
    expect(await screen.findByText('Kartoffelpfanne')).toBeOnTheScreen();
    expect(await screen.findByText('Einkauf: 250 g Kichererbsen')).toBeOnTheScreen();
    expect(screen.getByText('10 ml Öl · Bestand prüfen')).toBeOnTheScreen();
    expect(
      await screen.findByText('300 g Paprika · Vorrat: mindestens 125 g · Fehlmenge unklar'),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('1 kg Zucchini · Im Vorrat: Stück; Rezept benötigt: Kilogramm (kg).'),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText(
        '2 kg Karotte · Vorrat: mindestens 1 kg · Fehlmenge unklar · Im Vorrat: Stück; Rezept benötigt: Kilogramm (kg).',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        '300 g Spinat · Vorrat: 125 g · Fehlt: 175 g · Mindesthaltbarkeitsdatum überschritten: 2026-12-01',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Gouda · Rezeptmenge oder Einheit fehlt')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Kichererbsenpfanne' }));
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/recipe/catalog/[slug]',
      params: { slug: 'kichererbsenpfanne' },
    });
  });

  it('renders the optional recipe alternative after the original result', async () => {
    const warning = 'Prüfe Zutaten und Verpackungen vor dem Kochen.';
    mockSendMessage.mockResolvedValueOnce({
      requestId: 'recipe-alternative-reply',
      skill: 'fam-assistant',
      model: 'test-model',
      result: {
        kind: 'assistant_reply.v1',
        text: 'Gespeicherte Rezepte zeigen Vorrat, Fehlmengen und offene Unsicherheiten.',
        recipeShoppingMode: 'inventory_only',
        suggestions: [],
        recipeReferences: [
          {
            recipeId: 'recipe-1',
            title: 'Spinatauflauf',
            source: 'household',
            inventory: [
              {
                id: 'recipe-1-0',
                name: 'Spinat',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'insufficient',
                availableQuantity: 125,
                missingQuantity: 175,
                unit: 'g',
              },
            ],
          },
        ],
        proposals: [],
        recipeAlternative: {
          kind: 'recipe_proposal.v1',
          alternative: true,
          title: 'Kartoffelpfanne',
          servings: 2,
          ingredients: [
            {
              name: 'Kartoffel',
              quantity: 1,
              unit: 'piece',
              confidence: 'high',
              inventoryCheck: {
                status: 'sufficient',
                availableQuantity: 2,
                missingQuantity: 0,
                unit: 'piece',
              },
            },
          ],
          steps: ['Gare Kartoffel vollständig durch und prüfe die dickste Stelle.'],
          notes: null,
          warnings: [warning],
        },
        toolTrace: [],
      },
    } satisfies AssistantReply);
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(
      await screen.findByText('300 g Spinat · Vorrat: 125 g · Fehlt: 175 g'),
    ).toBeOnTheScreen();
    expect(await screen.findByRole('header', { name: 'Rezeptentwurf' })).toBeOnTheScreen();
    expect(await screen.findByText('Alternative')).toBeOnTheScreen();
    expect(await screen.findByText('Kartoffelpfanne')).toBeOnTheScreen();
    expect(await screen.findByText(/1 .* Kartoffel/)).toBeOnTheScreen();
    expect(await screen.findByText(/Gare Kartoffel vollständig durch/)).toBeOnTheScreen();
    expect(screen.getByText(warning)).toBeOnTheScreen();
    const renderedTree = JSON.stringify(screen.toJSON());
    expect(renderedTree.indexOf('Spinatauflauf')).toBeLessThan(renderedTree.indexOf('Alternative'));
  });

  it('shows the saved inventory unit beside an incompatible recipe unit', async () => {
    mockSendMessage.mockResolvedValueOnce({
      requestId: 'recipe-unit-mismatch-reply',
      skill: 'fam-assistant',
      model: 'test-model',
      result: {
        kind: 'assistant_reply.v1',
        text: 'Der Entwurf ist bereit.',
        language: 'de',
        recipeShoppingMode: 'shopping_allowed',
        suggestions: [],
        recipeReferences: [],
        proposals: [
          {
            kind: 'recipe_proposal.v1',
            title: 'Eierpfanne',
            servings: 1,
            ingredients: [
              {
                name: 'Eier',
                quantity: 200,
                unit: 'g',
                confidence: 'high',
                inventoryCheck: {
                  status: 'unknown',
                  availableQuantity: null,
                  missingQuantity: null,
                  unit: null,
                  incompatibleUnits: ['piece'],
                },
              },
            ],
            steps: ['Gare die Eier vollständig durch.'],
            notes: null,
            warnings: [],
          },
        ],
        toolTrace: ['propose_recipe'],
      },
    } satisfies AssistantReply);
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode('Ja, Einkauf ist okay');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(await screen.findByText('Eierpfanne')).toBeOnTheScreen();
    expect(screen.getByText('Im Vorrat: Stück; Rezept benötigt: Gramm (g).')).toBeOnTheScreen();
  });

  it('shows lower bounds and uncertainty without asking to buy in stock-only mode', async () => {
    mockSendMessage.mockResolvedValueOnce({
      requestId: 'recipe-lower-bound-reply',
      skill: 'fam-assistant',
      model: 'test-model',
      result: {
        kind: 'assistant_reply.v1',
        text: 'Gespeicherte Rezepte zeigen Vorrat, Fehlmengen und offene Unsicherheiten.',
        recipeShoppingMode: 'inventory_only',
        suggestions: [],
        recipeReferences: [
          {
            recipeId: 'recipe-1',
            title: 'Spinatauflauf',
            source: 'household',
            inventory: [
              {
                id: 'recipe-1-0',
                name: 'Spinat',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'sufficient',
                availableQuantity: 350,
                missingQuantity: 0,
                unit: 'g',
                isLowerBound: true,
              },
              {
                id: 'recipe-1-1',
                name: 'Salz',
                recipeQuantity: 1,
                recipeUnit: 'Prise',
                status: 'unlinked',
                availableQuantity: null,
                missingQuantity: 1,
                unit: 'Prise',
              },
              {
                id: 'recipe-1-2',
                name: 'Paprika',
                recipeQuantity: 200,
                recipeUnit: 'g',
                status: 'insufficient',
                availableQuantity: 0,
                missingQuantity: 200,
                unit: 'g',
              },
            ],
          },
        ],
        proposals: [],
        toolTrace: [],
      },
    } satisfies AssistantReply);
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(await screen.findByText('300 g Spinat · Vorrat: mindestens 350 g')).toBeOnTheScreen();
    expect(await screen.findByText(/Salz · Bestand prüfen/)).toBeOnTheScreen();
    expect(await screen.findByText('200 g Paprika · Vorrat: 0 g · Fehlt: 200 g')).toBeOnTheScreen();
    expect(screen.queryByText(/Einkauf/)).not.toBeOnTheScreen();
  });

  it('uses the answer language for saved recipe status when the app language differs', async () => {
    mockAssistantLanguage = 'de';
    mockSendMessage.mockResolvedValueOnce({
      requestId: 'recipe-answer-language-reply',
      skill: 'fam-assistant',
      model: 'test-model',
      result: {
        kind: 'assistant_reply.v1',
        text: 'Saved recipes show stock, missing amounts, and uncertainty.',
        language: 'en',
        recipeShoppingMode: 'shopping_allowed',
        suggestions: [],
        recipeReferences: [
          {
            recipeId: 'catalog-1',
            title: 'Chickpea bake',
            source: 'catalog',
            slug: 'chickpea-bake',
            inventory: [
              {
                id: 'catalog-1-0',
                name: 'Chickpeas',
                recipeQuantity: 250,
                recipeUnit: 'g',
                status: 'unlinked',
                availableQuantity: null,
                missingQuantity: 250,
                unit: 'g',
              },
              {
                id: 'catalog-1-1',
                name: 'Spinach',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'sufficient',
                availableQuantity: 450,
                missingQuantity: 0,
                unit: 'g',
              },
              {
                id: 'catalog-1-2',
                name: 'Bell peppers',
                recipeQuantity: 300,
                recipeUnit: 'g',
                status: 'unknown',
                availableQuantity: 125,
                missingQuantity: null,
                unit: 'g',
              },
            ],
          },
        ],
        proposals: [],
        toolTrace: [],
      },
    } satisfies AssistantReply);

    await renderAssistant();
    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText('Nachricht an den Assistant'),
      'Show me a recipe with chickpeas.',
    );
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await chooseShoppingMode();

    expect(await screen.findByText('Buy: 250 g Chickpeas')).toBeOnTheScreen();
    expect(screen.getByText('300 g Spinach · In stock: 450 g')).toBeOnTheScreen();
    expect(
      screen.getByText('300 g Bell peppers · In stock: at least 125 g · Shortage unclear'),
    ).toBeOnTheScreen();
    expect(
      await screen.findByText('Saved recipes show stock, missing amounts, and uncertainty.'),
    ).toBeOnTheScreen();
    const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[] | undefined;
    expect(savedThreads?.[0]?.messages[1]?.replyLanguage).toBe('en');
  });

  it('keeps saved tool labels in the language of their assistant message', async () => {
    mockAssistantLanguage = 'en';
    mockThreads = [
      assistantThread([
        {
          id: 'saved-answer',
          role: 'assistant',
          text: 'Der Bestand ist geprüft.',
          createdAt: '2026-11-08T00:00:00.000Z',
          replyLanguage: 'de',
          toolTrace: ['get_inventory'],
        },
      ]),
    ];

    await renderAssistant();

    expect(screen.getByText('Vorrat geprüft')).toBeOnTheScreen();
    expect(screen.queryByText('Checked pantry')).not.toBeOnTheScreen();
  });

  it('uses a stored reply language to render proposal cards after reopening a thread', async () => {
    mockAssistantLanguage = 'en';
    mockThreads = [
      assistantThread([
        {
          id: 'saved-answer',
          role: 'assistant',
          text: 'Vorschlag für eine Einkaufsliste.',
          createdAt: '2026-11-08T00:00:00.000Z',
          replyLanguage: 'de',
          proposals: [shoppingItemProposal],
        },
      ]),
    ];

    await renderAssistant();

    expect(screen.getByRole('header', { name: 'Zur Einkaufsliste' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'To shopping list' })).not.toBeOnTheScreen();
  });

  it('renders saved recipe cards in the reply language after reopening a thread', async () => {
    mockAssistantLanguage = 'en';
    mockThreads = [
      assistantThread([
        {
          id: 'saved-answer',
          role: 'assistant',
          text: 'Der Bestand ist geprüft.',
          createdAt: '2026-11-08T00:00:00.000Z',
          replyLanguage: 'de',
          recipeReferences: [
            {
              recipeId: 'recipe-1',
              title: 'Kartoffelauflauf',
              source: 'household',
            },
          ],
        },
      ]),
    ];

    await renderAssistant();

    expect(screen.getByText('Rezept')).toBeOnTheScreen();
    expect(screen.queryByText('Recipe')).not.toBeOnTheScreen();
  });

  it('shows visible progress while the Assistant is working', async () => {
    mockRouteParams = { pageContextKind: 'recipe', pageContextRecipeId: 'recipe-1' };
    let resolveReply: ((value: unknown) => void) | undefined;
    let resolveAttachments: (() => void) | undefined;
    mockEncodeAttachments.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAttachments = () => resolve([]);
        }),
    );
    mockSendMessage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveReply = resolve;
        }),
    );
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    await waitFor(() => expect(mockEncodeAttachments).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Seitenkontext entfernen' })).toBeDisabled();
    await act(async () => resolveAttachments?.());
    await waitFor(() => expect(mockSendMessage).toHaveBeenCalledTimes(1));
    expect(mockSendMessage.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ pageContext: { kind: 'recipe', recipeId: 'recipe-1' } }),
    );
    expect(screen.getByRole('progressbar', { name: 'Assistant arbeitet' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Seitenkontext entfernen' })).toBeDisabled();
    resolveReply?.({
      result: {
        text: 'Fertig.',
        suggestions: [],
        recipeReferences: [],
        proposals: [],
        toolTrace: [],
      },
    });
    await waitFor(() =>
      expect(screen.queryByRole('progressbar', { name: 'Assistant arbeitet' })).toBeNull(),
    );
  });

  it('shows failures returned by the Assistant service', async () => {
    mockSendMessage.mockRejectedValueOnce(new Error('Provider ist nicht erreichbar.'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Bitte helfen');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    expect(await screen.findByText('Provider ist nicht erreichbar.')).toBeOnTheScreen();
  });

  it.each([
    [
      'Dieses AI-Modell ist derzeit nicht verfügbar.',
      'model_not_allowed',
      'This AI model is currently unavailable.',
    ],
    [
      'Der ausgewählte KI-Anbieter ist serverseitig nicht konfiguriert. Bitte wähle ein anderes Modell.',
      'provider_not_configured',
      'The selected AI provider is not configured on the server. Please choose another model.',
    ],
    [
      'Die KI ist gerade stark ausgelastet. Bitte versuche es später erneut.',
      'provider_rate_limited',
      'The AI is currently busy. Please try again later.',
    ],
    [
      'Die Antwort des Assistant hatte ein ungültiges Format.',
      'invalid_assistant_reply',
      'The AI returned an invalid response. Please try again.',
    ],
    [
      'recipe_ingredients_unavailable',
      'recipe_ingredients_unavailable',
      'The ingredients for this recipe could not be fully loaded. Open the recipe and check ingredient amounts and product links. Try again only after correcting the recipe.',
    ],
  ])(
    'localizes a known Assistant error by code: %s',
    async (serverError, code, expectedMessage) => {
      mockAssistantLanguage = 'en';
      mockSendMessage.mockRejectedValueOnce(Object.assign(new Error(serverError), { code }));
      await renderAssistant();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText('Message the Assistant'), 'Please help');
      await user.press(screen.getByRole('button', { name: 'Send message' }));

      expect(await screen.findByText(expectedMessage)).toBeOnTheScreen();
    },
  );

  it('keeps a successful reply visible when household chat sync fails afterward', async () => {
    mockSendMessage.mockResolvedValueOnce({
      result: {
        text: 'Die Antwort bleibt im Chat.',
        suggestions: [],
        recipeReferences: [],
        proposals: [],
        toolTrace: [],
      },
      model: 'model',
    });
    mockSaveThreads
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('assistant_threads_sync_failed'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Bitte helfen');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(await screen.findByText('Die Antwort bleibt im Chat.')).toBeOnTheScreen();
    expect(
      await screen.findByText(
        'Der Chat konnte nicht mit dem Haushalt synchronisiert werden. Bitte prüfe deine Verbindung und versuche es erneut.',
      ),
    ).toBeOnTheScreen();
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).toBeNull();
  });

  it('retains the complete saved recipe when sending and retrying a follow-up', async () => {
    const recipe = [
      'Rezeptentwurf: Gemüsepfanne',
      'Zutaten',
      '• 2 Stück Eier',
      'Zubereitung',
      'Das Gemüse in einer Pfanne anbraten. '.repeat(130),
    ].join('\n');
    mockThreads = [
      assistantThread([{ id: 'draft', role: 'assistant', text: recipe, createdAt: 'now' }]),
    ];
    const { sendAssistantMessage } =
      jest.requireActual<typeof import('../data/assistant-api')>('../data/assistant-api');
    mockSendMessage
      .mockImplementationOnce(sendAssistantMessage)
      .mockImplementationOnce(sendAssistantMessage);
    mockInvokeGateway
      .mockResolvedValueOnce({ data: { error: 'provider_unavailable' }, error: new Error() })
      .mockResolvedValueOnce({
        data: {
          skill: 'fam-assistant',
          requestId: 'reply',
          model: 'test',
          result: {
            kind: 'assistant_reply.v1',
            text: 'Ja, das geht.',
            suggestions: [],
            toolTrace: [],
            proposals: [],
          },
        },
        error: null,
      });

    await renderAssistant();
    const user = userEvent.setup();
    expect(await screen.findByText(recipe.trim())).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), 'Geht das auch ohne Ei?');
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await user.press(await screen.findByRole('button', { name: 'Erneut versuchen' }));

    expect(await screen.findByText('Ja, das geht.')).toBeOnTheScreen();
    expect(screen.getByText(recipe.trim())).toBeOnTheScreen();
    expect(mockInvokeGateway).toHaveBeenCalledTimes(2);
    for (const [, { body }] of mockInvokeGateway.mock.calls) {
      expect(body.history).toHaveLength(1);
      expect(body.history[0].text).toContain('2 Stück Eier');
      expect(body.history[0].text.length).toBeLessThanOrEqual(4_000);
    }
    const saved = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[];
    expect(saved[0]?.messages[0]?.text).toBe(recipe);
  });

  it('retries a refunded provider response without duplicating the user message', async () => {
    mockSendMessage.mockRejectedValueOnce(
      Object.assign(new Error('Die KI konnte gerade keine passende Antwort erstellen.'), {
        retryable: true,
      }),
    );
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(await screen.findByRole('button', { name: 'Erneut versuchen' }));

    await waitFor(() => expect(screen.getByText('Hier sind Ideen.')).toBeOnTheScreen());
    expect(mockSendMessage).toHaveBeenCalledTimes(2);
    expect(mockSendMessage).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'Was kann ich heute kochen?',
        history: [],
      }),
    );
    const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[] | undefined;
    expect(savedThreads?.[0]?.messages.map(({ role }) => role)).toEqual(['user', 'assistant']);
  });

  it('keeps the prompt editable when a manual retry also fails', async () => {
    mockSendMessage
      .mockRejectedValueOnce(
        Object.assign(new Error('Die KI konnte gerade keine passende Antwort erstellen.'), {
          retryable: true,
        }),
      )
      .mockRejectedValueOnce(new Error('Die Verbindung wurde unterbrochen.'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await user.press(await screen.findByRole('button', { name: 'Erneut versuchen' }));

    await waitFor(() =>
      expect(screen.getByText('Die Verbindung wurde unterbrochen.')).toBeOnTheScreen(),
    );
    expect(screen.getByDisplayValue('Was kann ich heute kochen?')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).toBeNull();
  });

  it('keeps a successful reply when refreshing credits fails', async () => {
    mockGetCreditStatus
      .mockResolvedValueOnce({
        creditsUsed: 2,
        creditsRemaining: 8,
        creditLimit: 10,
        warningReached: false,
        blocked: false,
      })
      .mockRejectedValueOnce(new Error('Creditstatus nicht verfügbar'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(await screen.findByText('Hier sind Ideen.')).toBeOnTheScreen();
    expect(screen.queryByText('Creditstatus nicht verfügbar')).toBeNull();
  });

  it('keeps a successful retry when refreshing credits fails', async () => {
    mockSendMessage.mockRejectedValueOnce(
      Object.assign(new Error('Die KI konnte gerade keine passende Antwort erstellen.'), {
        retryable: true,
      }),
    );
    mockGetCreditStatus
      .mockResolvedValueOnce({
        creditsUsed: 2,
        creditsRemaining: 8,
        creditLimit: 10,
        warningReached: false,
        blocked: false,
      })
      .mockRejectedValueOnce(new Error('Creditstatus nicht verfügbar'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Was kann ich heute kochen?' }));
    await chooseShoppingMode();
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));
    await user.press(await screen.findByRole('button', { name: 'Erneut versuchen' }));
    await chooseShoppingMode();

    expect(await screen.findByText('Hier sind Ideen.')).toBeOnTheScreen();
    expect(screen.queryByText('Creditstatus nicht verfügbar')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).toBeNull();
  });

  it('shows the conversation start date once above its messages', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'start-message',
          role: 'user',
          text: 'Was kann ich kochen?',
          createdAt: '2026-11-08T00:00:00Z',
        },
      ]),
    ];

    await renderAssistant();

    expect(screen.getByText('Begonnen am 08.11.2026')).toBeOnTheScreen();
    expect(screen.getAllByText('Begonnen am 08.11.2026')).toHaveLength(1);
  });

  it('meldet eine konkrete Nachricht im aktiven Haushalt', async () => {
    mockThreads = [
      assistantThread([
        { id: 'message-1', role: 'user', text: 'Beispiel', createdAt: '2026-11-08T00:00:00Z' },
      ]),
    ];
    await renderAssistant();
    await userEvent
      .setup()
      .press(screen.getByRole('button', { name: 'Nachricht melden: Beispiel' }));
    expect(mockReportTarget).toEqual({
      kind: 'chat_message',
      targetId: 'thread-1',
      householdId: 'household-1',
      subtargetId: 'message-1',
      preview: 'Beispiel',
    });
  });

  it('kennzeichnet eine Nachricht ohne Text in der Meldevorschau', async () => {
    mockThreads = [
      assistantThread([
        { id: 'attachment-1', role: 'user', text: '', createdAt: '2026-11-08T00:00:00Z' },
      ]),
    ];
    await renderAssistant();
    await userEvent
      .setup()
      .press(screen.getByRole('button', { name: 'Nachricht melden: Nachricht mit Anhang' }));
    expect(mockReportTarget?.preview).toBe('Nachricht mit Anhang');
  });

  it('keeps a delayed follow-up reachable after reopening a long thread', async () => {
    const followup = 'Welche Zutaten fehlen und in welchen Mengen?';
    const reply = {
      model: 'assistant-model',
      result: {
        text: 'Es fehlen 5 g Salz und 1 g Pfeffer. '.repeat(60),
        suggestions: [],
        recipeReferences: [],
        proposals: [],
        toolTrace: [],
      },
    };
    let finishReply: (value: typeof reply) => void = () => undefined;
    mockSendMessage.mockReturnValueOnce(
      new Promise<typeof reply>((resolve) => {
        finishReply = resolve;
      }),
    );
    mockThreads = [
      assistantThread([
        {
          id: 'recipe-request',
          role: 'user',
          text: 'Erstelle einen ausführlichen Rezeptentwurf.',
          createdAt: '2026-11-08T00:00:00Z',
        },
        {
          id: 'long-draft',
          role: 'assistant',
          text: 'Ein langer Rezeptentwurf. '.repeat(400),
          createdAt: '2026-11-08T00:01:00Z',
        },
      ]),
    ];
    mockSaveThreads.mockImplementation(
      async (_userId, _householdId, threads: AssistantThread[]) => {
        mockThreads = threads;
      },
    );

    const view = await renderAssistant();

    expect(screen.getByTestId('assistant-message-list')).toHaveProp(
      'maintainVisibleContentPosition',
      { autoscrollToBottomThreshold: 0.2, startRenderingFromBottom: true },
    );
    mockScrollToEnd.mockClear();
    const statusCallsBeforeSend = mockGetCreditStatus.mock.calls.length;
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nachricht an den Assistant'), followup);
    await user.press(screen.getByRole('button', { name: 'Nachricht senden' }));

    expect(mockScrollToEnd).toHaveBeenCalledWith({ animated: false });
    expect(
      await screen.findByRole('progressbar', { name: 'Assistant arbeitet' }),
    ).toBeOnTheScreen();
    expect(await screen.findByText(followup)).toBeOnTheScreen();

    await act(async () => finishReply(reply));
    expect(await screen.findByText(reply.result.text)).toBeOnTheScreen();
    await waitFor(() =>
      expect(mockGetCreditStatus).toHaveBeenCalledTimes(statusCallsBeforeSend + 1),
    );
    expect(mockThreads[0]?.messages.map(({ role }) => role)).toEqual([
      'user',
      'assistant',
      'user',
      'assistant',
    ]);

    await view.unmount();
    await renderAssistant();

    expect(screen.getByText(reply.result.text)).toBeOnTheScreen();
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
  });

  it('does not force-scroll when reopening a thread that ends with a user message', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'existing-draft',
          role: 'assistant',
          text: 'Ein älterer Rezeptentwurf.',
          createdAt: '2026-11-08T00:00:00Z',
        },
        {
          id: 'existing-followup',
          role: 'user',
          text: 'Welche Menge fehlt noch?',
          createdAt: '2026-11-08T00:01:00Z',
        },
      ]),
    ];
    mockScrollToEnd.mockClear();

    await renderAssistant();

    expect(screen.getByText('Welche Menge fehlt noch?')).toBeOnTheScreen();
    expect(mockScrollToEnd).not.toHaveBeenCalled();
  });

  it('blocks sending when credits are exhausted', async () => {
    mockGetCreditStatus.mockResolvedValue({
      creditsUsed: 10,
      creditsRemaining: 0,
      creditLimit: 10,
      warningReached: true,
      blocked: true,
    });
    await renderAssistant();
    await waitFor(() =>
      expect(screen.getByText('Das monatliche Credit-Limit ist erreicht.')).toBeOnTheScreen(),
    );
    expect(screen.getByRole('button', { name: 'Nachricht senden' })).toBeDisabled();
  });

  it('lets the user start a chat before any conversations exist', async () => {
    mockThreads = [];
    await renderAssistant();

    expect(screen.getByRole('button', { name: 'Neuen Chat starten' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Gesprächsverlauf öffnen' })).toBeNull();

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Neuen Chat starten' }));

    await waitFor(() => {
      const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[] | undefined;
      expect(savedThreads).toEqual([
        expect.objectContaining({ title: 'Neues Gespräch', messages: [] }),
      ]);
    });
  });

  it('opens history, starts a new conversation, and deletes a selected conversation', async () => {
    mockThreads = [
      assistantThread([{ id: 'message-1', role: 'user', text: 'Plan', createdAt: 'now' }]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Neuen Chat starten' }));
    await waitFor(() => {
      const savedThreads = mockSaveThreads.mock.calls.at(-1)?.[2] as AssistantThread[] | undefined;
      expect(savedThreads).toHaveLength(2);
    });
    await user.press(screen.getByRole('button', { name: 'Gesprächsverlauf öffnen' }));
    expect(screen.getByText('Gesprächsverlauf')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Gespräch Abendessen löschen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Löschen')?.onPress?.());
    await waitFor(() =>
      expect(mockSaveThreads).toHaveBeenLastCalledWith('user-1', 'household-1', [
        expect.objectContaining({ title: 'Neues Gespräch', messages: [] }),
      ]),
    );
    expect(mockDeleteAssistantThread).toHaveBeenCalledWith('household-1', 'thread-1');
  });

  it('keeps the active conversation when deleting another conversation', async () => {
    mockThreads = [
      assistantThread([{ id: 'active-message', role: 'user', text: 'Plan', createdAt: 'now' }]),
      {
        ...assistantThread(),
        id: 'thread-2',
        title: 'Mittagessen',
        updatedAt: '2026-11-09T00:00:00Z',
      },
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Gesprächsverlauf öffnen' }));
    await user.press(screen.getByRole('button', { name: 'Gespräch Mittagessen löschen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Löschen')?.onPress?.());

    await waitFor(() =>
      expect(mockSaveThreads).toHaveBeenLastCalledWith('user-1', 'household-1', [
        expect.objectContaining({ id: 'thread-1' }),
      ]),
    );
    expect(mockDeleteAssistantThread).toHaveBeenCalledWith('household-1', 'thread-2');
    await user.press(screen.getByRole('button', { name: 'Gesprächsverlauf schließen' }));
    expect(screen.getByText('Plan')).toBeOnTheScreen();
  });

  it('shows a load fallback when saved conversations cannot be read', async () => {
    mockLoadThreads.mockRejectedValueOnce('offline');
    await renderAssistant();

    expect(await screen.findByText('Der Assistant konnte nicht geladen werden.')).toBeOnTheScreen();
  });

  it('applies a meal-plan proposal only after confirmation and reports result', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Wochenidee',
          createdAt: 'now',
          proposals: [mealPlanProposal],
        },
      ]),
    ];
    await renderAssistant();
    expect(screen.getByText('Vorschlag für 1 Mahlzeiten')).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Vorschlag prüfen' }));
    expect(Alert.alert).toHaveBeenCalledWith(
      'Vorschlag prüfen',
      expect.stringContaining('Linsensuppe'),
      expect.any(Array),
    );
    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () =>
      buttons?.find((button) => button.text === 'In Wochenplan übernehmen')?.onPress?.(),
    );
    await waitFor(() =>
      expect(mockApplyProposal).toHaveBeenCalledWith({
        householdId: 'household-1',
        userId: 'user-1',
        proposal: mealPlanProposal,
      }),
    );
    expect(mockInvalidate).toHaveBeenCalledTimes(4);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Zum Wochenplan hinzugefügt',
      '1 Mahlzeiten wurden lokal vorgemerkt.',
    );
  });

  it('requires confirmation before adding a shopping item and persists the applied state', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Ich kann Hafermilch ergänzen.',
          createdAt: 'now',
          proposals: [shoppingItemProposal],
          toolTrace: ['propose_shopping_list_item'],
        },
      ]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    const applyButton = screen.getByRole('button', {
      name: 'Einkaufsartikel übernehmen: Hafermilch',
    });

    expect(screen.getByText('2 Packungen · Hafermilch')).toBeOnTheScreen();
    expect(screen.getByText(/keiner geprüften Lebensmittelzuordnung/u)).toBeOnTheScreen();
    await user.press(applyButton);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Artikel übernehmen?',
      expect.stringContaining('2 Packungen · Hafermilch'),
      expect.any(Array),
    );
    let options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Abbrechen')?.onPress?.());
    expect(mockAddShoppingItem).not.toHaveBeenCalled();

    await user.press(applyButton);
    options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => {
      const confirm = options?.find((option) => option.text === 'Übernehmen')?.onPress;
      confirm?.();
      confirm?.();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    await waitFor(() =>
      expect(mockAddShoppingItem).toHaveBeenCalledWith({
        household_id: 'household-1',
        name: 'Hafermilch',
        quantity: 2,
        unit: 'package',
        product_id: null,
        category_id: null,
        category_source: null,
      }),
    );
    expect(mockAddShoppingItem).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(mockSaveThreads).toHaveBeenCalledWith(
        'user-1',
        'household-1',
        expect.arrayContaining([
          expect.objectContaining({
            id: 'thread-1',
            messages: [expect.objectContaining({ id: 'reply-1', appliedProposalIndexes: [0] })],
          }),
        ]),
      ),
    );
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Einkaufsartikel übernehmen: Hafermilch' }),
      ).toBeDisabled(),
    );
  });

  it('leaves a meal-plan proposal unchanged when confirmation is canceled', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Wochenidee',
          createdAt: 'now',
          proposals: [mealPlanProposal],
        },
      ]),
    ];
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Vorschlag prüfen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Zurück')?.onPress?.());

    expect(mockApplyProposal).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();
  });

  it('reports a failed meal-plan apply without persisting an applied state or invalidating queries', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Wochenidee',
          createdAt: 'now',
          proposals: [mealPlanProposal],
        },
      ]),
    ];
    mockApplyProposal.mockRejectedValue(new Error('SQLite write failed'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'In Wochenplan übernehmen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Vorschlag nicht übernommen',
        'Der Wochenplan konnte nicht aktualisiert werden. Es wurde nichts übernommen.',
      ),
    );
    expect(mockSaveThreads).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();
  });

  it('reports stale meal-plan evidence without invalidating current queries', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Wochenidee',
          createdAt: 'now',
          proposals: [mealPlanProposal],
        },
      ]),
    ];
    mockApplyProposal.mockRejectedValue(
      new (jest.requireMock('../data/apply-meal-plan-proposal').ApplyMealPlanProposalError)(
        'food_rules_changed',
      ),
    );
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'In Wochenplan übernehmen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Vorschlag nicht übernommen',
        'Deine Ernährungsregeln haben sich geändert. Erstelle bitte einen neuen Vorschlag.',
      ),
    );
    expect(mockInvalidate).not.toHaveBeenCalled();
  });

  it.each([
    [
      'food_rule_coverage_changed',
      'Die geprüften Zutaten-Zuordnungen haben sich geändert. Erstelle bitte einen neuen Vorschlag.',
    ],
    [
      'recipe_evidence_changed',
      'Die geprüften Zutaten-Zuordnungen haben sich geändert. Erstelle bitte einen neuen Vorschlag.',
    ],
    [
      'recipe_changed',
      'Ein Rezept ist nicht mehr aktuell verfügbar. Erstelle bitte einen neuen Vorschlag.',
    ],
    [
      'meal_slot_conflict',
      'Mindestens ein Platz im Wochenplan ist inzwischen belegt. Prüfe den Plan und erstelle bei Bedarf einen neuen Vorschlag.',
    ],
    [
      'unknown_error',
      'Der Vorschlag ist unvollständig oder veraltet. Erstelle bitte einen neuen Vorschlag.',
    ],
  ])('localizes meal-plan error %s', async (code, message) => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Wochenidee',
          createdAt: 'now',
          proposals: [mealPlanProposal],
        },
      ]),
    ];
    const { ApplyMealPlanProposalError } = jest.requireMock('../data/apply-meal-plan-proposal');
    mockApplyProposal.mockRejectedValueOnce(new ApplyMealPlanProposalError(code));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'In Wochenplan übernehmen' }));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('Vorschlag nicht übernommen', message),
    );
  });

  it('does not persist a shopping proposal after its local mutation fails', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Ich kann Hafermilch ergänzen.',
          createdAt: 'now',
          proposals: [shoppingItemProposal],
          toolTrace: ['propose_shopping_list_item'],
        },
      ]),
    ];
    mockAddShoppingItem.mockRejectedValue(new Error('offline'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(
      screen.getByRole('button', { name: 'Einkaufsartikel übernehmen: Hafermilch' }),
    );
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Übernehmen')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Artikel nicht übernommen',
        'Der Artikel konnte nicht vorgemerkt werden. Bitte versuche es erneut.',
      ),
    );
    expect(mockSaveThreads).not.toHaveBeenCalled();
  });

  it('reports a saved shopping item when chat history cannot be updated', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Ich kann Hafermilch ergänzen.',
          createdAt: 'now',
          proposals: [shoppingItemProposal],
          toolTrace: ['propose_shopping_list_item'],
        },
      ]),
    ];
    mockSaveThreads.mockRejectedValueOnce(new Error('encrypted storage unavailable'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(
      screen.getByRole('button', { name: 'Einkaufsartikel übernehmen: Hafermilch' }),
    );
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Übernehmen')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenLastCalledWith(
        'Artikel vorgemerkt',
        'Der Artikel wurde lokal vorgemerkt, aber der Gesprächsstatus konnte nicht gespeichert werden. Prüfe die Einkaufsliste, bevor du den Vorschlag erneut übernimmst.',
      ),
    );
    expect(mockAddShoppingItem).toHaveBeenCalledTimes(1);
  });

  it('does not persist or invalidate when a shopping-list transaction fails', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-failed',
          role: 'assistant',
          text: 'Hafermilch fehlt.',
          createdAt: 'now',
          proposals: [
            {
              kind: 'shopping_list_proposal.v1',
              summary: 'Hafermilch ergänzen',
              items: [
                { name: 'Hafermilch', quantity: 2, unit: 'package', foodRuleStatus: 'clear' },
              ],
            },
          ],
        },
      ]),
    ];
    mockApplyShoppingList.mockRejectedValueOnce(new Error('SQLite write failed'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Einkaufsartikel übernehmen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Übernehmen')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenLastCalledWith(
        'Artikel nicht übernommen',
        'Die Artikel konnten nicht vorgemerkt werden. Bitte versuche es erneut.',
      ),
    );
    expect(mockSaveThreads).not.toHaveBeenCalled();
    expect(mockInvalidate).not.toHaveBeenCalled();
  });

  it('marks a committed shopping proposal applied even if saving the chat fails', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Ich kann Hafermilch ergänzen.',
          createdAt: 'now',
          proposals: [
            {
              kind: 'shopping_list_proposal.v1',
              summary: 'Hafermilch ergänzen',
              items: [
                { name: 'Hafermilch', quantity: 2, unit: 'package', foodRuleStatus: 'clear' },
              ],
            },
          ],
        },
      ]),
    ];
    mockSaveThreads.mockRejectedValueOnce(new Error('encrypted storage unavailable'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Einkaufsartikel übernehmen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Übernehmen')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenLastCalledWith(
        'Einkaufsliste aktualisiert',
        expect.stringContaining('Ein erneutes Übernehmen fügt nichts doppelt hinzu.'),
      ),
    );
    expect(mockApplyShoppingList).toHaveBeenCalledWith({
      userId: 'user-1',
      householdId: 'household-1',
      proposalKey: 'reply-1-0',
      proposal: expect.objectContaining({ kind: 'shopping_list_proposal.v1' }),
    });
    expect(screen.getByRole('button', { name: 'Einkaufsartikel übernehmen' })).toBeDisabled();
  });

  it('reports a durable duplicate receipt without increasing merged quantities', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-duplicate',
          role: 'assistant',
          text: 'Vorschlag',
          createdAt: 'now',
          proposals: [
            {
              kind: 'shopping_list_proposal.v1',
              summary: 'Hafermilch ergänzen',
              items: [
                { name: 'Hafermilch', quantity: 2, unit: 'package', foodRuleStatus: 'clear' },
              ],
            },
          ],
        },
      ]),
    ];
    mockApplyShoppingList.mockResolvedValueOnce({ addedCount: 0, alreadyApplied: true });
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Einkaufsartikel übernehmen' }));
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Übernehmen')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenLastCalledWith(
        'Einkaufsliste aktualisiert',
        'Dieser Vorschlag war bereits in der Einkaufsliste vorgemerkt.',
      ),
    );
    expect(mockApplyShoppingList).toHaveBeenCalledTimes(1);
  });

  it('routes ingredient-swap recipe actions and explains stale safety evidence', async () => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Tauschidee',
          createdAt: 'now',
          proposals: [ingredientSwap],
        },
      ]),
    ];
    mockApplyProposal.mockRejectedValue(new Error('changed'));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Rezept ansehen' }));
    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'recipe-1' },
    });
    await user.press(screen.getByRole('button', { name: 'Gesprächsverlauf öffnen' }));
    await user.press(screen.getByRole('button', { name: 'Neuen Chat starten' }));
    await waitFor(() => expect(mockSaveThreads).toHaveBeenCalled());
    expect(screen.getByRole('header', { name: 'Was möchtest du heute kochen?' })).toBeOnTheScreen();
  });

  it.each([
    [
      'food_rules_changed',
      'Deine Ernährungsregeln haben sich geändert. Erstelle bitte einen neuen Vorschlag.',
    ],
    [
      'food_rule_coverage_changed',
      'Die geprüfte Zutaten-Zuordnung hat sich geändert. Erstelle bitte einen neuen Vorschlag.',
    ],
    ['recipe_changed', 'Das Rezept wurde geändert. Erstelle bitte einen neuen Vorschlag.'],
    ['recipe_evidence_changed', 'Das Rezept wurde geändert. Erstelle bitte einen neuen Vorschlag.'],
    ['unknown_error', 'Der Zutatenwechsel ist unvollständig oder veraltet.'],
  ])('localizes ingredient-swap error %s', async (code, message) => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Tauschidee',
          createdAt: 'now',
          proposals: [ingredientSwap],
        },
      ]),
    ];
    const { ApplyIngredientSwapProposalError } = jest.requireMock(
      '../data/apply-ingredient-swap-proposal',
    );
    mockApplyIngredientSwap.mockRejectedValueOnce(new ApplyIngredientSwapProposalError(code));
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(
      screen.getByRole('button', { name: 'Zutatenwechsel dauerhaft im Rezept speichern' }),
    );
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Speichern')?.onPress?.());

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith('Vorschlag nicht übernommen', message),
    );
  });

  it.each([
    [true, 'Der Zutatenwechsel wurde dauerhaft als Rezept-Alternative gespeichert.'],
    [false, 'Dieser Zutatenwechsel ist bereits am Rezept gespeichert.'],
  ])('reports whether the ingredient swap changed the recipe', async (changed, message) => {
    mockThreads = [
      assistantThread([
        {
          id: 'reply-1',
          role: 'assistant',
          text: 'Tauschidee',
          createdAt: 'now',
          proposals: [ingredientSwap],
        },
      ]),
    ];
    mockApplyIngredientSwap.mockResolvedValueOnce({ changed });
    await renderAssistant();
    const user = userEvent.setup();
    await user.press(
      screen.getByRole('button', { name: 'Zutatenwechsel dauerhaft im Rezept speichern' }),
    );
    const options = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    await act(async () => options?.find((option) => option.text === 'Speichern')?.onPress?.());

    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Rezept aktualisiert', message));
  });
});
