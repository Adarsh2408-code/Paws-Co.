export type CreateOption = {
  id: string;
  title: string;
  subtitle: string;
  iconBg: string;
};

export type CreateDraft = {
  id: string;
  title: string;
  subtitle: string;
};

export type CreateKind = "post" | "reel" | "story" | "text" | "product" | "course" | "service";

export type MediaSourceKind = "camera" | "library";

export type SelectedMedia = {
  uri: string;
  mediaType: "image" | "video";
  source: MediaSourceKind;
  width?: number;
  height?: number;
};
