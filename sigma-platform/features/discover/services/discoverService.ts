import { discoverChips, discoverItems } from "../data/discover.data";
import { featuredCurators, premiumToolkits, searchResultTiles, searchTabs } from "../data/searchResults.data";
import type { DiscoverChip, DiscoverItem, FeaturedCurator, PremiumToolkit, SearchResultTile, SearchTab } from "../types/discover.types";

export async function getDiscoverChips(): Promise<DiscoverChip[]> {
  return Promise.resolve(discoverChips);
}

export async function getDiscoverItems(): Promise<DiscoverItem[]> {
  return Promise.resolve(discoverItems);
}

export async function getSearchTabs(): Promise<SearchTab[]> {
  return Promise.resolve(searchTabs);
}

export async function getSearchResultTiles(): Promise<SearchResultTile[]> {
  return Promise.resolve(searchResultTiles);
}

export async function getFeaturedCurators(): Promise<FeaturedCurator[]> {
  return Promise.resolve(featuredCurators);
}

export async function getPremiumToolkits(): Promise<PremiumToolkit[]> {
  return Promise.resolve(premiumToolkits);
}
