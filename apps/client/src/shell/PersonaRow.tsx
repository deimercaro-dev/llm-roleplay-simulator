import Ionicons from "@expo/vector-icons/Ionicons";
import type { Language, PersonaDefinition } from "@sim/contracts";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Avatar } from "../avatar/Avatar.tsx";
import { avatarTraits } from "../avatar/traits.ts";
import { EMBLEM_ICON } from "../ui/emblems.ts";
import { TECH_LOGOS } from "../ui/techLogos.ts";
import { font, space, type Theme, type, useTheme } from "../ui/theme.ts";

/**
 * Who a persona is, in a few quiet lines: portrait, name, role and the tools they bring,
 * each with its logo in the text colour. A pinned model is named too (benchmarks compare
 * models); the shared pools are a setting, not something to read about a character.
 */
export function PersonaRow({
  persona,
  language,
  width,
}: {
  persona: PersonaDefinition;
  language: Language;
  /** Fixed width in a grid; omit to fill the row (phones). */
  width?: number;
}) {
  const theme = useTheme();
  const s = styles(theme);
  return (
    <View style={[s.row, width ? { width } : s.fill]}>
      <Avatar
        traits={avatarTraits(persona)}
        mood="neutral"
        speaking={false}
        lookX={0}
        width={48}
        reduced
      />
      <View style={s.body}>
        <View style={s.head}>
          <Text style={s.name} numberOfLines={1}>
            {persona.name}
          </Text>
          {persona.emblem ? (
            <Ionicons name={EMBLEM_ICON[persona.emblem]} size={14} color={theme.muted} />
          ) : null}
        </View>
        <Text style={s.role}>{persona.role[language]}</Text>
        {persona.model.kind === "model" ? (
          <Text style={s.tool} numberOfLines={1}>
            {persona.model.id}
          </Text>
        ) : null}
        {persona.stack?.length ? (
          <View style={s.stack}>
            {persona.stack.map((label) => {
              const logo = TECH_LOGOS[label];
              return (
                <View key={label} style={s.item}>
                  {logo ? (
                    <Svg width={13} height={13} viewBox="0 0 24 24">
                      <Path d={logo.path} fill={theme.muted} />
                    </Svg>
                  ) : null}
                  <Text style={s.tool}>{label}</Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = (theme: Theme) =>
  StyleSheet.create({
    row: { flexDirection: "row", gap: space.md },
    fill: { width: "100%" },
    body: { flex: 1, minWidth: 0, gap: 2 },
    head: { flexDirection: "row", alignItems: "center", gap: 7 },
    name: { color: theme.text, fontFamily: font.bodyBold, fontSize: type.md, flexShrink: 1 },
    role: { color: theme.text, fontFamily: font.body, fontSize: type.sm, lineHeight: 20 },
    stack: { flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 2, marginTop: 4 },
    item: { flexDirection: "row", alignItems: "center", gap: 5 },
    tool: { color: theme.muted, fontFamily: font.body, fontSize: type.xs, lineHeight: 18 },
  });
