import React, { useState } from 'react';
import {
  Pressable,
  View,
  Text,
  StyleSheet,
  type TextProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { ArrowUpRight, ChevronRight, type LucideIcon } from './icons';
import { mark } from './brand';
import type { Team } from './feed';
import type { MapName } from './engine';

export const color = {
  bg: '#0b0b11',
  panel: '#17171f',
  border: '#282833',
  white: '#f7f7ff',
  low: '#aaa9be',
  violet: '#b69aff',
  hot: '#ff5877',
  green: '#56e5b3',
  gold: '#ffd285',
};
export const art: Record<MapName, number> = {
  PALACE: require('./etn-vt-7047.webp'),
  MIRAMASH: require('./etn-vt-7044.webp'),
  'DUST II': require('./etn-vt-7042.webp'),
  'MIRAGE FPS': require('./etn-vt-7046.webp'),
  ALMERO: require('./etn-vt-7043.webp'),
  MIRAGE: require('./etn-vt-7045.webp'),
};
export const jersey = require('./etn-jersey.webp');
export const counter = require('./etn-vt-ct1.webp');
export const attack = require('./etn-vt-t1.webp');
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  panel: {
    backgroundColor: color.panel,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: 20,
    overflow: 'hidden',
  },
  stack: { gap: 12 },
  pad: { padding: 16 },
  flex: { flex: 1, minWidth: 0 },
  rule: { borderBottomWidth: 1, borderBottomColor: color.border },
  circle: {
    height: 42,
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: '#1a1a24',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  sect: { marginTop: 10, minHeight: 34 },
});
export function Txt({
  size = 14,
  tone = color.white,
  font = 'Bold',
  style,
  ...rest
}: TextProps & { size?: number; tone?: string; font?: 'Body' | 'Bold' | 'Title' }) {
  return (
    <Text
      maxFontSizeMultiplier={1.35}
      style={[
        {
          color: tone,
          fontFamily: font,
          fontSize: size,
          lineHeight: Math.ceil(size * 1.38),
          includeFontPadding: false,
        },
        style,
      ]}
      {...rest}
    />
  );
}
export function Tap({
  onPress,
  children,
  style,
  label,
  disabled = false,
  selected,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        disabled && { opacity: 0.42 },
        pressed && { opacity: 0.72, transform: [{ scale: 0.985 }] },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function IconTap({
  icon: Icon,
  onPress,
  label,
  active,
}: {
  icon: LucideIcon;
  onPress: () => void;
  label: string;
  active?: boolean;
}) {
  return (
    <Tap label={label} onPress={onPress} style={s.circle}>
      <Icon
        size={20}
        color={active ? color.violet : color.white}
        strokeWidth={2}
        fill={active ? color.violet : 'none'}
      />
    </Tap>
  );
}
export function Wordmark() {
  return (
    <View style={[s.row, { gap: 7 }]}>
      <Svg width={70} height={23} viewBox="0 0 138 42">
        <Path d={mark} fill="white" />
      </Svg>
      <View
        style={{ width: 2, height: 17, transform: [{ skewX: '-13deg' }], backgroundColor: '#855aff' }}
      />
      <Txt font="Title" size={11} tone="#c9bbff" style={{ letterSpacing: 0.5 }}>
        RAPIRA
      </Txt>
    </View>
  );
}
export function Button({
  title,
  onPress,
  light = false,
  quiet = false,
  icon: Icon,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  light?: boolean;
  quiet?: boolean;
  icon?: LucideIcon;
  disabled?: boolean;
}) {
  const tint = light ? '#241248' : color.white;
  return (
    <Tap
      label={title}
      onPress={onPress}
      disabled={disabled}
      style={{ borderRadius: 15, overflow: 'hidden' }}
    >
      <LinearGradient
        colors={light ? ['#ffffff', '#ede7ff'] : quiet ? ['#252531', '#21212c'] : ['#9762ff', '#7043ed']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.3 }}
        style={[s.row, s.center, { minHeight: 48, paddingHorizontal: 14, paddingVertical: 10 }]}
      >
        <Txt size={14} tone={tint} style={{ flexShrink: 1, textAlign: 'center' }}>
          {title}
        </Txt>
        {Icon && <Icon color={tint} size={18} />}
      </LinearGradient>
    </Tap>
  );
}
export function Tag({
  children,
  tint = color.violet,
  dot = false,
}: {
  children: React.ReactNode;
  tint?: string;
  dot?: boolean;
}) {
  return (
    <View
      style={[
        s.row,
        {
          gap: 5,
          alignSelf: 'flex-start',
          paddingHorizontal: 9,
          paddingVertical: 4,
          backgroundColor: tint + '1c',
          borderRadius: 8,
        },
      ]}
    >
      {dot && <View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: tint }} />}
      <Txt size={10} tone={tint} style={{ letterSpacing: 0.45 }}>
        {children}
      </Txt>
    </View>
  );
}
export function Section({
  title,
  right,
  onPress,
}: {
  title: string;
  right?: string;
  onPress?: () => void;
}) {
  return (
    <View style={[s.between, s.sect]}>
      <Txt font="Title" size={17} style={[s.flex, { letterSpacing: -0.4 }]}>
        {title}
      </Txt>
      {onPress ? (
        <Tap onPress={onPress} style={[s.row, { minHeight: 36, gap: 3 }]}>
          <Txt size={12} tone={color.violet}>
            {right}
          </Txt>
          <ChevronRight size={14} color={color.violet} />
        </Tap>
      ) : right ? (
        <Txt size={12} tone={color.low}>
          {right}
        </Txt>
      ) : null}
    </View>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <View style={[s.panel, { padding: 22 }]}>
      <Txt tone={color.low} font="Body" style={{ textAlign: 'center' }}>
        {children}
      </Txt>
    </View>
  );
}
export function Menu({
  title,
  icon: Icon,
  onPress,
  external = false,
  sub,
}: {
  title: string;
  icon: LucideIcon;
  onPress: () => void;
  external?: boolean;
  sub?: string;
}) {
  const Arrow = external ? ArrowUpRight : ChevronRight;
  return (
    <Tap onPress={onPress} style={[s.row, { paddingHorizontal: 16, paddingVertical: 15, gap: 13 }]}>
      <Icon size={20} color={color.violet} />
      <View style={s.flex}>
        <Txt>{title}</Txt>
        {sub && (
          <Txt tone={color.low} size={12} font="Body">
            {sub}
          </Txt>
        )}
      </View>
      <Arrow size={18} color={color.low} />
    </Tap>
  );
}
const logos: Record<string, [string, string]> = {
  'Sneakers Esports': [
    '#f7f5ff',
    'M36 3L6 15L13 22L24 25L9 31L10 25L3 36L35 25L29 18L17 15L30 10L32 14Z',
  ],
  Espada: ['#71e6ff', 'M20 1L38 8L34 16L20 36L4 13L13 15L20 26L26 18L17 18L14 12L29 12L30 10L19 8L4 11Z'],
  'Bzz Team': [
    '#ffbf35',
    'M2 5L18 11L16 18L7 15ZM38 5L21 11L23 18L33 15ZM12 19H29L27 24H14ZM15 26H26L20 35Z',
  ],
  '4XWAY': [
    '#ad9afa',
    'M3 26L16 6H23L13 20H18L21 15H27L25 20H30L27 26H22L19 33H12L15 26ZM28 6H39L34 13H24Z',
  ],
  TRX: ['#ff604d', 'M2 6H39L32 14H24L19 35L13 27L16 14H8ZM27 17H33L24 30Z'],
  'drgy Esports': ['#fa638f', 'M3 5L22 7L36 16L31 28L19 36L23 22L14 16L18 25L8 19Z'],
  'One Foxes': [
    '#ff8b38',
    'M2 3L15 11L20 9L25 11L38 3L32 25L20 35L8 25ZM7 14L18 21L13 21ZM33 14L22 21L27 21Z',
  ],
};
export function Badge({ team, size = 32, demo = false }: { team: Team; size?: number; demo?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (team.logo && !failed)
    return (
      <Image
        source={{ uri: team.logo }}
        style={{ width: size, height: size }}
        contentFit="contain"
        onError={() => setFailed(true)}
      />
    );
  if (demo && team.name === 'Amnyam Team')
    return (
      <Image
        source={require('./amnyam.png')}
        style={{ width: size, height: size }}
        contentFit="contain"
      />
    );
  const logo = demo ? logos[team.name] : undefined;
  if (logo)
    return (
      <Svg viewBox="0 0 40 40" width={size} height={size}>
        <Path d={logo[1]} fill={logo[0]} />
      </Svg>
    );
  return (
    <View
      style={[
        s.center,
        { width: size, height: size, backgroundColor: '#342b4c', borderRadius: size * 0.33 },
      ]}
    >
      <Txt tone={color.violet} size={size * 0.39}>
        {team.name.slice(0, 2).toUpperCase()}
      </Txt>
    </View>
  );
}
