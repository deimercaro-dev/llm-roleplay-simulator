import { type Language, LanguageSchema, type Speaker, USER } from "@sim/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  type FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScenarios } from "../../api/useScenarios.ts";
import { avatarTraits } from "../../avatar/traits.ts";
import { CallHeader } from "../../call/CallHeader.tsx";
import { Captions, captionTail } from "../../call/Captions.tsx";
import { type Control, ControlBar } from "../../call/ControlBar.tsx";
import { GalleryView } from "../../call/GalleryView.tsx";
import { ReactionBurst, ReactionPicker } from "../../call/Reactions.tsx";
import { ShortcutHelp } from "../../call/ShortcutHelp.tsx";
import { SpeakerView, stripSpace } from "../../call/SpeakerView.tsx";
import { Stage } from "../../call/Stage.tsx";
import { buildSeats } from "../../call/seats.ts";
import { Thread, type Who } from "../../call/Thread.tsx";
import type { ThreadItem } from "../../call/thread-items.ts";
import { useShortcuts } from "../../call/useShortcuts.ts";
import { useCallView } from "../../call/views.ts";
import { UI } from "../../i18n/ui.ts";
import { MetricsTable } from "../../room/MetricsTable.tsx";
import { useSession } from "../../room/useSession.ts";
import { CallRail } from "../../shell/CallRail.tsx";
import { font, radius, space, studio, type Theme, type, useTheme } from "../../ui/theme.ts";
import { useBreakpoint } from "../../ui/useBreakpoint.ts";
import { useOpenMic } from "../../voice/useOpenMic.ts";
import { stopSpeaking, useVoiceOut } from "../../voice/useVoiceOut.ts";

const VIEW_ICON = {
  speaker: "person-outline",
  gallery: "grid-outline",
  table: "ellipse-outline",
} as const;

/** A running call: the room (speaker, gallery or table view) with its controls, and the thread. */
export default function CallRoom() {
  const params = useLocalSearchParams<{
    id: string;
    scenario: string;
    lang: string;
    /** Opened from the recordings list: don't read the whole call aloud. */
    replay?: string;
  }>();
  const replay = params.replay === "1";
  const language: Language = LanguageSchema.catch("es").parse(params.lang);
  // The call speaks the language it was created in.
  const t = UI[language];
  const theme = useTheme();
  const s = styles(theme);
  const insets = useSafeAreaInsets();
  const bp = useBreakpoint();
  const compact = bp === "compact";
  const { scenarios } = useScenarios();
  const scenario = scenarios?.find((x) => x.id === params.scenario);
  const session = useSession(params.id);
  const { room, connection, actionError } = session;
  const [draft, setDraft] = useState("");
  const [voiceOn, setVoiceOn] = useState(!replay);
  const [boardOn, setBoardOn] = useState(true);
  const [view, cycleView] = useCallView();
  const [editingTopic, setEditingTopic] = useState(false);
  const [picker, setPicker] = useState(false);
  const [help, setHelp] = useState(false);
  // Phones: the conversation is a panel the user opens; recordings are read, so it starts open.
  const [threadOpen, setThreadOpen] = useState(replay);
  const list = useRef<FlatList<ThreadItem>>(null);
  const live = room.status === "running" || room.status === "awaiting_user";
  const elapsed = useElapsed(room.status !== "ended");

  const voice = useVoiceOut(voiceOn, room.turns, scenario, language, session.ack);

  const userRole = scenario?.userRole ?? "observer";
  const canSpeak = userRole !== "observer" && live;
  const myTurn = room.status === "awaiting_user";
  const personaSpeaking = room.speaking !== null && room.speaking !== USER;

  function say(text: string) {
    if (!canSpeak) return;
    stopSpeaking();
    void session.say(text);
  }
  const mic = useOpenMic({
    language,
    speaking: voice?.text ?? "",
    onBargeIn: () => {
      if (!canSpeak) return;
      if (userRole === "audience") {
        if (!room.handRaised && !myTurn) void session.raiseHand();
        return;
      }
      stopSpeaking();
      if (personaSpeaking) void session.interrupt();
    },
    onFinal: say,
  });

  // The minutes are written in the conversation: bring it up when the call ends.
  useEffect(() => {
    if (room.status === "reporting" || room.status === "ended") setThreadOpen(true);
  }, [room.status]);

  // With voice on, the server waits for each turn to be heard before the next one.
  const { setPacing } = session;
  useEffect(() => {
    if (live && !replay) setPacing(voiceOn);
  }, [live, replay, voiceOn, setPacing]);

  const you: Who = { name: t.you, caption: t.seatRole[userRole] };
  const who = (id: Speaker): Who => {
    if (id === USER) return you;
    const p = scenario?.cast.find((x) => x.id === id);
    return p
      ? { name: p.name, caption: p.role[language], avatar: avatarTraits(p) }
      : { name: id, caption: "" };
  };

  function send() {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    say(text);
  }

  function finish() {
    stopSpeaking();
    mic.off();
    void session.end();
  }

  const micReady = canSpeak && mic.available;
  useShortcuts({
    m: micReady ? { down: () => void mic.toggle() } : undefined,
    " ": micReady ? { down: () => void mic.hold(), up: mic.release } : undefined,
    t: live ? { down: () => setEditingTopic(true) } : undefined,
    v: { down: cycleView },
    r: live ? { down: () => setPicker((v) => !v) } : undefined,
    "?": { down: () => setHelp((v) => !v) },
    Escape: {
      down: () => {
        setPicker(false);
        setHelp(false);
        setEditingTopic(false);
        session.clearError();
      },
    },
  });

  // ---- what the table says ----
  const aiTurns = room.turns.filter((x) => x.speaker !== USER).length;
  const subtitle = scenario ? t.turnOf(aiTurns, scenario.rules.maxTurns) : undefined;
  // While a turn is still being read aloud, its persona keeps the floor on screen.
  const floor = room.speaking ?? voice?.speaker ?? null;
  const current = floor ? room.turns.findLast((x) => x.speaker === floor) : undefined;
  let tableTitle: string;
  if (room.status === "ended") tableTitle = t.tableEnded;
  else if (room.status === "reporting") tableTitle = t.tableReporting;
  else if (myTurn) tableTitle = t.tableYourTurn;
  else if (room.thinking) tableTitle = `${who(room.thinking).name} ${t.thinking}`;
  else if (current?.intent) {
    const target = current.addressing;
    const tail =
      !target || current.intent === "yield_to_user"
        ? ""
        : target === USER
          ? ` ${t.toYou}`
          : ` ${`${t.to} ${who(target).name}`.trim()}`;
    // Without anybody to press, a follow-up is just a question.
    const intent = current.intent === "follow_up" && !target ? "ask" : current.intent;
    tableTitle = `${who(current.speaker).name} ${t.intents[intent]}${tail}`;
  } else tableTitle = t.tableWaiting;

  // ---- controls ----
  const controls: Control[] = [];
  if (micReady) {
    const open = mic.mode === "open";
    controls.push({
      key: "mic",
      icon: open ? "mic" : "mic-off-outline",
      label: open ? t.controls.micOn : t.controls.mic,
      on: open,
      onPress: () => void mic.toggle(),
    });
  }
  if (userRole === "participant" && live) {
    controls.push({
      key: "interrupt",
      icon: "hand-right-outline",
      label: t.controls.interrupt,
      disabled: !personaSpeaking,
      onPress: () => {
        stopSpeaking();
        void session.interrupt();
      },
    });
  }
  if (userRole === "participant" && live) {
    controls.push({
      key: "intro",
      icon: "people-outline",
      label: t.controls.intro,
      onPress: () => {
        stopSpeaking();
        void session.introductions();
      },
    });
  }
  if (userRole === "audience") {
    controls.push({
      key: "hand",
      icon: "hand-left-outline",
      label: room.handRaised ? t.controls.handOn : t.controls.hand,
      on: room.handRaised,
      disabled: room.handRaised || myTurn || !live,
      onPress: () => {
        stopSpeaking();
        void session.raiseHand();
      },
    });
  }
  if (live) {
    controls.push({
      key: "react",
      icon: "happy-outline",
      label: t.controls.react,
      on: picker,
      onPress: () => setPicker((v) => !v),
    });
  }
  controls.push({
    key: "voice",
    icon: voiceOn ? "volume-high-outline" : "volume-mute-outline",
    label: voiceOn ? t.controls.voice : t.controls.voiceOff,
    onPress: () => setVoiceOn((v) => !v),
  });
  controls.push({
    key: "view",
    icon: VIEW_ICON[view],
    label: t.views[view],
    onPress: cycleView,
  });
  if (scenario?.kind === "benchmark") {
    controls.push({
      key: "board",
      icon: "stats-chart-outline",
      label: t.controls.board,
      on: boardOn,
      onPress: () => setBoardOn((v) => !v),
    });
  }

  const placeholder =
    userRole === "observer"
      ? t.placeholderObserver
      : myTurn
        ? t.placeholderTurn
        : userRole === "audience"
          ? t.placeholderHand
          : t.placeholderWait;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const header = (
    <CallHeader
      t={t}
      title={scenario?.title[language] ?? "…"}
      // The table says it in the middle of the room already.
      activity={view === "table" || room.status === "ended" ? undefined : tableTitle}
      topic={room.topic}
      onTopic={live ? (topic) => void session.setTopic(topic) : undefined}
      editing={editingTopic}
      onEditing={setEditingTopic}
      status={live ? "live" : replay ? "replay" : "ended"}
      elapsed={elapsed}
      compact={
        compact
          ? {
              onBack: goBack,
              thread: threadOpen,
              onThread: () => setThreadOpen((v) => !v),
              topInset: insets.top + 4,
            }
          : undefined
      }
    />
  );

  const seats = scenario ? buildSeats(scenario, language, { ...room, speaking: floor }, you) : [];
  /** The words being heard (or streamed, with voice off) right now. */
  const saying = voice ?? (current?.state === "streaming" && current.text ? current : undefined);
  const overlays = (
    <>
      {saying && view !== "table" && !(compact && threadOpen) ? (
        <Captions
          name={view === "gallery" ? who(saying.speaker).name : undefined}
          text={saying.text}
          bottom={view === "speaker" ? stripSpace(compact) + 16 : 12}
          compact={compact}
        />
      ) : null}
      <ReactionBurst reactions={room.reactions} />
      {connection !== "live" && room.status !== "ended" ? (
        <View style={s.banner}>
          <Text style={s.bannerText}>{connection === "error" ? t.disconnected : t.connecting}</Text>
        </View>
      ) : null}
      {help ? <ShortcutHelp t={t} onClose={() => setHelp(false)} /> : null}
    </>
  );
  const focus = floor ?? room.thinking ?? (myTurn ? USER : room.turns.at(-1)?.speaker);

  const stage = (
    <View style={[s.stageWrap, compact && s.stageWrapCompact]}>
      {view === "speaker" ? (
        <SpeakerView seats={seats} focus={focus} compact={compact} />
      ) : view === "gallery" ? (
        <GalleryView seats={seats} reserve={compact ? 0 : 72} />
      ) : (
        <Stage
          compact={compact}
          title={tableTitle}
          subtitle={subtitle}
          caption={saying ? captionTail(saying.text) : undefined}
          seats={seats}
        />
      )}
      {/* Shared by every view, so switching views never replays reactions or captions. */}
      <View style={[s.overlays, compact && s.overlaysCompact]} pointerEvents="box-none">
        {overlays}
      </View>
    </View>
  );

  const thread = (
    <Thread
      ref={list}
      title={t.thread}
      turns={room.turns}
      agenda={room.agenda}
      report={room.report}
      who={who}
      t={t}
      composer={
        canSpeak
          ? { value: draft, onChange: setDraft, onSend: send, enabled: true, placeholder }
          : undefined
      }
    />
  );

  const board =
    scenario?.kind === "benchmark" && boardOn ? (
      <View style={s.board}>
        <MetricsTable scenario={scenario} turns={room.turns} t={t} />
      </View>
    ) : null;

  const controlBar = (
    <ControlBar
      compact={bp !== "wide"}
      controls={controls}
      tray={
        picker && live ? (
          <ReactionPicker
            label={t.controls.react}
            onPick={(r) => {
              setPicker(false);
              void session.react(r);
            }}
          />
        ) : undefined
      }
      end={live ? { label: t.controls.end, onPress: finish } : undefined}
    />
  );

  const problem = actionError ?? (mic.error ? t.micError : null);
  const notice =
    problem || mic.partial ? (
      <Text style={[s.notice, problem ? { color: studio.hangUp } : null]}>
        {problem ?? `${t.listening} ${mic.partial}`}
      </Text>
    ) : null;

  if (compact) {
    return (
      <KeyboardAvoidingView
        style={s.callPage}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {header}
        <View style={threadOpen ? s.stageShort : s.stageTall}>{stage}</View>
        {notice}
        {controlBar}
        {board}
        {threadOpen ? (
          <View style={[s.threadCompact, { paddingBottom: insets.bottom }]}>{thread}</View>
        ) : (
          <View style={{ height: insets.bottom }} />
        )}
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[s.callPage, s.row]}>
      <CallRail onBack={goBack} t={t} />
      <View style={s.callColumn}>
        {header}
        {stage}
        {notice}
        {controlBar}
      </View>
      <View style={[s.threadSide, bp === "medium" && { width: 320 }]}>
        {board}
        {thread}
      </View>
    </View>
  );
}

/** mm:ss since the call opened; freezes when it ends. */
function useElapsed(running: boolean): string {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  const sec = Math.max(0, Math.floor((now - start) / 1000));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

const styles = (theme: Theme) =>
  StyleSheet.create({
    callPage: { flex: 1, backgroundColor: studio.ink },
    row: { flexDirection: "row" },
    callColumn: { flex: 1, backgroundColor: studio.ink },
    stageWrap: { flex: 1, paddingRight: space.lg },
    stageWrapCompact: { paddingHorizontal: space.md },
    overlays: { position: "absolute", top: 0, bottom: 0, left: 0, right: space.lg },
    overlaysCompact: { left: space.md, right: space.md },
    board: { padding: space.md, paddingBottom: 0 },
    stageTall: { flex: 1 },
    stageShort: { height: "34%", minHeight: 210 },
    banner: {
      position: "absolute",
      top: space.md,
      left: space.md,
      backgroundColor: studio.plate,
      paddingHorizontal: space.md,
      paddingVertical: 4,
      borderRadius: radius.pill,
    },
    bannerText: { color: studio.seatText, fontFamily: font.body, fontSize: type.xs },
    notice: {
      color: studio.onAir,
      fontFamily: font.body,
      fontSize: type.sm,
      textAlign: "center",
      paddingTop: space.sm,
      backgroundColor: studio.ink,
    },
    threadSide: {
      width: 380,
      borderLeftWidth: 1,
      borderLeftColor: theme.border,
      backgroundColor: theme.bg,
    },
    threadCompact: {
      flex: 1,
      backgroundColor: theme.bg,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      overflow: "hidden",
    },
  });
