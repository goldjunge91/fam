import { getDevAiModelSelection } from './dev-ai-model-selection';

const mockGetState = jest.fn();
const originalSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

jest.mock('@/constants/dev-settings', () => ({
  useDevSettingsStore: {
    getState: () => mockGetState(),
  },
}));

describe('getDevAiModelSelection', () => {
  const devGlobal = globalThis as typeof globalThis & { __DEV__?: boolean };
  const originalDev = devGlobal.__DEV__;

  afterEach(() => {
    devGlobal.__DEV__ = originalDev;
    if (originalSupabaseUrl === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    else process.env.EXPO_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
    mockGetState.mockReset();
  });

  it('returns the valid development provider and model', () => {
    devGlobal.__DEV__ = true;
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://localhost:54321';
    mockGetState.mockReturnValue({
      aiProvider: 'groq',
      aiModel: 'qwen/qwen3.8-27b',
      aiModelOverrideEnabled: true,
    });

    expect(getDevAiModelSelection()).toEqual({
      provider: 'groq',
      model: 'qwen/qwen3.8-27b',
    });
  });

  it('does not send the selection when the override is disabled', () => {
    devGlobal.__DEV__ = true;
    mockGetState.mockReturnValue({
      aiProvider: 'groq',
      aiModel: 'qwen/qwen3.8-27b',
      aiModelOverrideEnabled: false,
    });

    expect(getDevAiModelSelection()).toBeNull();
  });

  it('does not send a local override to the hosted gateway', () => {
    devGlobal.__DEV__ = true;
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    mockGetState.mockReturnValue({
      aiProvider: 'groq',
      aiModel: 'qwen/qwen3.8-27b',
      aiModelOverrideEnabled: true,
    });

    expect(getDevAiModelSelection()).toBeNull();
  });

  it.each([
    { aiProvider: 'unknown', aiModel: 'qwen/qwen3.8-27b', aiModelOverrideEnabled: true },
    { aiProvider: 'groq', aiModel: '', aiModelOverrideEnabled: true },
    { aiProvider: 'groq', aiModel: 'not valid', aiModelOverrideEnabled: true },
  ])('rejects an invalid selection: %o', (selection) => {
    devGlobal.__DEV__ = true;
    mockGetState.mockReturnValue(selection);

    expect(getDevAiModelSelection()).toBeNull();
  });

  it('returns null outside development builds', () => {
    devGlobal.__DEV__ = false;
    mockGetState.mockReturnValue({
      aiProvider: 'groq',
      aiModel: 'qwen/qwen3.8-27b',
      aiModelOverrideEnabled: true,
    });

    expect(getDevAiModelSelection()).toBeNull();
    expect(mockGetState).not.toHaveBeenCalled();
  });
});
