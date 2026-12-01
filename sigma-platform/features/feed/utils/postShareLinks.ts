import { PUBLIC_POST_URL_BASE } from "../../../utils/CONSTANTS";

export function buildPublicPostUrl(postId: string): string {
  return `${PUBLIC_POST_URL_BASE}${encodeURIComponent(postId)}`;
}
