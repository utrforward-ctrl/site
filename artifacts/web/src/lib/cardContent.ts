export function hasContent(card: { front: string; back: string }): boolean {
  // Audio links are embedded in the side text. One-sided templates are valid.
  return Boolean(card.front.trim() || card.back.trim());
}
