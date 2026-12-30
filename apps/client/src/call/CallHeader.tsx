import Ionicons from "@expo/vector-icons/Ionicons";
import { TOPIC_MAX } from "@sim/contracts";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { UiCopy } from "../i18n/ui.ts";
import { font, radius, space, studio, type } from "../ui/theme.ts";

interface Props {
  t: UiCopy;
  /** The room, and what is going on in it right now. */
  title: string;
  activity?: string;
  topic?: string;
  /** Present while the topic can be changed (live call, user not just watching a replay). */
  onTopic?: (topic: string) => void;
  /** Opens the topic editor from outside (the T shortcut). */
  editing: boolean;
  onEditing: (v: boolean) => void;
  status: "live" | "replay" | "ended";
  elapsed: string;
  /** Phones: there is no rail, so the header holds the way out and the conversation toggle. */
  compact?: { onBack: () => void; thread: boolean; onThread: () => void; topInset: number };
}

/** What the call is about, first; then the room or who is talking, and the timer. */
export function CallHeader(p: Props) {
  const { t, compact } = p;
  const [draft, setDraft] = useState(p.topic ?? "");
  useEffect(() => {
    if (p.editing) setDraft(p.topic ?? "");
  }, [p.editing, p.topic]);

  const submit = () => {
    const topic = draft.trim();
    if (topic && topic !== p.topic) p.onTopic?.(topic);
    p.onEditing(false);
  };

  return (
    <View
      style={[
        styles.bar,
        compact && styles.barCompact,
        compact && { paddingTop: compact.topInset },
      ]}
    >
      {compact ? (
        <Pressable
          onPress={compact.onBack}
          accessibilityRole="button"
          accessibilityLabel={t.back}
          style={styles.iconButton}
        >
          <Ionicons name="chevron-back" size={22} color={studio.seatText} />
        </Pressable>
      ) : null}

      {p.editing && p.onTopic ? (
        <View style={styles.editor}>
          <TextInput
            autoFocus
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            maxLength={TOPIC_MAX}
            placeholder={t.agendaPlaceholder}
            placeholderTextColor={studio.seatMuted}
            style={styles.input}
            accessibilityLabel={t.agendaEdit}
            onKeyPress={(e) => {
              if ((e.nativeEvent as { key: string }).key === "Escape") p.onEditing(false);
            }}
          />
          <Pressable
            onPress={submit}
            accessibilityRole="button"
            style={({ pressed }) => [styles.save, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.saveText}>{t.agendaSave}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.titles, compact && styles.titlesCompact]}>
          <Pressable
            onPress={p.onTopic ? () => p.onEditing(true) : undefined}
            disabled={!p.onTopic}
            accessibilityRole={p.onTopic ? "button" : "header"}
            accessibilityLabel={
              p.onTopic ? `${t.agendaEdit}: ${p.topic ?? t.agendaNone}` : undefined
            }
            style={styles.topic}
          >
            <Text style={[styles.title, compact && { fontSize: type.md }]} numberOfLines={1}>
              {p.topic ?? p.title}
            </Text>
            {p.onTopic ? <Ionicons name="pencil" size={13} color={studio.seatMuted} /> : null}
          </Pressable>
          <Text style={styles.room} numberOfLines={1} accessibilityLiveRegion="polite">
            {p.activity ?? (p.topic ? p.title : t.agendaNone)}
          </Text>
        </View>
      )}

      <View style={styles.badge}>
        <View style={[styles.dot, p.status !== "live" && { backgroundColor: studio.seatMuted }]} />
        <Text
          style={styles.time}
          accessibilityLabel={p.status === "live" ? `${t.live} · ${p.elapsed}` : undefined}
        >
          {p.status === "live" ? p.elapsed : p.status === "replay" ? t.replay : t.ended}
        </Text>
      </View>

      {compact ? (
        <Pressable
          onPress={compact.onThread}
          accessibilityRole="button"
          accessibilityLabel={t.thread}
          accessibilityState={{ expanded: compact.thread }}
          style={[styles.iconButton, compact.thread && styles.iconOn]}
        >
          <Ionicons
            name="chatbubble-outline"
            size={19}
            color={compact.thread ? studio.ink : studio.seatText}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 56,
    paddingRight: space.lg,
    paddingLeft: 2,
  },
  barCompact: { gap: 6, paddingHorizontal: space.sm, paddingBottom: 6 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  iconOn: { backgroundColor: studio.seatText },
  titles: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "baseline", gap: space.md },
  titlesCompact: { flexDirection: "column", alignItems: "flex-start", gap: 0 },
  topic: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    flexShrink: 1,
    maxWidth: "100%",
  },
  title: {
    color: studio.seatText,
    fontFamily: font.displaySemi,
    fontSize: type.lg,
    flexShrink: 1,
  },
  room: { color: studio.seatMuted, fontFamily: font.body, fontSize: type.sm, flexShrink: 2 },
  badge: { flexDirection: "row", alignItems: "center", gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: studio.hangUp },
  time: {
    color: studio.seatText,
    fontFamily: font.body,
    fontSize: type.sm,
    fontVariant: ["tabular-nums"],
  },
  editor: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingLeft: space.md,
    paddingRight: 4,
    borderRadius: radius.md,
    backgroundColor: studio.control,
    borderWidth: 1,
    borderColor: studio.controlOn,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 42,
    outlineStyle: "solid",
    outlineWidth: 0,
    color: studio.seatText,
    fontFamily: font.body,
    fontSize: type.md,
  },
  save: {
    backgroundColor: studio.seatText,
    paddingHorizontal: space.md,
    height: 34,
    borderRadius: 9,
    justifyContent: "center",
  },
  saveText: { color: studio.ink, fontFamily: font.bodyBold, fontSize: type.sm },
});
