import { createLocalId, DEFAULT_AI_MODEL } from './types';

describe('assistant model and local identifiers', () => {
  it('uses the supported default model', () => {
    expect(DEFAULT_AI_MODEL).toBe('qwen/qwen3.8-27b');
  });

  it('creates prefixed ids with a timestamp and random suffix', () => {
    expect(createLocalId('chat')).toMatch(/^chat-[a-z0-9]+-[a-z0-9]+$/u);
  });
});
