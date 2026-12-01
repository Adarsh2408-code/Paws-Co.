import type { CreateKind } from "../types/create.types";

export function captureTitle(intent: CreateKind): string {
  switch (intent) {
    case "post":
      return "New post";
    case "story":
      return "Story";
    case "reel":
      return "New reel";
    case "text":
      return "Text post";
    case "product":
      return "New product";
    case "course":
      return "New course";
    case "service":
      return "New service";
  }
}

export function captureSubtitle(intent: CreateKind): string {
  switch (intent) {
    case "post":
    case "product":
    case "course":
    case "service":
      return "Choose media in 1:1, 3:4, or 9:16 ratio.";
    case "story":
      return "Photos or videos up to 60s. Vertical looks best.";
    case "reel":
      return "Short vertical video (up to 60s).";
    case "text":
      return "Create a text-only post without media.";
  }
}

export function composeTitle(intent: CreateKind): string {
  switch (intent) {
    case "post":
      return "Edit post";
    case "story":
      return "Story";
    case "reel":
      return "Edit reel";
    case "text":
      return "Compose text post";
    case "product":
      return "Product post";
    case "course":
      return "Course post";
    case "service":
      return "Service post";
  }
}

export function shareButtonLabel(intent: CreateKind): string {
  switch (intent) {
    case "post":
      return "Share post";
    case "story":
      return "Share to story";
    case "reel":
      return "Share reel";
    case "text":
      return "Share text post";
    case "product":
      return "Publish product";
    case "course":
      return "Publish course";
    case "service":
      return "Publish service";
  }
}

/** Default preview aspect; post can vary by selected media ratio. */
export function previewAspectRatio(intent: CreateKind): number {
  switch (intent) {
    case "post":
    case "product":
    case "course":
    case "service":
      return 1;
    case "story":
    case "reel":
      return 9 / 16;
    case "text":
      return 4 / 5;
  }
}
