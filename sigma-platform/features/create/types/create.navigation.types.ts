import type { CreateKind, SelectedMedia } from "./create.types";

export type CreateStackParamList = {
  CreateHome: undefined;
  /** Unified camera / library picker */
  CreateCapture: { intent: CreateKind; courseListingId?: number };
  /** Single editor for post, story, and reel */
  CreateCompose: { intent: CreateKind; media?: SelectedMedia; courseListingId?: number };
};
