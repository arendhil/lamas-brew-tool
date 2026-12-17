import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  SHOPS,
  shopActions,
  type Shop,
  type ShopActionKind,
} from "@/content/shops";
import { t, type MessageKey } from "@/i18n";
import { colors, spacing } from "@/theme";

/** Abre um link fora do app; se nada abrir (sem app de e-mail, por exemplo), avisa. */
export async function openExternal(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t("shops.openFailed"));
  }
}

const ACTION_LABEL: Record<ShopActionKind, MessageKey> = {
  site: "shops.action.site",
  map: "shops.action.map",
  phone: "shops.action.phone",
  whatsApp: "shops.action.whatsApp",
  email: "shops.action.email",
};

function ShopCard({ shop }: { shop: Shop }) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.name}>
        {shop.name}
      </Text>
      {shop.kind === "physical" && (
        <>
          <Text style={styles.body}>{t("shops.weekdays", shop.weekdays)}</Text>
          <Text style={styles.body}>{t("shops.saturday", shop.saturday)}</Text>
          {!shop.holidays && (
            <Text style={styles.body}>{t("shops.closedHolidays")}</Text>
          )}
        </>
      )}
      {shopActions(shop).map((action) => {
        const label = t(ACTION_LABEL[action.kind], { value: action.value });
        return (
          <Pressable
            key={action.kind}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => void openExternal(action.url)}
            style={styles.action}
          >
            {/* Selecionável: se o link não abrir, dá para copiar o dado. */}
            <Text selectable style={styles.actionText}>
              {action.value}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Lojas da Lamas Brew Shop (tarefa 0020): cada toque abre o mapa, o discador, o WhatsApp, o e-mail ou o site. */
export default function ShopsScreen() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
    >
      {SHOPS.map((shop) => (
        <ShopCard key={shop.name} shop={shop} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.text,
  },
  name: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "bold",
  },
  body: {
    color: colors.text,
    fontSize: 16,
  },
  action: {
    backgroundColor: colors.buttonBackground,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actionText: {
    color: colors.buttonText,
    fontSize: 16,
  },
});
