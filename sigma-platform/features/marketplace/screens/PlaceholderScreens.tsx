import { StyleSheet, Text, View } from "react-native";

type PlaceholderScreenProps = {
  title: string;
  subtitle: string;
};

function PlaceholderScreen({ title, subtitle }: PlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>PAWS-CO.</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

export function HomeScreen() {
  return <PlaceholderScreen title="Home" subtitle="Curated pet-care essentials coming soon." />;
}

export function CategoriesScreen() {
  return <PlaceholderScreen title="Categories" subtitle="Browse food, treats, toys, and wellness." />;
}

export function CartScreen() {
  return <PlaceholderScreen title="Cart" subtitle="Your guest cart is stored locally and merges on login." />;
}

export function AccountScreen() {
  return <PlaceholderScreen title="Account" subtitle="Manage your profile, orders, and pets." />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E8E5DB",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#F7F5ED",
    borderColor: "#CFCAC0",
    borderWidth: 1,
    padding: 24,
  },
  eyebrow: {
    color: "#A88D58",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  title: {
    color: "#252E36",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    color: "#77776F",
    fontSize: 15,
    lineHeight: 22,
  },
});
