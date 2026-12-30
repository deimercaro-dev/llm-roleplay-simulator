import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, Text, View } from "react-native";
import { font, radius, studio, type } from "../ui/theme.ts";
import { Face, LevelBars } from "./Seat.tsx";
import { type SeatView, shortRole } from "./seats.ts";

interface Props {
  seat: SeatView;
  width: number;
  height: number;
  reduced: boolean;
  /**
   * main: fills the speaker view, so it needs no ring · grid: an equal tile ·
   * mini: filmstrip and lobby thumbnail, name only.
   */
  variant?: "main" | "grid" | "mini";
}

/** A video-call tile: the persona fills it edge to edge, with a small name plate. */
export function Tile({ seat, width, height, reduced, variant = "grid" }: Props) {
  const talking = seat.speaking && seat.mood !== "thinking";
  const main = variant === "main";
  const mini = variant === "mini";
  const corner = main ? radius.lg : radius.md;
  return (
    <View
      style={{ width, height }}
      accessibilityLabel={`${seat.name}, ${seat.caption}`}
      accessibilityState={{ selected: seat.speaking }}
    >
      <Face seat={seat} width={width} height={height} radius={corner} reduced={reduced} />
      <View style={[styles.plate, main && styles.plateMain, mini && styles.plateMini]}>
        {talking ? <LevelBars active={!reduced} /> : null}
        <Text
          style={[styles.name, main && { fontSize: type.md }, mini && styles.nameMini]}
          numberOfLines={1}
        >
          {seat.name}
        </Text>
        {!mini && !seat.isUser ? (
          <Text style={[styles.role, main && { fontSize: type.md }]} numberOfLines={1}>
            {shortRole(seat.caption)}
          </Text>
        ) : null}
      </View>
      {!main && (seat.speaking || seat.addressed) ? (
        <View
          pointerEvents="none"
          style={[
            styles.ring,
            { borderRadius: corner, borderColor: seat.speaking ? studio.onAir : studio.seatText },
          ]}
        />
      ) : null}
      {seat.handRaised ? (
        <View style={styles.hand} accessibilityLabel="✋">
          <Ionicons name="hand-left" size={14} color={studio.ink} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderWidth: 3 },
  plate: {
    position: "absolute",
    left: 8,
    bottom: 8,
    maxWidth: "88%",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: studio.plate,
  },
  plateMain: {
    left: 16,
    top: 16,
    bottom: "auto",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  plateMini: { left: 4, bottom: 4, gap: 5, paddingHorizontal: 6, paddingVertical: 0 },
  name: { color: studio.seatText, fontFamily: font.body, fontSize: type.sm, flexShrink: 0 },
  nameMini: { fontSize: type.xs, lineHeight: 18, flexShrink: 1 },
  role: { color: studio.seatMuted, fontFamily: font.body, fontSize: type.sm, flexShrink: 1 },
  hand: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: studio.onAir,
    borderRadius: radius.pill,
    padding: 5,
  },
});
