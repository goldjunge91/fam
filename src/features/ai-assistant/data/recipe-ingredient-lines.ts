import type { TFunction } from 'i18next';

type IngredientLine = { text: string; unchecked: boolean };

/** One reminder suffices when none of the ingredients has a verified stock amount. */
export function ingredientLines(rows: IngredientLine[], t: TFunction): string[] {
  if (rows.length && rows.every((row) => row.unchecked)) {
    return [...rows.map((row) => row.text), t('aiAssistant.recipeDraft.checkPantry')];
  }
  return rows.map(({ text, unchecked }) =>
    unchecked ? `${text} (${t('aiAssistant.recipeDraft.checkStock')})` : text,
  );
}

// Older threads store the formatted reply without its structured inventory checks.
const legacyZero =
  / \((?:Mindestens 0 [^;\n]+ vorhanden; Fehlmenge unklar|At least 0 [^;\n]+ available; shortage unclear)\)$/u;

/** Only reformat app-generated ingredient rows. Keep the original history for sync. */
export function displayRecipeDraft(text: string, t: TFunction): string {
  if (!text.startsWith(`${t('aiAssistant.recipeDraft.title')}: `)) return text;
  const lines = text.split('\n');
  if (lines[1] !== t('aiAssistant.recipeDraft.notSaved')) return text;
  const start = lines.indexOf(t('aiAssistant.recipeDraft.ingredients')) + 1;
  const end = lines.indexOf('', start);
  if (!start || end <= start || lines[end + 1] !== t('aiAssistant.recipeDraft.steps')) return text;
  const bullets = lines.slice(start, end);
  if (!bullets.every((line) => line.startsWith('• '))) return text;
  const rows = bullets.map((line) => {
    const label = line.replace(legacyZero, '');
    return { text: label, unchecked: label !== line };
  });
  if (!rows.some((row) => row.unchecked)) return text;
  return [...lines.slice(0, start), ...ingredientLines(rows, t), ...lines.slice(end)].join('\n');
}
