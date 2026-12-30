import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Avatar } from "../avatar/Avatar.tsx";
import { font, radius, studio, type } from "../ui/theme.ts";
import { useReducedMotion } from "../ui/useReducedMotion.ts";
import type { SeatView } from "./seats.ts";

interface FaceProps {
  seat: SeatView;
  width: number;
  height?: number;
  radius?: number;
  reduced: boolean;
  /** Background of the user's own tile. */
  tint?: string;
}

/**
 * A participant's portrait: the persona's animated avatar (mood, gaze, talking mouth), or
 * a plain figure for the user. The mouth only moves once words arrive, not while thinking.
 */
export function Face({ seat, width, height = width, radius: corner, reduced, tint }: FaceProps) {
  if (seat.avatar) {
    return (
      <Avatar
        traits={seat.avatar}
        mood={seat.mood}
        speaking={seat.speaking && seat.mood !== "thinking"}
        lookX={seat.lookX}
        width={width}
        height={height}
        radius={corner}
        reduced={reduced}
      />
    );
  }
  const small = Math.min(width, height);
  return (
    <View
      style={{
        width,
        height,
        borderRadius: corner ?? Math.round(small * 0.28),
        backgroundColor: tint ?? studio.tile,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons
        name="person"
        size={Math.round(small * 0.42)}
        color={tint ? studio.ink : studio.seatMuted}
      />
    </View>
  );
}

/** One participant around the table: portrait, a ring while they hold the floor, name. */
export function Seat({ seat, size }: { seat: SeatView; size: number }) {
  const reduced = useReducedMotion();
  const ring = seat.speaking ? studio.onAir : seat.addressed ? studio.seatText : "transparent";
  return (
    <View
      style={styles.wrap}
      accessibilityLabel={`${seat.name}, ${seat.caption}`}
      accessibilityState={{ selected: seat.speaking }}
    >
      <View style={[styles.ring, { borderRadius: size * 0.28 + 6, borderColor: ring }]}>
        <Face seat={seat} width={size} reduced={reduced} tint={studio.seatText} />
        {seat.handRaised ? (
          <View style={styles.hand} accessibilityLabel="✋">
            <Ionicons name="hand-left" size={14} color={studio.ink} />
          </View>
        ) : null}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {seat.name}
      </Text>
    </View>
  );
}

/** Three bars bouncing out of phase, like a voice level meter. */
export function LevelBars({ active }: { active: boolean }) {
  const bars = useRef([0, 1, 2].map(() => new Animated.Value(0.4))).current;
  useEffect(() => {
    if (!active) return;
    const loops = bars.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 260 + i * 90, useNativeDriver: false }),
          Animated.timing(v, { toValue: 0.3, duration: 300 + i * 70, useNativeDriver: false }),
        ]),
      ),
    );
    for (const l of loops) l.start();
    return () => {
      for (const l of loops) l.stop();
    };
  }, [active, bars]);
  return (
    <View style={styles.bars} importantForAccessibility="no-hide-descendants">
      {bars.map((v, i) => (
        <Animated.View
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed set of three bars
          key={i}
          style={[styles.bar, { transform: [{ scaleY: v }] }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 2, maxWidth: "100%" },
  ring: { borderWidth: 3, padding: 3 },
  hand: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: studio.onAir,
    borderRadius: radius.pill,
    padding: 5,
  },
  name: {
    color: studio.seatText,
    fontFamily: font.body,
    fontSize: type.sm,
    lineHeight: 20,
    maxWidth: "100%",
  },
  bars: { flexDirection: "row", alignItems: "center", gap: 2, height: 12 },
  bar: { width: 3, height: 12, borderRadius: 2, backgroundColor: studio.onAir },
});
