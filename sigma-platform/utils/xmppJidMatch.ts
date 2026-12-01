/**
 * Compare XMPP JID "from" fields to a peer profile id (bare local part before @).
 */
export function xmppJidLocalPart(jid: string | undefined | null): string {
  const s = String(jid ?? '').trim().toLowerCase();
  if (!s) return '';
  const at = s.indexOf('@');
  return at === -1 ? s : s.slice(0, at);
}

export function isOneToOneMessageFromPeer(fromField: unknown, peerProfileId: string): boolean {
  const peer = String(peerProfileId ?? '').trim().toLowerCase();
  if (!peer) return false;
  return xmppJidLocalPart(String(fromField ?? '')) === peer;
}
