import { isRecipeFollowupText } from './recipe-shopping-mode';

describe('recipe follow-up detection', () => {
  it('recognizes ingredient exclusions in German and English', () => {
    expect(isRecipeFollowupText('ohne Ei')).toBe(true);
    expect(isRecipeFollowupText('without eggs')).toBe(true);
  });
});
