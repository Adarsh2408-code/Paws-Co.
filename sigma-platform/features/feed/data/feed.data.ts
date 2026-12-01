import type { Post, Story } from "../types/feed.types";

export const stories: Story[] = [
  {
    id: "story-you",
    name: "Your story",
    image: "",
    pendingAdd: true,
  },
  {
    id: "story-elena",
    name: "elena_design",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBJ0_YY8DCml9y37NR2bmSubLe5z_mNOalTsLN1NATHLCkL2UjOmRvEpAfuQHrWhn3i46UN-FHb7xhGE57TI4eTrcXR3edtMmAjtjnR5jUVnOsns1Kenr0O9xROLO9rgAShPkQ8-rkl9u6Xt_kzgMxW-xd-7XEAOHui3aMWYEr-mNROkkkb76S124TjI4w1vT80kJmkjmR1PCcoR84s3GSpMlhpZoIxIe5x2TYpsI20yVj6kX-WVTFRvMkUdoRD6rkDtlUdxcE7C42T",
    mediaType: "image",
    slides: [
      {
        id: "elena-s1",
        uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuBJ0_YY8DCml9y37NR2bmSubLe5z_mNOalTsLN1NATHLCkL2UjOmRvEpAfuQHrWhn3i46UN-FHb7xhGE57TI4eTrcXR3edtMmAjtjnR5jUVnOsns1Kenr0O9xROLO9rgAShPkQ8-rkl9u6Xt_kzgMxW-xd-7XEAOHui3aMWYEr-mNROkkkb76S124TjI4w1vT80kJmkjmR1PCcoR84s3GSpMlhpZoIxIe5x2TYpsI20yVj6kX-WVTFRvMkUdoRD6rkDtlUdxcE7C42T",
        mediaType: "image",
      },
      {
        id: "elena-s2",
        uri: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&q=80&auto=format&fit=crop",
        mediaType: "image",
      },
    ],
  },
];

export const posts: Post[] = [
  {
    id: "post-1",
    username: "elena_design",
    avatar:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCUMUdUb8zV7d_R8zytftEAC6MnQfx4Qm5qjXQlT5pd-P24SU5uFK-8UpE40Ls78vwzQUDkOc6gauBytgLV6q8LnXoKDajt570wgoLMPPfWI-oX8v5TjZykNlgAprHLDW5oYbyWOPlmO2s0dKSKK0D8q67KeccyPXNDRUgmUSVKcGCq2U9hel-P5jNRtAy07JhVuL3-3V7gr5UXB4RmIz43FQVHU4rFCOzg24ubNWDl9NDJ101ckcw-jaeeHVja92BAY0ZSsI7tFeF3",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCPS-KcEvxd-wejoqimVD1U8RAXNGJpqHjr90AX9Y0mqGRYiR54zcawzgLruEc-LM7mExRQFBaNghS7HVGAldkkM4d4GV44RSvlKYaMEVysHLL1l0Uv7vjsiMkRSdeMhscXsIbdGCrG4LDaIHdZ8hwti78-9vhg6BOAYVYE8bw1KVK-ViI2X0ykGbuf3r4Mek90yfWGPxrgI7WKf3JOJEp7R8xwVtrrYsg4tVigbk7uf-aTacFUfJ6U47idSPq99DkFEXegPOxsd2rM",
    likes: "1,240 likes",
    caption: "Curating the new visual language for Aura. Focus on tactile materials and monochromatic depth.",
    commentsLabel: "View all 14 comments",
    timeLabel: "2 hours ago",
    imageRatio: "square",
  },
];
