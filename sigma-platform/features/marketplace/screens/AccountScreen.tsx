import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card, Chip } from '../../../components/ui';
import { changeAppLanguage, type SupportedLanguage } from '../../../i18n';
import { useAuth } from '../../../navigation/AuthContext';
import { colors, spacing, typography } from '../../../theme/tokens';

export interface AccountScreenProps {
  onOpenAuth: () => void;
  onOpenSection?: (section: 'orders' | 'addresses' | 'wishlist' | 'pets' | 'seller') => void;
}

export function AccountScreen({ onOpenAuth, onOpenSection }: AccountScreenProps) {
  const { t, i18n } = useTranslation();
  const { isAuthenticated, user, roles, signOut } = useAuth();
  const isSeller = roles.some((role) => role.toLowerCase() === 'seller');
  const activeLanguage: SupportedLanguage = i18n.language === 'hi' ? 'hi' : 'en';

  const handleLanguageChange = (lang: SupportedLanguage) => {
    void changeAppLanguage(lang, isAuthenticated);
  };

  const languageCard = (
    <Card style={styles.languageCard}>
      <Text style={styles.menuTitle}>{t('account.language')}</Text>
      <View style={styles.languageRow}>
        <Chip
          label={t('account.english')}
          selected={activeLanguage === 'en'}
          onPress={() => handleLanguageChange('en')}
        />
        <Chip
          label={t('account.hindi')}
          selected={activeLanguage === 'hi'}
          onPress={() => handleLanguageChange('hi')}
        />
      </View>
    </Card>
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>{t('account.title')}</Text>
          {languageCard}
          <Card style={styles.guestCard}>
            <Text style={styles.cardTitle}>{t('auth.signInTitle')}</Text>
            <Text style={styles.cardBody}>{t('auth.signInSubtitle')}</Text>
            <Button title={t('auth.signInCta')} fullWidth onPress={onOpenAuth} />
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{user?.fullName || user?.userName || t('account.title')}</Text>
          {isSeller ? <Badge label="Seller" tone="accent" /> : null}
        </View>
        {user?.email ? <Text style={styles.subtitle}>{user.email}</Text> : null}

        {languageCard}

        <View style={styles.menuList}>
          <Card onPress={() => onOpenSection?.('orders')} style={styles.menuItem}>
            <Text style={styles.menuTitle}>{t('account.orders')}</Text>
          </Card>
          <Card onPress={() => onOpenSection?.('addresses')} style={styles.menuItem}>
            <Text style={styles.menuTitle}>{t('account.addresses')}</Text>
          </Card>
          <Card onPress={() => onOpenSection?.('wishlist')} style={styles.menuItem}>
            <Text style={styles.menuTitle}>{t('account.wishlist')}</Text>
          </Card>
          <Card onPress={() => onOpenSection?.('pets')} style={styles.menuItem}>
            <Text style={styles.menuTitle}>{t('account.myPets')}</Text>
          </Card>
          {isSeller ? (
            <Card onPress={() => onOpenSection?.('seller')} style={styles.sellerCard}>
              <Text style={styles.menuTitle}>{t('account.sellerDashboard')}</Text>
            </Card>
          ) : null}
        </View>

        <Button title={t('account.signOut')} variant="outline" fullWidth onPress={() => void signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.bodyMuted,
    marginTop: -spacing.sm,
  },
  languageCard: {
    gap: spacing.sm,
  },
  languageRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  guestCard: {
    gap: spacing.md,
  },
  cardTitle: {
    ...typography.heading,
  },
  cardBody: {
    ...typography.bodyMuted,
  },
  menuList: {
    gap: spacing.sm,
  },
  menuItem: {
    gap: 2,
  },
  sellerCard: {
    gap: 2,
    borderColor: colors.accent,
  },
  menuTitle: {
    ...typography.subheading,
  },
});
