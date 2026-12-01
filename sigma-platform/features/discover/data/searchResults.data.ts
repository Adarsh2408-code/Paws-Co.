import type { FeaturedCurator, PremiumToolkit, SearchResultTile, SearchTab } from "../types/discover.types";

export const searchTabs: SearchTab[] = [
  { id: "posts", label: "Posts", active: true },
  { id: "products", label: "Products" },
  { id: "courses", label: "Courses" },
  { id: "users", label: "Users" },
];

export const searchResultTiles: SearchResultTile[] = Array.from({ length: 9 }).map((_, index) => ({
  id: `tile-${index + 1}`,
  image: "https://images.unsplash.com/photo-1477346611705-65d1883cee1e?q=80&w=500&auto=format&fit=crop",
}));

export const featuredCurators: FeaturedCurator[] = [
  { id: "curator-1", username: "studio_jakarta", name: "Jakarta Sans Founders" },
  { id: "curator-2", username: "type_enthusiast", name: "Marcus Aurelius", followed: true },
  { id: "curator-3", username: "kern_and_burn", name: "Elena Gilbert" },
];

export const premiumToolkits: PremiumToolkit[] = [
  { id: "toolkit-main", label: "Type Pack Vol 1" },
  { id: "toolkit-1", label: "$29.00" },
  { id: "toolkit-2", label: "Studio Kit" },
];
