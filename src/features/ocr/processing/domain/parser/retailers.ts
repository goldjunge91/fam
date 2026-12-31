import { marketHeading } from '../market-layout';
import type { ReceiptDraftField } from '../types';
import { emptyField, field, type NormalizedLine, scaleConfidence } from './input';

const MARKET_ALIASES = [
  { pattern: /\baldi\s*(?:süd|sued)\b/i, value: 'ALDI SÜD' },
  { pattern: /\baldi\s+nord\b/i, value: 'ALDI NORD' },
  { pattern: /\be\s*d\s*e\s*k\s*a\b/i, value: 'EDEKA' },
  { pattern: /\bkaufland\b/i, value: 'KAUFLAND' },
  { pattern: /\bl\s*i\s*d\s*l\b/i, value: 'LIDL' },
  { pattern: /\bnetto\b/i, value: 'NETTO' },
  { pattern: /\bpenny\b/i, value: 'PENNY' },
  { pattern: /\brewe\b/i, value: 'REWE' },
  { pattern: /\brossmann\b/i, value: 'ROSSMANN' },
  { pattern: /\bdm\b/i, value: 'dm' },
] as const;
function marketAlias(text: string) {
  if (/\d+[.,]\d{2}/u.test(text)) return undefined;
  const format = marketHeading(text);
  if (format) return { value: format };
  const exact = MARKET_ALIASES.find(({ pattern }) => pattern.test(text));
  if (exact) return exact;
  // A repeated initial can occur in any scanned logo.
  const collapsed = text.replace(/^(\p{L})\1(?=\p{L})/iu, '$1');
  return MARKET_ALIASES.find(({ pattern }) => pattern.test(collapsed));
}

// 103. Checks whether a line contains one of the configured market aliases.
export function isKnownMarketLine(text: string): boolean {
  return marketAlias(text) !== undefined;
}
// 104. Finds the first recognized market line and preserves its source evidence.
export function findMarket(lines: readonly NormalizedLine[]): ReceiptDraftField<string> {
  for (const line of lines) {
    const alias = marketAlias(line.text);
    if (alias) {
      return field(alias.value, scaleConfidence(line.confidence, 0.98), line.index, line.text);
    }
  }

  return emptyField();
}
