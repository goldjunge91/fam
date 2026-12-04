import { i18n } from '@/i18n';

import { getAchievementMeta, getChallengeLabel, getChallengeStatePill } from './labels';

const ALL_CHALLENGE_IDS = [
  'household-week-rescue',
  'household-week-cooking',
  'household-week-consumption',
  'household-week-plan',
  'household-week-shopping',
  'household-week-zero-waste',
  'household-starter-first-shopping',
  'household-starter-first-plan',
  'household-starter-first-ten-outcomes',
] as const;

describe('gamification labels', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('de');
  });

  it('übersetzt alle neun Challenge-Definitionen ins Deutsche und Englische', async () => {
    for (const id of ALL_CHALLENGE_IDS) {
      const deLabel = getChallengeLabel(i18n.t.bind(i18n), id);
      expect(deLabel).not.toBe(id);
      expect(deLabel.length).toBeGreaterThan(0);
    }
    expect(getChallengeLabel(i18n.t.bind(i18n), 'household-starter-first-shopping')).toBe(
      'Ersten Einkauf abschließen',
    );
    expect(getChallengeLabel(i18n.t.bind(i18n), 'household-starter-first-plan')).toBe(
      'Ersten Essensplan abschließen',
    );
    expect(getChallengeLabel(i18n.t.bind(i18n), 'household-starter-first-ten-outcomes')).toBe(
      'Erste 10 Haushaltsaktionen',
    );

    await i18n.changeLanguage('en');

    for (const id of ALL_CHALLENGE_IDS) {
      const enLabel = getChallengeLabel(i18n.t.bind(i18n), id);
      expect(enLabel).not.toBe(id);
      expect(enLabel.length).toBeGreaterThan(0);
    }
    expect(getChallengeLabel(i18n.t.bind(i18n), 'household-week-rescue')).toBe(
      'Rescue expiring items',
    );
    expect(getChallengeLabel(i18n.t.bind(i18n), 'household-starter-first-ten-outcomes')).toBe(
      'First 10 household actions',
    );
  });

  it('fällt bei unbekannter Challenge-ID auf die ID zurück', () => {
    expect(getChallengeLabel(i18n.t.bind(i18n), 'custom-challenge')).toBe('custom-challenge');
  });

  it('übersetzt Challenge-Status-Pills in beiden Sprachen', async () => {
    expect(getChallengeStatePill(i18n.t.bind(i18n), 'completed')).toEqual({
      label: 'geschafft',
      tone: 'ok',
    });
    expect(getChallengeStatePill(i18n.t.bind(i18n), 'expired')).toEqual({
      label: 'eingefroren',
      tone: 'off',
    });
    expect(getChallengeStatePill(i18n.t.bind(i18n), 'active')).toBeUndefined();

    await i18n.changeLanguage('en');

    expect(getChallengeStatePill(i18n.t.bind(i18n), 'completed')).toEqual({
      label: 'completed',
      tone: 'ok',
    });
    expect(getChallengeStatePill(i18n.t.bind(i18n), 'cancelled')).toEqual({
      label: 'frozen',
      tone: 'off',
    });
  });

  it('liefert lokalisierte Achievement-Metadaten', async () => {
    expect(getAchievementMeta(i18n.t.bind(i18n), 'first-outcome')?.label).toBe('Erster Vorgang');

    await i18n.changeLanguage('en');

    expect(getAchievementMeta(i18n.t.bind(i18n), 'first-outcome')?.label).toBe('First action');
    expect(getAchievementMeta(i18n.t.bind(i18n), 'unknown')).toBeUndefined();
  });
});
