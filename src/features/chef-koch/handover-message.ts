/** * Nutzer-Nachricht für die Übergabe an den Chef-Koch-Chat: die Namen der * ausgewählten Artikel plus eine kurze Anfrage nach Rezeptideen. Rein und * ohne React, damit der Aufbau testbar bleibt. */
type HandoverItem = { name: string };

type HandoverCopy = {
  question: string;
  items: (names: readonly string[]) => string;
};

/** Builds the short ingredient question shown in a new Chef-Koch conversation. */
export function buildHandoverMessage(
  items: readonly HandoverItem[],
  copy: HandoverCopy,
  mhdAcknowledgement?: string,
): string {
  return [copy.question, copy.items(items.map(({ name }) => name)), mhdAcknowledgement]
    .filter(Boolean)
    .join('\n');
}
