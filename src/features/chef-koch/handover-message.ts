/**
 * Nutzer-Nachricht für die Übergabe an den Chef-Koch-Chat: die Namen der
 * ausgewählten Artikel plus eine kurze Anfrage nach Rezeptideen. Rein und
 * ohne React, damit der Aufbau testbar bleibt.
 */
export function buildHandoverMessage(itemNames: readonly string[]): string {
  return `Was kann ich aus ${itemNames.join(', ')} kochen?`;
}
