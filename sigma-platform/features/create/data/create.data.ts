import type { CreateDraft, CreateOption } from "../types/create.types";

export const createOptions: CreateOption[] = [
  { id: "story", title: "Story", subtitle: "Photo or video on your story ring", iconBg: "#FCE7F3" },
  { id: "post", title: "Post", subtitle: "Share your latest project or inspiration", iconBg: "#DBEAFE" },
  { id: "reel", title: "Reel", subtitle: "Capture and share short-form videos", iconBg: "#FFE4D6" },
  { id: "text", title: "Text post", subtitle: "Share thoughts with text only", iconBg: "#E2E8F0" },
  { id: "product", title: "Product", subtitle: "List a new item for your curators", iconBg: "#E4E2E1" },
  { id: "service", title: "Service", subtitle: "Promote a service offering", iconBg: "#EDE9FE" },
  { id: "course", title: "Course", subtitle: "Share your expertise with a new lesson", iconBg: "#E0F2FE" },
];

export const createDrafts: CreateDraft[] = [
  { id: "draft-1", title: "Autumn Editorial Concept", subtitle: "Edited 2 hours ago • Post" },
  { id: "draft-2", title: "Mastering Light in Interiors", subtitle: "Edited Yesterday • Course" },
];
