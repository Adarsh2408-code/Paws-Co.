import { useEffect } from "react";
import { VideoView, useVideoPlayer } from "expo-video";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { Story } from "../types/feed.types";

type Props = {
  stories: Story[];
  /** No story yet — open create flow */
  onAddYourStory?: () => void;
  /** Already published — open full-screen viewer */
  onViewYourStory?: (story: Story) => void;
  /** Someone else’s story */
  onPressStory?: (story: Story) => void;
};

function StoryVideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={styles.storyImage} contentFit="cover" nativeControls={false} />;
}

export default function StoriesRail({ stories, onAddYourStory, onViewYourStory, onPressStory }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {stories.map((story) => {
        const isYours = !!story.isOwner || story.id === "story-you";
        const needsAdd = isYours && story.pendingAdd === true;

        const avatar = needsAdd ? (
          <View style={[styles.storyInnerRing, styles.placeholderRing]}>
            <View style={styles.placeholderFace}>
              <Text style={styles.plus}>+</Text>
            </View>
          </View>
        ) : story.mediaType === "video" ? (
          <View style={styles.storyInnerRing}>
            <StoryVideoPreview uri={story.image} />
          </View>
        ) : (
          <View style={styles.storyInnerRing}>
            <Image source={{ uri: story.image }} style={styles.storyImage} />
          </View>
        );

        const content = (
          <>
            <View style={[styles.storyGradientRing, needsAdd && styles.storyRingMuted]}>{avatar}</View>
            <Text numberOfLines={1} style={styles.storyLabel}>
              {needsAdd ? "Add story" : story.name}
            </Text>
          </>
        );

        return (
          <View key={story.id} style={styles.storyItem}>
            {isYours && needsAdd && onAddYourStory ? (
              <Pressable onPress={onAddYourStory} accessibilityRole="button" accessibilityLabel="Add to your story">
                {content}
              </Pressable>
            ) : isYours && !needsAdd && onViewYourStory ? (
              <Pressable onPress={() => onViewYourStory(story)} accessibilityRole="button" accessibilityLabel="View your story">
                {content}
              </Pressable>
            ) : !isYours && onPressStory ? (
              <Pressable
                onPress={() => onPressStory(story)}
                accessibilityRole="button"
                accessibilityLabel={`Open story from ${story.name}`}
              >
                {content}
              </Pressable>
            ) : (
              content
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  storyItem: { width: 74, alignItems: "center", gap: 6 },
  storyGradientRing: { padding: 2, borderRadius: 999, backgroundColor: "#0061A3" },
  storyRingMuted: { backgroundColor: "#94A3B8" },
  storyInnerRing: { padding: 2, borderRadius: 999, backgroundColor: "#FFFFFF" },
  placeholderRing: { padding: 2, borderRadius: 999, backgroundColor: "#FFFFFF" },
  placeholderFace: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  plus: { fontSize: 28, color: "#64748B", fontWeight: "300", marginTop: -2 },
  storyImage: { width: 60, height: 60, borderRadius: 30 },
  storyLabel: { fontSize: 10, color: "#3F4752", fontWeight: "500", textAlign: "center" },
});
