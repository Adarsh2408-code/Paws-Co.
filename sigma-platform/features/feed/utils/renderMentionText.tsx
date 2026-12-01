import type { ReactNode } from "react";
import { Text, type TextStyle } from "react-native";

const mentionRegex = /@([A-Za-z0-9._]+)/g;

export function renderMentionText(
  text: string,
  onPressMention: ((userName: string) => void) | undefined,
  mentionStyle: TextStyle,
  keyPrefix = "mention",
): ReactNode[] {
  const value = text ?? "";
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mentionRegex.exec(value)) !== null) {
    const start = match.index;
    const fullMatch = match[0];
    const userName = match[1];

    if (start > lastIndex) {
      nodes.push(value.slice(lastIndex, start));
    }

    nodes.push(
      <Text
        key={`${keyPrefix}-${start}-${userName}`}
        style={mentionStyle}
        suppressHighlighting
        onPress={onPressMention ? () => onPressMention(userName) : undefined}
      >
        {fullMatch}
      </Text>,
    );

    lastIndex = start + fullMatch.length;
  }

  if (lastIndex < value.length) {
    nodes.push(value.slice(lastIndex));
  }

  if (nodes.length === 0) {
    nodes.push(value);
  }

  return nodes;
}
