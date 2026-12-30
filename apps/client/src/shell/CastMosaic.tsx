import { useState } from "react";
import { type LayoutChangeEvent, StyleSheet, View } from "react-native";
import type { SeatView } from "../call/seats.ts";
import { Tile } from "../call/Tile.tsx";
import { mosaic } from "../call/views.ts";

const GAP = 8;

/** Everyone who will be in the call, as one group picture made of video tiles. */
export function CastMosaic({ seats }: { seats: SeatView[] }) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const unit = Math.min(140, Math.max(72, (width - GAP * 3) / 4));
  const { tiles, height } = mosaic(seats.length, width, unit, GAP);
  return (
    <View style={[styles.box, { height }]} onLayout={onLayout}>
      {width > 0
        ? tiles.map((at, i) => {
            const seat = seats[i];
            return seat ? (
              <View key={seat.id} style={[styles.tile, { left: at.x, top: at.y }]}>
                <Tile seat={seat} width={at.w} height={at.h} reduced variant="mini" />
              </View>
            ) : null;
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: "100%" },
  tile: { position: "absolute" },
});
