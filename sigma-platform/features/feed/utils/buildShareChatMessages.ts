import type { SharePostPayload } from "../types/share.types";
import { buildPostShareWire } from "./postShareWire";

/**
 * One structured chat body: IG-style card is rendered from `[POST_SHARE]{...}` on the client.
 */
export function buildShareChatMessages(payload: SharePostPayload): string[] {
  return [buildPostShareWire(payload)];
}
