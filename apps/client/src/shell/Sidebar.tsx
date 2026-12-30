import Ionicons from "@expo/vector-icons/Ionicons";
import type { Language, ScenarioDefinition, ScenarioKind } from "@sim/contracts";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useHistory } from "../api/useHistory.ts";
import type { UiCopy } from "../i18n/ui.ts";
import { type IconName, KIND_ICON } from "../ui/emblems.ts";
import { Logo } from "../ui/Logo.tsx";
import { font, radius, space, type Theme, type, useTheme } from "../ui/theme.ts";

/** Rooms by what you go there to do. */
const GROUPS = [
  { id: "meet", kinds: ["meeting"] },
  { id: "practice", kinds: ["panel", "immersion"] },
  { id: "watch", kinds: ["debate", "benchmark"] },
] as const satisfies readonly { id: string; kinds: readonly ScenarioKind[] }[];
/** Secondary text on the rail, which is dark in every theme. */
const MUTED = "#8E8E97";
/** Recordings listed before "show all": the rail stays a menu, not an archive. */
const RECENT = 4;

interface Props {
  scenarios: readonly ScenarioDefinition[];
  activeId?: string;
  onSelect: (scenario: ScenarioDefinition) => void;
  language: Language;
  onLanguage: (l: Language) => void;
  t: UiCopy;
  /** Fill the screen (phones) instead of a fixed-width rail. */
  full?: boolean;
  /** A workspace page shown instead of a channel. */
  page?: "memory";
}

/**
 * The way around: rooms grouped by what they are for, recordings, and at the bottom the
 * team memory, settings and language.
 */
export function Sidebar({
  scenarios,
  activeId,
  onSelect,
  language,
  onLanguage,
  t,
  full = false,
  page,
}: Props) {
  const theme = useTheme();
  const s = styles(theme);
  const history = useHistory();
  const [allRecordings, setAllRecordings] = useState(false);
  const recordings = allRecordings ? history.items : history.items.slice(0, RECENT);
  const find = (id: string) => scenarios.find((x) => x.id === id);
  const when = (ms: number) =>
    new Date(ms).toLocaleString(language, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <View style={[s.rail, full && s.full]}>
      <View style={s.brand}>
        <Logo size={32} />
        <Text style={s.workspace} numberOfLines={1}>
          {t.workspace}
        </Text>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.groups}>
        {GROUPS.map(({ id, kinds }) => (
          <View key={id} style={s.group} accessibilityRole="list">
            <Text style={s.groupText}>{t.groups[id]}</Text>
            {scenarios
              .filter((sc) => kinds.some((k) => k === sc.kind))
              .map((sc) => (
                <Row
                  key={sc.id}
                  active={!page && sc.id === activeId}
                  onPress={() => onSelect(sc)}
                  s={s}
                  title={sc.title[language]}
                  meta={
                    kinds.length > 1
                      ? `${t.kinds[sc.kind]} · ${t.people(sc.cast.length)}`
                      : t.people(sc.cast.length)
                  }
                />
              ))}
          </View>
        ))}

        <View style={s.group} accessibilityRole="list">
          <Text style={s.groupText}>{t.history}</Text>
          {history.items.length === 0 ? <Text style={s.empty}>{t.noHistory}</Text> : null}
          {recordings.map((h) => {
            const sc = find(h.scenarioId);
            const cut = h.status === "interrupted";
            return (
              <Row
                key={h.id}
                s={s}
                onPress={() =>
                  router.push({
                    pathname: "/session/[id]",
                    params: { id: h.id, scenario: h.scenarioId, lang: h.language, replay: "1" },
                  })
                }
                title={sc?.title[language] ?? h.scenarioId}
                meta={`${when(h.createdAt)} · ${cut ? t.interrupted : t.historyTurns(h.turns)}`}
                trailing={
                  h.status !== "live" ? (
                    <Pressable
                      onPress={() => void history.remove(h.id)}
                      accessibilityRole="button"
                      accessibilityLabel={t.deleteCall}
                      hitSlop={6}
                      style={({ hovered }: { hovered?: boolean }) => [
                        s.trash,
                        hovered && s.trashHover,
                      ]}
                    >
                      <Ionicons name="trash-outline" size={14} color={s.meta.color} />
                    </Pressable>
                  ) : null
                }
              />
            );
          })}
          {history.items.length > RECENT ? (
            <Pressable
              onPress={() => setAllRecordings((v) => !v)}
              accessibilityRole="button"
              style={({ hovered }: { hovered?: boolean }) => [s.more, hovered && s.rowHover]}
            >
              <Ionicons
                name={allRecordings ? "chevron-up" : "chevron-down"}
                size={14}
                color={s.meta.color}
              />
              <Text style={s.moreText}>
                {allRecordings ? t.showLess : t.showAll(history.items.length)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <View style={s.bottom}>
        <NavRow
          icon="bookmark-outline"
          label={t.memory.title}
          active={page === "memory"}
          onPress={() => router.push("/memory")}
          s={s}
        />
        <View style={s.settings}>
          <View style={s.settingsLink}>
            <NavRow
              icon="options-outline"
              label={t.settings.open}
              onPress={() => router.push("/settings")}
              s={s}
            />
          </View>
          <View style={s.langs} accessibilityRole="radiogroup" accessibilityLabel={t.language}>
            {(["es", "en"] as Language[]).map((l) => (
              <Pressable
                key={l}
                onPress={() => onLanguage(l)}
                accessibilityRole="radio"
                accessibilityLabel={l === "es" ? "Español" : "English"}
                accessibilityState={{ selected: language === l }}
                style={s.lang}
              >
                <Text style={[s.langText, language === l && s.langTextOn]}>{l.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * The room's mark: a monochrome glyph on a graphite tile, like a server icon, so the
 * list reads as one family in every theme instead of a row of competing colours.
 */
export function KindTile({ kind, size }: { kind: ScenarioKind; size: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: "#232327",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.08)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={KIND_ICON[kind]} size={Math.round(size * 0.52)} color="#F4F4F5" />
    </View>
  );
}

type S = ReturnType<typeof styles>;

function Row({
  title,
  meta,
  trailing,
  active = false,
  onPress,
  s,
}: {
  title: string;
  meta: string;
  trailing?: ReactNode;
  active?: boolean;
  onPress: () => void;
  s: S;
}) {
  return (
    <View style={[s.rowWrap, s.rowLine, active && s.rowActive]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        style={({ hovered }: { hovered?: boolean }) => [
          s.row,
          !!trailing && s.rowRoom,
          hovered && !active && s.rowHover,
        ]}
      >
        <Text style={[s.title, active && s.titleActive]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[s.meta, active && s.metaActive]} numberOfLines={1}>
          {meta}
        </Text>
      </Pressable>
      {/* outside the row's button: a button may not contain another one */}
      {trailing ? <View style={s.trailing}>{trailing}</View> : null}
    </View>
  );
}

function NavRow({
  icon,
  label,
  active = false,
  onPress,
  s,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
  onPress: () => void;
  s: S;
}) {
  const theme = useTheme();
  return (
    <View style={s.rowWrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        style={({ hovered }: { hovered?: boolean }) => [
          s.nav,
          hovered && s.rowHover,
          active && s.rowActive,
        ]}
      >
        <Ionicons name={icon} size={18} color={active ? theme.rail : s.meta.color} />
        <Text style={[s.title, active && s.titleActive]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = (theme: Theme) =>
  StyleSheet.create({
    rail: {
      width: 272,
      backgroundColor: theme.rail,
      borderRightWidth: 1,
      borderRightColor: "rgba(255, 255, 255, 0.08)",
    },
    full: { width: "100%", flex: 1, borderRightWidth: 0 },
    brand: {
      flexDirection: "row",
      gap: space.md,
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: space.sm,
    },
    workspace: { color: "#FFFFFF", fontFamily: font.displaySemi, fontSize: 18, flex: 1 },
    scroll: { flex: 1 },
    groups: { paddingHorizontal: space.md, paddingBottom: space.lg },
    group: { gap: 2 },
    groupText: {
      color: MUTED,
      fontFamily: font.body,
      fontSize: type.sm,
      paddingHorizontal: 10,
      paddingTop: space.lg,
      paddingBottom: 6,
    },
    more: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10,
    },
    moreText: { color: MUTED, fontFamily: font.body, fontSize: type.sm },
    rowWrap: { justifyContent: "center" },
    rowLine: { flexDirection: "row", alignItems: "center", borderRadius: 10 },
    trailing: { position: "absolute", right: space.sm },
    rowRoom: { paddingRight: 36 },
    row: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 10 },
    nav: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.md,
      paddingHorizontal: 10,
      paddingVertical: 11,
      borderRadius: 10,
    },
    rowHover: { backgroundColor: "rgba(255, 255, 255, 0.06)" },
    rowActive: { backgroundColor: "#FAFAFA" },
    title: { color: "#FAFAFA", fontFamily: font.body, fontSize: type.md, lineHeight: 21 },
    titleActive: { color: theme.rail, fontFamily: font.bodyBold },
    meta: { color: MUTED, fontFamily: font.body, fontSize: type.sm, lineHeight: 19 },
    metaActive: { color: "#55555C" },
    empty: {
      color: MUTED,
      fontFamily: font.body,
      fontSize: type.sm,
      paddingHorizontal: 10,
    },
    trash: { padding: 5, borderRadius: radius.sm },
    trashHover: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
    bottom: { paddingHorizontal: space.md, paddingVertical: space.sm },
    settings: { flexDirection: "row", alignItems: "center", gap: space.sm },
    settingsLink: { flex: 1 },
    langs: { flexDirection: "row" },
    lang: { alignItems: "center", padding: 10, borderRadius: radius.sm },
    langText: { color: MUTED, fontFamily: font.body, fontSize: type.sm },
    langTextOn: { color: "#FFFFFF", fontFamily: font.bodyBold },
  });
