import type { DiscoverChip, DiscoverItem } from "../types/discover.types";

/** Screen copy — move to CMS/API later */
export const discoverScreenCopy = {
  tagline: "Projects, prints, reels — all in one place.",
  sectionTitle: "For you",
};

export const discoverChips: DiscoverChip[] = [
  { id: "all", label: "All", active: true },
  { id: "reels", label: "Reels" },
  { id: "typography", label: "Typography" },
  { id: "print", label: "Print" },
  { id: "3d", label: "3D" },
];

const u = (id: string, w = 800) => `https://images.unsplash.com/${id}?w=${w}&q=80&auto=format&fit=crop`;

export const discoverItems: DiscoverItem[] = [
  {
    id: "d1",
    image: u("photo-1618005182384-a83a8bd57fbe"),
    title: "Abstract forms",
    subtitle: "Digital art",
  },
  {
    id: "d2",
    image: u("photo-1558618666-fcd25c85cd64"),
    large: true,
    title: "Studio light",
    subtitle: "Photography",
  },
  {
    id: "d3",
    image: u("photo-1561070791-2526d30994b5"),
    title: "Editorial",
    subtitle: "Layout",
  },
  {
    id: "d4",
    image: u("photo-1634017837934-6c336b5ee93a"),
    title: "Glass & color",
    subtitle: "3D render",
  },
  {
    id: "d5",
    image: u("photo-1620641788421-7a1c342ea42e"),
    title: "Gradients",
    subtitle: "Wallpaper",
  },
  {
    id: "d6",
    image: u("photo-1558591710-4b4a1ae0a04a"),
    large: true,
    title: "Paper craft",
    subtitle: "Typography",
  },
  {
    id: "d7",
    image: u("photo-1500530855697-b586d89ba3ee"),
    title: "Forest mist",
    subtitle: "Nature",
  },
  {
    id: "d8",
    image: u("photo-1550745165-9bc0b252726f"),
    title: "Retro tech",
    subtitle: "Still life",
  },
  {
    id: "d9",
    image: u("photo-1614850523459-c2f4c699c52e"),
    title: "Neon wave",
    subtitle: "Motion",
  },
];
