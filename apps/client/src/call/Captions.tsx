import { StyleSheet, Text, View } from "react-native";
import { font, radius, studio, type } from "../ui/theme.ts";

const TAIL = 180;

/** The last stretch of a long turn, cut at a word, so captions stay two lines or so. */
export function captionTail(text: string): string {
  return text.length > TAIL ? `…${text.slice(-TAIL).replace(/^\S*\s/, "")}` : text;
}

/** Live subtitles of the turn being streamed, like captions in a video call. */
export function Captions({
  name,
  text,
  bottom,
  compact = false,
}: {
  /** Omit where the speaker is already named on screen. */
  name?: string;
  text: string;
  /** Distance from the bottom of the stage: above whatever the view keeps there. */
  bottom: number;
  compact?: boolean;
}) {
  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="none">
      <View style={[styles.box, compact && styles.boxCompact]}>
        <Text style={[styles.text, compact && styles.textCompact]} accessibilityLiveRegion="polite">
          {name ? <Text style={styles.name}>{name} </Text> : null}
          {captionTail(text)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  box: {
    maxWidth: 760,
    marginHorizontal: 20,
    backgroundColor: studio.plate,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  boxCompact: { marginHorizontal: 12, paddingHorizontal: 14, paddingVertical: 9 },
  text: { color: studio.seatText, fontFamily: font.body, fontSize: type.lg, lineHeight: 27 },
  textCompact: { fontSize: type.md, lineHeight: 22 },
  name: { fontFamily: font.bodyBold },
});
