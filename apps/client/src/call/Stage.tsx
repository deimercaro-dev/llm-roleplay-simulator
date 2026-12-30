import { useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import { font, radius, space, studio, type } from "../ui/theme.ts";
import { Seat } from "./Seat.tsx";
import { aroundTable, type SeatView } from "./seats.ts";

interface Props {
  seats: SeatView[];
  /** Main line in the middle of the table (who speaks to whom, or the session state). */
  title: string;
  subtitle?: string;
  /** What is being said right now, shown on the table under the title. */
  caption?: string;
  compact?: boolean;
}

const PAD = 10;
const NAME = 22; // name line under each face
const FRAME = 12; // ring and its gap, both sides

/**
 * The meeting room from above: a quiet table with everyone around it and the words of
 * whoever holds the floor in the middle. The table is sized from the space the seats
 * leave, so names, faces and text never land on each other.
 */
export function Stage({ seats, title, subtitle, caption, compact = false }: Props) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) =>
    setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  const size = compact ? (seats.length > 6 ? 46 : 56) : Math.min(box.w, box.h) > 560 ? 92 : 64;
  const seatW = size + (compact ? 24 : 40);
  const seatH = size + FRAME + NAME;
  const rx = Math.max(0, box.w / 2 - seatW / 2 - PAD);
  const ry = Math.max(0, box.h / 2 - seatH / 2 - PAD);
  // aroundTable keeps every seat at 0.9 or more of one half-axis; the table stays inside it.
  const tx = Math.max(60, rx * 0.9 - (size + FRAME) / 2 - space.md);
  const ty = Math.max(32, ry * 0.9 - seatH / 2 - space.md);

  return (
    <View style={styles.room} onLayout={onLayout}>
      {box.w > 0 ? (
        <>
          <View
            style={[
              styles.table,
              {
                width: tx * 2,
                height: ty * 2,
                left: box.w / 2 - tx,
                top: box.h / 2 - ty,
                borderRadius: Math.min(tx, ty) * 0.24,
                padding: compact ? space.sm : space.xl,
              },
            ]}
          >
            <Text
              style={[styles.title, compact && { fontSize: type.sm, lineHeight: 18 }]}
              numberOfLines={2}
              accessibilityLiveRegion="polite"
            >
              {title}
            </Text>
            {caption && !compact ? (
              <Text style={styles.caption} numberOfLines={5}>
                {caption}
              </Text>
            ) : null}
            {subtitle ? (
              <Text style={styles.sub} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {seats.map((s) => {
            const at = aroundTable(s);
            return (
              <View
                key={s.id}
                style={[
                  styles.seat,
                  {
                    width: seatW,
                    left: box.w / 2 + at.x * rx - seatW / 2,
                    top: box.h / 2 + at.y * ry - seatH / 2,
                  },
                ]}
              >
                <Seat seat={s} size={size} />
              </View>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, backgroundColor: studio.wall, overflow: "hidden", borderRadius: radius.lg },
  table: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    overflow: "hidden",
    backgroundColor: studio.table,
    borderWidth: 1,
    borderColor: studio.tableEdge,
  },
  title: {
    color: studio.seatText,
    fontFamily: font.displaySemi,
    fontSize: type.xl,
    lineHeight: 30,
    textAlign: "center",
  },
  caption: {
    color: studio.seatText,
    fontFamily: font.body,
    fontSize: type.lg,
    lineHeight: 28,
    textAlign: "center",
    maxWidth: 520,
  },
  sub: {
    color: studio.seatMuted,
    fontFamily: font.body,
    fontSize: type.sm,
    textAlign: "center",
  },
  seat: { position: "absolute", alignItems: "center" },
});
