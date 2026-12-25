import React, { useEffect, useRef } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { EngagementProvider } from '../features/engagement/EngagementContext';
import { AccountScreen } from '../features/marketplace/screens/AccountScreen';
import { AddressesScreen } from '../features/marketplace/screens/AddressesScreen';
import { CartScreen } from '../features/marketplace/screens/CartScreen';
import { CategoriesScreen } from '../features/marketplace/screens/CategoriesScreen';
import { CheckoutScreen } from '../features/marketplace/screens/CheckoutScreen';
import { HomeScreen } from '../features/marketplace/screens/HomeScreen';
import { OrderConfirmationScreen } from '../features/marketplace/screens/OrderConfirmationScreen';
import { OrderDetailScreen } from '../features/marketplace/screens/OrderDetailScreen';
import { OrdersScreen } from '../features/marketplace/screens/OrdersScreen';
import { PetProfilesScreen } from '../features/marketplace/screens/PetProfilesScreen';
import { ProductDetailScreen } from '../features/marketplace/screens/ProductDetailScreen';
import { SearchResultsScreen } from '../features/marketplace/screens/SearchResultsScreen';
import { WishlistScreen } from '../features/marketplace/screens/WishlistScreen';
import { ScreenLoader, ToastProvider } from '../features/shared/components';
import { cartApi, cartKeys, useCart } from '../services/cartApi';
import { queryClient } from '../utils/queryClient';
import { colors, radii } from '../theme/tokens';
import type { CreateOrderResponseDto, Species } from '../types/marketplace';
import { AuthProvider, useAuth } from './AuthContext';
import AuthStack from './AuthStack';

export type MarketplaceTabParamList = {
  HomeTab: undefined;
  CategoriesTab: undefined;
  CartTab: undefined;
  AccountTab: undefined;
};

export type RootMarketplaceStackParamList = {
  Tabs: undefined;
  SearchResults: {
    query?: string;
    species?: Species;
    categoryId?: string;
    categoryName?: string;
  };
  ProductDetail: { productId: string };
  Checkout: undefined;
  OrderConfirmation: { order: CreateOrderResponseDto };
  Orders: undefined;
  OrderDetail: { orderId: string };
  Addresses: undefined;
  Wishlist: undefined;
  PetProfiles: undefined;
  AuthModal: undefined;
};

const Tab = createBottomTabNavigator<MarketplaceTabParamList>();
const RootStack = createNativeStackNavigator<RootMarketplaceStackParamList>();
const navigationRef = createNavigationContainerRef<RootMarketplaceStackParamList>();

const homeSvg = (color: string) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5z" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const categoriesSvg = (color: string) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1" stroke="${color}" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="1" stroke="${color}" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="1" stroke="${color}" stroke-width="1.8"/><rect x="14" y="14" width="7" height="7" rx="1" stroke="${color}" stroke-width="1.8"/></svg>`;
const cartSvg = (color: string) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19" r="1.5" fill="${color}"/><circle cx="16.5" cy="19" r="1.5" fill="${color}"/></svg>`;
const accountSvg = (color: string) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" stroke="${color}" stroke-width="1.8"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/></svg>`;

function MarketplaceTabs({
  onOpenSearch,
  onOpenProduct,
  onOpenCheckout,
  onOpenAuth,
  onOpenSection,
}: {
  onOpenSearch: (params: RootMarketplaceStackParamList['SearchResults']) => void;
  onOpenProduct: (productId: string) => void;
  onOpenCheckout: () => void;
  onOpenAuth: () => void;
  onOpenSection: (section: 'orders' | 'addresses' | 'wishlist' | 'pets' | 'seller') => void;
}) {
  const { isAuthenticated } = useAuth();
  const cartQuery = useCart(isAuthenticated);
  const cartCount = cartQuery.data?.itemCount ?? 0;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedInk,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          minHeight: 58,
          paddingTop: 6,
          paddingBottom: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <SvgXml xml={homeSvg(color)} width={22} height={22} />,
        }}
      >
        {() => (
          <HomeScreen
            onOpenSearch={(params) =>
              onOpenSearch({
                query: params?.query,
                species: params?.species,
              })
            }
            onOpenProduct={(product) => onOpenProduct(product.id)}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="CategoriesTab"
        options={{
          tabBarLabel: 'Categories',
          tabBarIcon: ({ color }) => <SvgXml xml={categoriesSvg(color)} width={22} height={22} />,
        }}
      >
        {() => (
          <CategoriesScreen
            onSelectCategory={({ categoryId, categoryName, species }) =>
              onOpenSearch({ categoryId, categoryName, species })
            }
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="CartTab"
        options={{
          tabBarLabel: 'Cart',
          tabBarIcon: ({ color }) => (
            <View style={styles.cartIconWrapper}>
              <SvgXml xml={cartSvg(color)} width={22} height={22} />
              {cartCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {cartCount > 99 ? '99+' : cartCount}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      >
        {({ navigation }) => (
          <CartScreen
            onBrowseCatalog={() => navigation.navigate('HomeTab')}
            onProceedToCheckout={onOpenCheckout}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="AccountTab"
        options={{
          tabBarLabel: 'Account',
          tabBarIcon: ({ color }) => <SvgXml xml={accountSvg(color)} width={22} height={22} />,
        }}
      >
        {() => <AccountScreen onOpenAuth={onOpenAuth} onOpenSection={onOpenSection} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function Navigation() {
  const { isAuthenticated, isLoading } = useAuth();
  const pendingCheckoutAfterAuth = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !pendingCheckoutAfterAuth.current) {
      return;
    }

    pendingCheckoutAfterAuth.current = false;

    const completeCheckoutRedirect = async () => {
      try {
        await cartApi.mergeGuestCartIntoServer();
        await queryClient.invalidateQueries({ queryKey: cartKeys.all });
      } catch (e) {
        console.warn('Navigation: Guest cart merge before checkout failed', e);
      }

      if (!navigationRef.isReady()) {
        return;
      }

      if (navigationRef.canGoBack()) {
        navigationRef.goBack();
      }
      navigationRef.navigate('Checkout');
    };

    void completeCheckoutRedirect();
  }, [isAuthenticated]);

  if (isLoading) {
    return <ScreenLoader label="Preparing Paws-Co..." />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="Tabs">
          {({ navigation }) => (
            <MarketplaceTabs
              onOpenSearch={(params) => navigation.navigate('SearchResults', params)}
              onOpenProduct={(productId) => navigation.navigate('ProductDetail', { productId })}
              onOpenCheckout={() => {
                if (!isAuthenticated) {
                  pendingCheckoutAfterAuth.current = true;
                  navigation.navigate('AuthModal');
                  return;
                }
                navigation.navigate('Checkout');
              }}
              onOpenAuth={() => navigation.navigate('AuthModal')}
              onOpenSection={(section) => {
                if (section === 'orders') navigation.navigate('Orders');
                if (section === 'addresses') navigation.navigate('Addresses');
                if (section === 'wishlist') navigation.navigate('Wishlist');
                if (section === 'pets') navigation.navigate('PetProfiles');
              }}
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="SearchResults">
          {({ route, navigation }) => (
            <SearchResultsScreen
              initialQuery={route.params?.query}
              initialSpecies={route.params?.species}
              initialCategoryId={route.params?.categoryId}
              initialCategoryName={route.params?.categoryName}
              onBack={() => navigation.goBack()}
              onOpenProduct={(product) =>
                navigation.navigate('ProductDetail', { productId: product.id })
              }
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="ProductDetail">
          {({ route, navigation }) => (
            <ProductDetailScreen
              productId={route.params.productId}
              onBack={() => navigation.goBack()}
              onOpenAuth={() => navigation.navigate('AuthModal')}
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="Checkout">
          {({ navigation }) => (
            <CheckoutScreen
              onBack={() => navigation.goBack()}
              onOrderConfirmed={(order) =>
                navigation.replace('OrderConfirmation', { order })
              }
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="OrderConfirmation">
          {({ route, navigation }) => (
            <OrderConfirmationScreen
              order={route.params.order}
              onTrackOrder={(orderId) => navigation.replace('OrderDetail', { orderId })}
              onContinueShopping={() => navigation.navigate('Tabs')}
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="Orders">
          {({ navigation }) => (
            <OrdersScreen
              onBack={() => navigation.goBack()}
              onOpenOrder={(orderId) => navigation.navigate('OrderDetail', { orderId })}
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="OrderDetail">
          {({ route, navigation }) => (
            <OrderDetailScreen
              orderId={route.params.orderId}
              onBack={() => navigation.goBack()}
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="Addresses">
          {({ navigation }) => <AddressesScreen onBack={() => navigation.goBack()} />}
        </RootStack.Screen>

        <RootStack.Screen name="Wishlist">
          {({ navigation }) => (
            <WishlistScreen
              onBack={() => navigation.goBack()}
              onOpenProduct={(product) =>
                navigation.navigate('ProductDetail', { productId: product.id })
              }
            />
          )}
        </RootStack.Screen>

        <RootStack.Screen name="PetProfiles">
          {({ navigation }) => <PetProfilesScreen onBack={() => navigation.goBack()} />}
        </RootStack.Screen>

        <RootStack.Screen
          name="AuthModal"
          options={{ presentation: 'modal' }}
          component={AuthStack}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

export default function RootNavigator() {
  return (
    <AuthProvider>
      <ToastProvider>
        <EngagementProvider>
          <Navigation />
        </EngagementProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  cartIconWrapper: {
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.surface,
  },
});
