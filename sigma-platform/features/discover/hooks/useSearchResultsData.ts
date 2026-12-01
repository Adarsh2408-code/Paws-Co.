import { useEffect, useState } from "react";
import {
  getFeaturedCurators,
  getPremiumToolkits,
  getSearchResultTiles,
  getSearchTabs,
} from "../services/discoverService";
import type { FeaturedCurator, PremiumToolkit, SearchResultTile, SearchTab } from "../types/discover.types";

export function useSearchResultsData() {
  const [tabs, setTabs] = useState<SearchTab[]>([]);
  const [tiles, setTiles] = useState<SearchResultTile[]>([]);
  const [curators, setCurators] = useState<FeaturedCurator[]>([]);
  const [toolkits, setToolkits] = useState<PremiumToolkit[]>([]);

  useEffect(() => {
    void (async () => {
      const [tabData, tileData, curatorData, toolkitData] = await Promise.all([
        getSearchTabs(),
        getSearchResultTiles(),
        getFeaturedCurators(),
        getPremiumToolkits(),
      ]);
      setTabs(tabData);
      setTiles(tileData);
      setCurators(curatorData);
      setToolkits(toolkitData);
    })();
  }, []);

  return { tabs, tiles, curators, toolkits };
}
