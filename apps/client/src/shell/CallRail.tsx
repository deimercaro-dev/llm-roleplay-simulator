import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { UiCopy } from "../i18n/ui.ts";
import type { IconName } from "../ui/emblems.ts";
import { Logo } from "../ui/Logo.tsx";
import { radius, space, studio } from "../ui/theme.ts";

/** The sidebar during a call: just the way out, so the room gets the screen. */
export function CallRail({ onBack, t }: { onBack: () => void; t: UiCopy }) {
  const button = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
        styles.button,
        (hovered || pressed) && styles.hover,
      ]}
    >
      <Ionicons name={icon} size={20} color={studio.seatMuted} />
    </Pressable>
  );
  return (
    <View style={styles.rail}>
      <Logo size={32} />
      {button("chevron-back", t.back, onBack)}
      <View style={styles.spacer} />
      {button("bookmark-outline", t.memory.title, () => router.push("/memory"))}
      {button("options-outline", t.settings.open, () => router.push("/settings"))}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: 64,
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.lg,
    backgroundColor: studio.ink,
  },
  spacer: { flex: 1 },
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  hover: { backgroundColor: studio.control },
});
