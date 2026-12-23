// Spiegel der Inhaltsregeln aus supabase/schemas/49_shared_text_guard.sql für Offline-Eingaben.
const rules = [
  /(du\s+bist\s+(wertlos|dumm|hässlich)|you\s+are\s+(worthless|stupid|ugly))/i,
  /(ich\s+hasse\s+alle\s+(juden|muslime|frauen|schwulen)|i\s+hate\s+all\s+(jews|muslims|women|gay\s+people))/i,
  /(nacktbilder|nacktfotos|sexvideo|sexvideos|nude\s+photos|explicit\s+sex\s+video)/i,
  /(ich\s+(werde|will)\s+(dich|euch)\s+(töten|toeten|umbringen|erschießen)|i\s+will\s+(kill|shoot)\s+you)/i,
  /(DE\s?[0-9]{2}(\s?[0-9]{4}){4}\s?[0-9]{2}|sozialversicherungsnummer[\s:#-]*[0-9]{8,})/i,
];

export function violatesSharedText(...values: (string | null | undefined)[]): boolean {
  return values.some((value) => value != null && rules.some((rule) => rule.test(value)));
}

export function isSharedTextRejection(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23514' &&
    'message' in error &&
    error.message === 'Geteilter Text verletzt die Inhaltsregeln'
  );
}
