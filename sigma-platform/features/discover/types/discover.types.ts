export type DiscoverChip = {
  id: string;
  label: string;
  active?: boolean;
};

export type DiscoverItem = {
  id: string;
  image: string;
  large?: boolean;
  /** Short label shown on tile (optional) */
  title?: string;
  /** e.g. category or creator hint */
  subtitle?: string;
};

export type SearchTab = {
  id: string;
  label: string;
  active?: boolean;
};

export type SearchResultTile = {
  id: string;
  image: string;
};

export type FeaturedCurator = {
  id: string;
  username: string;
  name: string;
  followed?: boolean;
};

export type PremiumToolkit = {
  id: string;
  label: string;
};
