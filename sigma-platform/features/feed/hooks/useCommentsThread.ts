import { useMemo } from "react";
import { commentsThread } from "../data/commentsThread.data";

export function useCommentsThread() {
  return useMemo(() => ({ comments: commentsThread }), []);
}
