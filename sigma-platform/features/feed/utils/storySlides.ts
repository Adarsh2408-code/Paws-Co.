import type { Story, StorySlide } from "../types/feed.types";

export function getSlidesForStory(story: Story): StorySlide[] {
  if (story.slides && story.slides.length > 0) return story.slides;
  if (!story.image?.trim()) return [];
  return [{ id: `${story.id}-main`, uri: story.image, mediaType: story.mediaType ?? "image" }];
}
