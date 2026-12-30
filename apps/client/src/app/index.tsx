import Ionicons from "@expo/vector-icons/Ionicons";
import { type ScenarioDefinition, TOPIC_MAX } from "@sim/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api/client.ts";
import { useScenarios } from "../api/useScenarios.ts";
import { buildSeats } from "../call/seats.ts";
import { initialRoom } from "../room/reducer.ts";
import { CastMosaic } from "../shell/CastMosaic.tsx";
import { MemoryLink } from "../shell/MemoryPanel.tsx";
import { PersonaRow } from "../shell/PersonaRow.tsx";
import { Sidebar } from "../shell/Sidebar.tsx";
import { useLanguage } from "../ui/LanguageContext.tsx";
import { font, radius, space, type Theme, type, useTheme } from "../ui/theme.ts";
import { useBreakpoint } from "../ui/useBreakpoint.ts";

/** Room beside the rail for the words and the group picture side by side. */
const TWO_COLUMNS = 1200;

/** Home: rooms on the left; the chosen one, its people and the way in on the right. */
export default function Lobby() {
  const theme = useTheme();
  const s = styles(theme);
  const insets = useSafeAreaInsets();
  const bp = useBreakpoint();
  const split = useWindowDimensions().width >= TWO_COLUMNS;
  const params = useLocalSearchParams<{ channel?: string }>();
  const { language, setLanguage, t } = useLanguage();
  const { scenarios, error } = useScenarios();
  const [selectedId, setSelectedId] = useState<string | null>(params.channel ?? null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [typing, setTyping] = useState(false);

  const compact = bp === "compact";
  const selected =
    scenarios?.find((x) => x.id === selectedId) ?? (compact ? undefined : scenarios?.[0]);

  async function join(scenario: ScenarioDefinition) {
    setJoining(true);
    setJoinError(null);
    try {
      const { sessionId } = await api.session.create.mutate({
        scenarioId: scenario.id,
        language,
        topic: topic.trim() || undefined,
        voice: true, // calls open with audio on; the room tells the server if it is muted
      });
      router.push({
        pathname: "/session/[id]",
        params: { id: sessionId, scenario: scenario.id, lang: language },
      });
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : String(err));
    } finally {
      setJoining(false);
    }
  }

  if (!scenarios) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        {error ? (
          <>
            <Ionicons name="cloud-offline-outline" size={32} color={theme.muted} />
            <Text style={s.message}>{t.serverDown}</Text>
          </>
        ) : (
          <>
            <ActivityIndicator color={theme.accent} />
            <Text style={s.message}>{t.loading}</Text>
          </>
        )}
      </View>
    );
  }

  const sidebar = (
    <Sidebar
      scenarios={scenarios}
      activeId={selected?.id}
      onSelect={(x) => {
        setSelectedId(x.id);
        setJoinError(null);
      }}
      language={language}
      onLanguage={setLanguage}
      t={t}
      full={compact}
    />
  );

  const needsTopic = !!selected?.topicRequired && !topic.trim();
  const canJoin = !joining && !needsTopic;

  if (compact && !selected) {
    return <View style={[s.page, { paddingTop: insets.top }]}>{sidebar}</View>;
  }

  if (!selected) return <View style={[s.page, s.row]}>{sidebar}</View>;

  const seats = buildSeats(selected, language, initialRoom, {
    name: t.you,
    caption: t.seatRole[selected.userRole],
  });
  const picture = <CastMosaic seats={seats} />;
  const heading = (
    <View>
      <Text style={s.kind}>
        {t.kinds[selected.kind]} · {t.seatRole[selected.userRole]}
      </Text>
      <Text style={[s.title, !split && s.titleSmall]} accessibilityRole="header">
        {selected.title[language]}
      </Text>
    </View>
  );
  const premise = <Text style={s.premise}>{selected.premise[language]}</Text>;
  const entry = (
    <View style={s.entry}>
      <Text style={s.agendaLabel} nativeID="agenda-label">
        {selected.topicRequired ? t.agendaLobby : t.agenda}
      </Text>
      <View style={[s.agendaBox, typing && { borderColor: theme.text }]}>
        <TextInput
          value={topic}
          onChangeText={setTopic}
          maxLength={TOPIC_MAX}
          placeholder={selected.topicRequired ? t.agendaPlaceholder : t.agendaOptional}
          placeholderTextColor={theme.muted}
          style={s.agendaInput}
          accessibilityLabelledBy="agenda-label"
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onSubmitEditing={() => canJoin && join(selected)}
        />
        <Pressable
          onPress={() => join(selected)}
          disabled={!canJoin}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canJoin }}
          style={({ pressed }) => [
            s.join,
            (pressed || joining) && { opacity: 0.85 },
            needsTopic && s.joinOff,
          ]}
        >
          <Ionicons name="videocam" size={20} color={needsTopic ? theme.muted : theme.accentText} />
          <Text style={[s.joinText, needsTopic && { color: theme.muted }]}>
            {joining ? t.joining : t.join}
          </Text>
        </Pressable>
      </View>
      <Text style={joinError ? s.error : s.agendaHint}>
        {joinError ?? (needsTopic ? t.agendaRequired : " ")}
      </Text>
    </View>
  );
  const cast = (
    <View style={s.castBlock}>
      <Text style={s.section}>{t.whoIsHere}</Text>
      <View style={s.cast}>
        {selected.cast.map((p) => (
          <PersonaRow
            key={p.id}
            persona={p}
            language={language}
            width={compact ? undefined : 248}
          />
        ))}
      </View>
      {selected.kind === "meeting" ? (
        <MemoryLink key={selected.id} scenarioId={selected.id} t={t} />
      ) : null}
    </View>
  );

  if (compact) {
    return (
      <KeyboardAvoidingView
        style={[s.page, { paddingTop: insets.top }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView style={s.main} contentContainerStyle={s.phone}>
          <Pressable onPress={() => setSelectedId(null)} accessibilityRole="button" style={s.back}>
            <Ionicons name="chevron-back" size={20} color={theme.muted} />
            <Text style={s.backText}>{t.back}</Text>
          </Pressable>
          {heading}
          {picture}
          {premise}
          {cast}
        </ScrollView>
        {/* pinned, so the way in is always under the thumb */}
        <View style={[s.dock, { paddingBottom: insets.bottom + space.md }]}>{entry}</View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[s.page, s.row]}>
      {sidebar}
      <ScrollView style={s.main} contentContainerStyle={s.mainContent}>
        <View style={split ? s.hero : s.heroStacked}>
          <View style={split ? s.words : null}>
            {heading}
            {premise}
            {entry}
          </View>
          <View style={split ? s.picture : null}>{picture}</View>
        </View>
        {cast}
      </ScrollView>
    </View>
  );
}

const styles = (theme: Theme) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.bg },
    row: { flexDirection: "row" },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: space.md,
      padding: space.xl,
      backgroundColor: theme.bg,
    },
    message: {
      color: theme.muted,
      fontFamily: font.body,
      fontSize: type.md,
      textAlign: "center",
      maxWidth: 420,
    },
    main: { flex: 1 },
    mainContent: {
      paddingHorizontal: space.xxl,
      paddingVertical: 52,
      gap: space.xxl,
      maxWidth: 1240,
      width: "100%",
      alignSelf: "center",
    },
    hero: { flexDirection: "row", alignItems: "center", gap: 48 },
    heroStacked: { flexDirection: "column-reverse", gap: space.xl },
    words: { flex: 5, minWidth: 0 },
    picture: { flex: 6, minWidth: 0 },
    phone: { paddingHorizontal: 20, paddingBottom: space.xl, gap: space.lg },
    back: { flexDirection: "row", alignItems: "center", gap: 4, height: 44, marginLeft: -4 },
    backText: { color: theme.muted, fontFamily: font.body, fontSize: type.md },
    kind: { color: theme.muted, fontFamily: font.body, fontSize: type.md },
    title: {
      color: theme.text,
      fontFamily: font.display,
      fontSize: type.hero,
      lineHeight: 50,
      letterSpacing: -1.1,
      marginTop: space.sm,
    },
    titleSmall: { fontSize: 36, lineHeight: 39, letterSpacing: -0.8, marginTop: 2 },
    premise: {
      color: theme.muted,
      fontFamily: font.body,
      fontSize: 17,
      lineHeight: 26,
      maxWidth: 620,
      marginTop: space.md,
    },
    entry: { maxWidth: 620, width: "100%" },
    agendaLabel: {
      color: theme.text,
      fontFamily: font.bodyBold,
      fontSize: type.md,
      marginTop: space.lg,
      marginBottom: space.sm,
    },
    agendaBox: {
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 16,
      backgroundColor: theme.surface,
      padding: space.md,
      gap: space.sm,
    },
    agendaInput: {
      height: 44,
      paddingHorizontal: 6,
      color: theme.text,
      fontFamily: font.body,
      fontSize: 18,
      // the box around it shows the focus
      outlineStyle: "solid",
      outlineWidth: 0,
    },
    join: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      height: 50,
      borderRadius: radius.md,
      backgroundColor: theme.accent,
    },
    joinOff: { backgroundColor: theme.surfaceAlt },
    joinText: { color: theme.accentText, fontFamily: font.bodyBold, fontSize: 17 },
    agendaHint: {
      color: theme.muted,
      fontFamily: font.body,
      fontSize: type.sm,
      marginTop: space.sm,
    },
    error: {
      color: theme.danger,
      fontFamily: font.body,
      fontSize: type.sm,
      marginTop: space.sm,
    },
    dock: {
      paddingHorizontal: 20,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      backgroundColor: theme.bg,
    },
    castBlock: { gap: space.lg, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 28 },
    section: { color: theme.text, fontFamily: font.displaySemi, fontSize: 22 },
    cast: { flexDirection: "row", flexWrap: "wrap", columnGap: space.xl, rowGap: 28 },
  });
