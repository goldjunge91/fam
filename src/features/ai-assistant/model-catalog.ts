export type AiProvider = 'openrouter' | 'groq';
export type AiModelsByProvider = Record<AiProvider, string>;

export const AI_PROVIDERS = ['openrouter', 'groq'] as const satisfies readonly AiProvider[];

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  openrouter: 'OpenRouter',
  groq: 'Groq',
};

export type AiModelOption = {
  id: string;
  label: string;
  descriptionKey:
    | 'glmFlash'
    | 'qwenFlash'
    | 'gemma26b'
    | 'gemma31b'
    | 'granite42'
    | 'minimaxM3'
    | 'qwen27b'
    | 'gptOss120b'
    | 'gptOss20b'
    | 'safeguard20b'
    | 'promptGuard22m'
    | 'promptGuard86m'
    | 'manualModelId';
  supportsImages: boolean;
};

export const AI_MODEL_CATALOG: Record<AiProvider, readonly AiModelOption[]> = {
  openrouter: [
    {
      id: 'z-ai/glm-5.3-flash',
      label: 'GLM 5.3 Flash',
      descriptionKey: 'glmFlash',
      supportsImages: true,
    },
    {
      id: 'qwen/qwen3.8-flash',
      label: 'Qwen 3.8 Flash',
      descriptionKey: 'qwenFlash',
      supportsImages: true,
    },
    {
      id: 'google/gemma-4-26b-a4b-it',
      label: 'Gemma 4 26B',
      descriptionKey: 'gemma26b',
      supportsImages: true,
    },
    {
      id: 'google/gemma-4-31b-it',
      label: 'Gemma 4 31B',
      descriptionKey: 'gemma31b',
      supportsImages: true,
    },
    {
      id: 'ibm-granite/granite-4.2-8b',
      label: 'Granite 4.2 8B',
      descriptionKey: 'granite42',
      supportsImages: false,
    },
    {
      id: 'minimax/minimax-m3:free',
      label: 'MiniMax M3',
      descriptionKey: 'minimaxM3',
      supportsImages: false,
    },
  ],
  groq: [
    {
      id: 'qwen/qwen3.8-27b',
      label: 'Qwen 3.8 27B',
      descriptionKey: 'qwen27b',
      supportsImages: true,
    },
    {
      id: 'openai/gpt-oss-120b',
      label: 'GPT-OSS 120B',
      descriptionKey: 'gptOss120b',
      supportsImages: false,
    },
    {
      id: 'openai/gpt-oss-20b',
      label: 'GPT-OSS 20B',
      descriptionKey: 'gptOss20b',
      supportsImages: false,
    },
    {
      id: 'openai/gpt-oss-safeguard-20b',
      label: 'GPT-OSS Safeguard 20B',
      descriptionKey: 'safeguard20b',
      supportsImages: false,
    },
    {
      id: 'meta-llama/llama-prompt-guard-2-22m',
      label: 'Llama Prompt Guard 2 22M',
      descriptionKey: 'promptGuard22m',
      supportsImages: false,
    },
    {
      id: 'meta-llama/llama-prompt-guard-2-86m',
      label: 'Llama Prompt Guard 2 86M',
      descriptionKey: 'promptGuard86m',
      supportsImages: false,
    },
  ],
};

export const DEFAULT_AI_MODELS: Record<AiProvider, string> = {
  openrouter: 'z-ai/glm-5.3-flash',
  groq: 'qwen/qwen3.8-27b',
};

export function isAiProvider(value: unknown): value is AiProvider {
  return value === 'openrouter' || value === 'groq';
}

export function isModelAvailable(provider: AiProvider, model: string): boolean {
  return AI_MODEL_CATALOG[provider].some((option) => option.id === model);
}

export function isValidAiModelId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 160 &&
    /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(value)
  );
}
