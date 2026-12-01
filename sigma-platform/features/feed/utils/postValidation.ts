/** Align with product expectations; server may enforce separately. */
export const MAX_POST_CAPTION_LENGTH = 2200;

export function validateCaption(text: string): string | null {
  const t = text.trim();
  if (t.length > MAX_POST_CAPTION_LENGTH) {
    return `Caption must be at most ${MAX_POST_CAPTION_LENGTH} characters.`;
  }
  return null;
}

export function validateHashtagsField(text: string): string | null {
  if (text.length > 4000) {
    return "Tags field is too long.";
  }
  return null;
}
