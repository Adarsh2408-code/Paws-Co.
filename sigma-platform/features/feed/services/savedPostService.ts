import ApiClient from "../../../services/ApiClient";

export interface SavedPostCollection {
  id: number;
  userId: string;
  savedPostId: number;
  collectionName: string;
  savedPost?: {
    id: number;
    userId: string;
    userName?: string;
    content: string;
    mediaUrl?: string;
    postType: number;
    created: string;
    commentCount: number;
    likesCount: number;
    userProfileImage?: string;
  };
}

export async function getSavedPosts(collectionName?: string) {
  const res = await ApiClient.get<SavedPostCollection[]>("/SavedPostCollections", {
    params: { collectionName },
  });
  return res.data;
}

export async function savePost(postId: number, collectionName?: string) {
  try {
    const res = await ApiClient.post<number>("/SavedPostCollections", {
      savedPostId: postId,
      collectionName: collectionName || "General",
    });
    return res.data;
  } catch (err: any) {
    if (err.response?.status === 409) {
      // Conflict: often means already saved, though my backend doesn't check yet
      return null;
    }
    throw err;
  }
}

export async function deleteSavedPost(id: number) {
  await ApiClient.delete(`/SavedPostCollections/${id}`);
}

/** Collection row id for unsave, or null if this post is not in saved collections. */
export async function findSavedCollectionIdForPost(postId: number): Promise<number | null> {
  const rows = await getSavedPosts();
  const match = rows.find((r) => r.savedPostId === postId || r.savedPost?.id === postId);
  return match ? match.id : null;
}
