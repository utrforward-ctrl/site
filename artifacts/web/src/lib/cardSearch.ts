import type { Card } from "./srs";

/** Shared by the search-deck counter and the cards opened in that deck. */
export function matchesCardSearch(card: Pick<Card, "front" | "back">, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return [card.front, card.back]
    .join(" ")
    .toLowerCase()
    .includes(q);
}
