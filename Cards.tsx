import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import {
  ArrowUpRight,
  ArrowRight,
  Star,
  Trophy,
  Users,
  ChevronRight,
  CalendarDays,
  Clock3,
} from './icons';
import { type Game, type Tournament, msk, stageLabel } from './feed';
import { s, color, Txt, Tap, Badge, Tag, art, jersey, counter } from './ui';
export const tournamentStatus = {
  registration: 'Регистрация',
  soon: 'Скоро',
  live: 'Идёт турнир',
  finished: 'Завершён',
};
export function Pair({ game, demo }: { game: Game; demo: boolean }) {
  const small = useWindowDimensions().width < 375;
  return (
    <View style={[s.row, { gap: small ? 5 : 10 }]}>
      {[game.a, game.b].map((t, i) => (
        <React.Fragment key={i}>
          {i === 1 && (
            <Txt size={11} tone="#928da9" font="Title">
              VS
            </Txt>
          )}
          <View style={[s.flex, s.row, { gap: 6, flexDirection: i ? 'row-reverse' : 'row' }]}>
            <Badge demo={demo} team={t} size={small ? 27 : 33} />
            <Txt
              size={small ? 11 : 12}
              style={[s.flex, { textAlign: i ? 'right' : 'left' }]}
              numberOfLines={2}
            >
              {t.name}
            </Txt>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}
export function Hero({
  title,
  onPress,
  game,
  demo,
  action,
}: {
  title: string;
  onPress: () => void;
  game: Game;
  demo: boolean;
  action: string;
}) {
  const small = useWindowDimensions().width < 385;
  return (
    <Tap
      label={action}
      onPress={onPress}
      style={[s.panel, { backgroundColor: '#1e1930', borderColor: '#44325d', borderRadius: 24 }]}
    >
      <View style={{ overflow: 'hidden', height: small ? 205 : 218, backgroundColor: '#291464' }}>
        <Image
          source={art.PALACE}
          style={[StyleSheet.absoluteFill, { opacity: 0.43 }]}
          contentPosition="top"
        />
        <LinearGradient
          colors={['#211348', '#462295d9', '#8643ff66', '#cdb4ff4a']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.3 }}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={{
            position: 'absolute',
            top: -20,
            bottom: -20,
            right: '21%',
            width: 60,
            transform: [{ skewX: '-25deg' }],
            backgroundColor: '#e7daff25',
            borderColor: '#f6eeff40',
            borderLeftWidth: 1,
          }}
        />
        <Image
          source={counter}
          style={{
            width: small ? 178 : 205,
            height: small ? 434 : 499,
            position: 'absolute',
            top: 1,
            right: small ? -24 : -13,
          }}
          contentFit="contain"
          contentPosition="top"
        />
        <LinearGradient
          colors={['#150a3400', '#190f3500', '#160f2ba6']}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['#160c36a8', '#180b3d8f', '#2a0a4d00']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.84, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={{ padding: small ? 16 : 20, flex: 1, alignItems: 'flex-start' }}>
          <View
            style={[
              s.row,
              {
                gap: 6,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 8,
                backgroundColor: '#180c33ac',
              },
            ]}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: demo || game.status === 'live' ? color.hot : color.violet,
              }}
            />
            <Txt size={10} style={{ letterSpacing: 0.7 }}>
              {demo
                ? 'МОЙ МАТЧ'
                : game.status === 'live'
                  ? 'В ИГРЕ'
                  : game.status === 'finished'
                    ? 'РЕЗУЛЬТАТ'
                    : 'БЛИЖАЙШИЙ МАТЧ'}
            </Txt>
          </View>
          <View style={{ flex: 1, justifyContent: 'center', maxWidth: '77%' }}>
            <Txt
              size={small ? 20 : 24}
              style={{ letterSpacing: -0.85 }}
              font="Title"
              numberOfLines={2}
              adjustsFontSizeToFit
            >
              {title}
            </Txt>
            <Txt size={small ? 11 : 12} tone="#e7dffa" style={{ marginTop: 4 }}>
              {demo ? 'Полуфинал нижней сетки' : stageLabel(game)} · {game.bo}
            </Txt>
            <View style={[s.row, { marginTop: 8, gap: 5 }]}>
              <Clock3 size={13} color="#eae4ff" />
              <Txt size={12} tone="#eae4ff">
                {msk(game.startsAt)}
              </Txt>
            </View>
          </View>
          <View
            style={[
              s.row,
              { paddingHorizontal: 15, height: 43, borderRadius: 13, backgroundColor: '#f6f3ff' },
            ]}
          >
            <Txt size={small ? 12 : 13} tone="#281544">
              {action}
            </Txt>
            <ArrowRight size={17} color="#291646" strokeWidth={2.5} />
          </View>
        </View>
      </View>
      <View style={{ paddingVertical: 15, paddingHorizontal: 15 }}>
        <Pair game={game} demo={demo} />
      </View>
    </Tap>
  );
}
export function MatchRow({
  game,
  demo,
  onPress,
  star = false,
  last = false,
}: {
  game: Game;
  demo: boolean;
  onPress: () => void;
  star?: boolean;
  last?: boolean;
}) {
  const waiting = game.status === 'pending',
    live = game.status === 'live';
  return (
    <Tap
      onPress={onPress}
      label={game.a.name + ' против ' + game.b.name}
      style={[s.row, { paddingVertical: 14, marginHorizontal: 13, gap: 10 }, !last && s.rule]}
    >
      <View style={[s.center, { gap: 4, width: 58 }]}>
        {live ? (
          <Tag tint={color.hot} dot>
            LIVE
          </Tag>
        ) : waiting ? (
          <Txt size={game.startsAt ? 14 : 11} font={game.startsAt ? 'Title' : 'Bold'}>
            {game.startsAt ? msk(game.startsAt, 'time') : 'Без даты'}
          </Txt>
        ) : (
          <Txt size={11} tone={color.low}>
            Итог
          </Txt>
        )}
        <Txt size={10} tone={color.low}>
          {waiting && game.startsAt ? msk(game.startsAt, 'date') : game.bo}
        </Txt>
      </View>
      <View style={{ height: 41, width: 1, backgroundColor: '#32323e' }} />
      <View style={[s.flex, { gap: 6 }]}>
        {[game.a, game.b].map((t, i) => {
          const score = i === 0 ? game.scoreA : game.scoreB;
          const lost =
            game.status === 'finished' &&
            score !== null &&
            score < Number(i === 0 ? game.scoreB : game.scoreA);
          return (
            <View key={i} style={s.row}>
              <Badge team={t} size={22} demo={demo} />
              <Txt style={s.flex} tone={lost ? color.low : color.white} size={13} numberOfLines={1}>
                {t.name}
              </Txt>
              {!waiting && (
                <Txt size={14} tone={lost ? color.low : color.white} font="Title">
                  {score ?? '–'}
                </Txt>
              )}
            </View>
          );
        })}
      </View>
      {star ? (
        <Star size={15} color={color.gold} fill={color.gold} />
      ) : (
        <ChevronRight size={15} color="#78788d" />
      )}
    </Tap>
  );
}
export function TournamentCard({
  tour,
  onPress,
  variant = 0,
}: {
  tour: Tournament;
  onPress: () => void;
  variant?: number;
}) {
  const tint =
    tour.status === 'live' ? color.hot : tour.status === 'registration' ? color.green : color.violet;
  return (
    <Tap label={tour.title} onPress={onPress} style={[s.panel, { minHeight: 152 }]}>
      <Image
        source={variant % 3 === 0 ? jersey : variant % 3 === 1 ? art['MIRAGE FPS'] : art.ALMERO}
        style={StyleSheet.absoluteFill}
        contentPosition="center"
      />
      <LinearGradient
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.4 }}
        colors={['#140f22fa', '#1b1534be', '#1d102118']}
        style={StyleSheet.absoluteFill}
      />
      <View style={[s.pad, { gap: 7 }]}>
        <View style={s.between}>
          <Tag tint={tint} dot>
            {tournamentStatus[tour.status]}
          </Tag>
          <ArrowUpRight color="white" size={18} />
        </View>
        <Txt font="Title" size={19} style={{ maxWidth: '85%' }} numberOfLines={2}>
          {tour.title}
        </Txt>
        <View style={s.row}>
          <CalendarDays size={14} color="#d2c7ee" />
          <Txt tone="#d2c7ee" size={12}>
            {msk(tour.startsAt)}
          </Txt>
        </View>
        <View style={[s.row, { marginTop: 4, gap: 7 }]}>
          <Trophy size={15} color={color.gold} />
          <Txt size={12} tone={color.gold}>
            {tour.prize || '—'}
          </Txt>
          <View style={{ width: 1, height: 14, backgroundColor: '#f3f1ff33', marginHorizontal: 4 }} />
          <Users size={15} color="#f0edff" />
          <Txt size={12}>
            {tour.teams}
            {tour.capacity ? ' / ' + tour.capacity : ''}
          </Txt>
          <Txt size={12} tone="#ded8ee">
            {' '}
            · {tour.teamSize}
          </Txt>
        </View>
      </View>
    </Tap>
  );
}
