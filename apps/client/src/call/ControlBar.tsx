import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { font, radius, space, studio, type } from "../ui/theme.ts";

type IconName = ComponentProps<typeof Ionicons>["name"];

export interface Control {
  key: string;
  icon: IconName;
  label: string;
  onPress: () => void;
  on?: boolean;
  disabled?: boolean;
}

interface Props {
  controls: Control[];
  end?: { label: string; onPress: () => void };
  /** Floating tray above the bar (reaction picker). */
  tray?: React.ReactNode;
  compact?: boolean;
}

/** Call controls in one centred row, hang-up last and set apart. */
export function ControlBar({ controls, end, tray, compact = false }: Props) {
  return (
    <View style={[styles.bar, compact && styles.barCompact]}>
      {tray ? <View style={styles.tray}>{tray}</View> : null}
      {controls.map((c) => (
        <Pressable
          key={c.key}
          onPress={c.onPress}
          disabled={c.disabled}
          accessibilityRole="button"
          accessibilityLabel={c.label}
          accessibilityState={{ disabled: c.disabled, selected: c.on }}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.control,
            compact && styles.controlCompact,
            (pressed || hovered) && !c.disabled && styles.controlHover,
            c.on && styles.controlOn,
            c.disabled && styles.disabled,
          ]}
        >
          <Ionicons name={c.icon} size={21} color={c.on ? studio.ink : studio.seatText} />
          {!compact ? (
            <Text style={[styles.label, c.on && { color: studio.ink }]} numberOfLines={1}>
              {c.label}
            </Text>
          ) : null}
        </Pressable>
      ))}
      {end ? (
        <Pressable
          onPress={end.onPress}
          accessibilityRole="button"
          accessibilityLabel={end.label}
          style={({ pressed }) => [
            styles.control,
            compact ? styles.controlCompact : styles.endGap,
            styles.end,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="call" size={19} color="#FFFFFF" style={styles.hangIcon} />
          {!compact ? (
            <Text style={styles.label} numberOfLines={1}>
              {end.label}
            </Text>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: studio.ink,
  },
  barCompact: { gap: 6, paddingHorizontal: space.md },
  tray: {
    position: "absolute",
    bottom: "100%",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 2,
  },
  control: {
    minWidth: 84,
    flexShrink: 1,
    height: 58,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: studio.control,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  /** Narrow screens: every control shares the row, so hang-up never leaves the screen. */
  controlCompact: { flex: 1, minWidth: 0, maxWidth: 64, height: 50, paddingHorizontal: 0 },
  controlOn: { backgroundColor: studio.seatText },
  controlHover: { backgroundColor: studio.controlOn },
  disabled: { opacity: 0.4 },
  label: { color: studio.seatText, fontFamily: font.body, fontSize: type.xs + 1 },
  end: { backgroundColor: studio.hangUp, borderRadius: radius.md + 2 },
  endGap: { marginLeft: space.md },
  hangIcon: { transform: [{ rotate: "135deg" }] },
});
