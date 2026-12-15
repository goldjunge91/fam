import type { AssistantHistoryMessage } from '../types';

const MAX_ASSISTANT_HISTORY_MESSAGE_LENGTH = 4_000;

const EDGE_MARKER = '\n…\n';
const STOCK_DETAIL_SUFFIX =
  /\s+\((?:Menge prüfen;\s*)?(?:Vorrat reicht|Einkauf nötig|Vorrat prüfen):[^()]*\)\s*$|\s+\((?:Check quantity;\s*)?(?:Enough in stock|Shopping needed|Check stock):[^()]*\)\s*$/iu;
const RECIPE_DRAFT_START = /^(?:Rezeptentwurf|Recipe draft):/iu;

function safeSlice(value: string, start: number, end: number): string {
  // A code point above U+FFFF spans two UTF-16 units.
  const splitsPair = (offset: number) => (value.codePointAt(offset - 1) ?? 0) > 0xffff;
  return value.slice(splitsPair(start) ? start + 1 : start, splitsPair(end) ? end - 1 : end);
}

function keepBothEnds(text: string): string {
  const edgeLength = Math.floor((MAX_ASSISTANT_HISTORY_MESSAGE_LENGTH - EDGE_MARKER.length) / 2);
  return `${safeSlice(text, 0, edgeLength)}${EDGE_MARKER}${safeSlice(
    text,
    text.length - edgeLength,
    text.length,
  )}`;
}

/** Limits one send copy while keeping formatted recipe ingredients before its steps. */
export function limitAssistantHistoryText(text: string): string {
  if (text.length <= MAX_ASSISTANT_HISTORY_MESSAGE_LENGTH) return text;
  if (!RECIPE_DRAFT_START.test(text)) return keepBothEnds(text);

  const compactRecipe = text
    .split('\n')
    .map((line) => (line.startsWith('• ') ? line.replace(STOCK_DETAIL_SUFFIX, '') : line))
    .join('\n');
  if (compactRecipe.length <= MAX_ASSISTANT_HISTORY_MESSAGE_LENGTH) return compactRecipe;
  return `${safeSlice(compactRecipe, 0, MAX_ASSISTANT_HISTORY_MESSAGE_LENGTH - 1)}…`;
}

/** Copies recent history for the Gateway without changing the saved conversation. */
export function limitAssistantHistory(
  history: readonly AssistantHistoryMessage[],
): AssistantHistoryMessage[] {
  return history.slice(-12).map(({ role, text }) => ({
    role,
    text: limitAssistantHistoryText(text),
  }));
}
