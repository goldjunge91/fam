// Some logos arrive as several words. Only a heading can select a store format.
export function marketHeading(text: string) {
  const title = text.trim();
  if (/\d+[.,]\d{2}/u.test(title)) return null;
  if (/^k\s*a\s*u\s*f\s*l\s*a\s*n\s*d\b/iu.test(title)) return 'KAUFLAND';
  if (/^a\s*l\s*d\s*i\b/iu.test(title)) {
    if (/\bnord\b/iu.test(title)) return 'ALDI NORD';
    if (/\bs(?:ü|ue)d\b/iu.test(title)) return 'ALDI SÜD';
    return 'ALDI';
  }
  return null;
}
