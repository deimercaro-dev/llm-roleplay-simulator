import type { Speaker } from "@sim/contracts";
import { useState } from "react";
import { type LayoutChangeEvent, ScrollView, StyleSheet, View } from "react-native";
import { useReducedMotion } from "../ui/useReducedMotion.ts";
import type { SeatView } from "./seats.ts";
import { Tile } from "./Tile.tsx";

interface Props {
  seats: SeatView[];
  /** Who fills the main tile: the speaker, whoever is about to speak, or the last one. */
  focus?: Speaker;
  compact?: boolean;
}

const GAP = 8;
const MIN_THUMB = 76;
const MAX_THUMB = 220;
/** Height of the filmstrip, with its gap: captions sit above it. */
export const stripSpace = (compact: boolean) => (compact ? 92 : 112) + GAP;

/** The active speaker edge to edge, everyone else in a filmstrip underneath. */
export function SpeakerView({ seats, focus, compact = false }: Props) {
  const reduced = useReducedMotion();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) =>
    setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  const main = seats.find((s) => s.id === focus) ?? seats[0];
  const others = seats.filter((s) => s !== main);
  // A short stage (phones with the conversation open) keeps the speaker and drops the strip.
  const strip = others.length > 0 && box.h > 300 ? stripSpace(compact) : 0;
  // Thumbnails share the width so the whole cast stays in view; only a crowd that would
  // shrink them below MIN_THUMB falls back to scrolling the strip.
  const share = Math.floor((box.w - GAP * (others.length - 1)) / others.length);
  const thumbW = Math.min(MAX_THUMB, Math.max(MIN_THUMB, share));

  return (
    <View style={styles.room} onLayout={onLayout}>
      {box.w > 0 && main ? (
        <>
          <Tile
            key={main.id}
            seat={main}
            width={box.w}
            height={Math.max(0, box.h - strip)}
            reduced={reduced}
            variant="main"
          />
          {strip ? (
            <ScrollView
              horizontal
              style={{ height: strip - GAP, flexGrow: 0 }}
              contentContainerStyle={styles.strip}
              showsHorizontalScrollIndicator={false}
            >
              {others.map((seat) => (
                <Tile
                  key={seat.id}
                  seat={seat}
                  width={thumbW}
                  height={strip - GAP}
                  reduced={reduced}
                  variant="mini"
                />
              ))}
            </ScrollView>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, gap: GAP },
  strip: { gap: GAP, flexGrow: 1, justifyContent: "center" },
});
