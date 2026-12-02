import * as gamificationDomain from './index';

describe('Gamification domain exports', () => {
  it('exposes source contracts and payload digest functions from one entry point', () => {
    expect(gamificationDomain.GAMIFICATION_SOURCE_TYPES).toContain('cooking_session_completed');
    expect(typeof gamificationDomain.createPayloadDigest).toBe('function');
    expect(typeof gamificationDomain.assertOperationId).toBe('function');
  });
});
