import type { NavigatorScreenParams } from "@react-navigation/native";
import type { CatalogSortOption } from "../types/marketplace";

export type CommerceTabParamList = {
  Home: undefined;
  Categories: undefined;
  Cart: undefined;
  Account: undefined;
};

export type RootCommerceStackParamList = {
  Tabs: NavigatorScreenParams<CommerceTabParamList> | undefined;
  SearchResults: {
    q?: string;
    species?: string;
    categoryId?: number;
    categorySlug?: string;
    categoryName?: string;
    lifeStage?: string;
    dietaryTag?: string;
    sort?: CatalogSortOption;
  };
  ProductDetail: {
    slug: string;
    title?: string;
  };
  SellerDashboard: undefined;
  SellerKyc: undefined;
  Auth: undefined;
};
