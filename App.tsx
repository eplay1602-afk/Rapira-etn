import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Platform,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import {
  ArrowUpRight,
  ArrowLeft,
  ChartNoAxesColumn,
  ChevronRight,
  Home,
  MessagesSquare,
  RefreshCw,
  Search,
  Star,
  Swords,
  Trophy,
  UserRound,
  FlaskConical,
} from './icons';
import { s, color, Txt, Wordmark, IconTap, Tap, Badge, Tag, Section, Empty, Button, Menu } from './ui';
import { Hero, TournamentCard, MatchRow, Pair, tournamentStatus } from './Cards';
import { useData, type Mode, initialMode, standalone, pagesPreview } from './useData';
import { msk, type Game, stageLabel } from './feed';
import { Captain, stepName } from './Captain';
import { Account } from './Account';
import { SiteSheet, type SiteProfile } from './SiteSheet';

const tabs = [
  ['Главная', Home],
  ['Турниры', Trophy],
  ['Матчи', Swords],
  ['Рейтинг', ChartNoAxesColumn],
  ['Профиль', UserRound],
] as const;
type Page = { type: 'game' | 'tour' | 'clan'; id: number } | { type: 'about' | 'saved'; id?: undefined };
const labels = { game: 'Матч', tour: 'Турнир', clan: 'Клан', saved: 'Избранное', about: 'О демоверсии' };
const filters = ['Все', 'В игре', 'Скоро', 'Итоги'];
const statusMap = ['all', 'live', 'pending', 'finished'];
function Screen({ children }: { children: React.ReactNode }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.timing(value, {
      toValue: 1,
      duration: 190,
      useNativeDriver: Platform.OS !== 'web',
    });
    a.start();
    return () => a.stop();
  }, [value]);
  return (
    <Animated.View
      style={[
        s.stack,
        {
          opacity: value,
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
function Main({ mode, switchMode }: { mode: Mode; switchMode: (next: Mode) => void }) {
  const [loaded, fontError] = useFonts({
    Body: Manrope_500Medium,
    Bold: Manrope_800ExtraBold,
    Title: Unbounded_700Bold,
  });
  const { ready, saved, state, dispatch, data, isDemo, stars, toggleStar, refresh, busy, error } =
    useData(mode);
  const { tournaments, matches, rankings } = data;
  const [tab, setTab] = useState(0);
  const [trail, setTrail] = useState<Page[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [site, setSite] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(0);
  const page = trail[trail.length - 1] as Page | undefined;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const small = useWindowDimensions().width < 368;
  const pageKey = tab + '-' + (page?.type || 'base') + '-' + page?.id;
  const key =
    pageKey +
    (page?.type === 'game' && page.id === 1 && isDemo ? state.phase + '-' + state.history.length : '');
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [key]);
  function go(p: Page) {
    setTrail((a) => [...a, p]);
  }
  function back() {
    setTrail((a) => a.slice(0, -1));
  }
  function change(n: number) {
    setTrail([]);
    setTab(n);
    setFilter(0);
    setQuery('');
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function visit(path: string) {
    setSite(path);
  }
  function openGame(id: number) {
    go({ type: 'game', id });
  }
  function openTour(id: number) {
    go({ type: 'tour', id });
  }
  function bookmarks() {
    go({ type: 'saved' });
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (site) return false;
      if (page) {
        back();
        return true;
      }
      if (tab) {
        change(0);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [site, page, tab]);
  if ((!loaded && !fontError) || !ready)
    return (
      <View style={[s.flex, s.center]}>
        <ActivityIndicator size="large" color={color.violet} />
      </View>
    );
  const training = page?.type === 'game' && isDemo && page.id === 1;
  const featured = matches[0];
  const title = (m: Game) => tournaments.find((t) => t.id === m.tournamentId)?.title || 'ETN';
  const favs = matches.filter((m) => stars.includes(m.id));
  const gameList = (arr: Game[], message = 'В этой категории пока нет матчей.') =>
    arr.length ? (
      <View style={s.panel}>
        {arr.map((m, i) => (
          <MatchRow
            key={m.id}
            last={i === arr.length - 1}
            demo={isDemo}
            game={m}
            star={stars.includes(m.id)}
            onPress={() => openGame(m.id)}
          />
        ))}
      </View>
    ) : (
      <Empty>{message}</Empty>
    );
  const cards = (arr = tournaments) =>
    arr.map((t, i) => <TournamentCard tour={t} key={t.id} variant={i} onPress={() => openTour(t.id)} />);
  const game = page?.type === 'game' ? matches.find((m) => m.id === page.id) : undefined;
  const tour = page?.type === 'tour' ? tournaments.find((t) => t.id === page.id) : undefined;
  const clan = page?.type === 'clan' ? rankings.find((c) => c.id === page.id) : undefined;
  const account = <Account profile={profile} open={visit} saved={saved} bookmarks={bookmarks} />;
  const canSwitch =
    pagesPreview ||
    (!standalone &&
      mode !== 'public' &&
      (Platform.OS !== 'web' || process.env.EXPO_PUBLIC_ETN_WEB_TEST === '1'));
  const modeButton = canSwitch ? (
    <View style={s.panel}>
      <Menu
        title={isDemo ? 'Данные с сайта ETN' : 'Вернуться в тренировку'}
        sub={isDemo ? 'Турниры, матчи и рейтинг кланов' : 'Состав и VETO против бота'}
        icon={isDemo ? RefreshCw : FlaskConical}
        onPress={() => switchMode(isDemo ? 'guest' : 'demo')}
      />
    </View>
  ) : null;
  function content() {
    if (page?.type === 'about')
      return (
        <>
          <View style={[s.panel, s.pad, s.stack]}>
            <View style={s.row}>
              <FlaskConical size={21} color={color.violet} />
              <Txt font="Title" size={16}>
                Тренировка ETN
              </Txt>
            </View>
            <Txt font="Body">
              Ты играешь за капитана Amnyam Team. Выбери четырёх игроков, подтверди готовность и проведи VETO
              против бота.
            </Txt>
            <Txt tone={color.low} font="Body">
              Ники, пары, расписание, результаты и очки здесь служат для примера. Решения в тренировке не
              отправляются на сервер.
            </Txt>
            <Button
              title="Открыть тренировку"
              onPress={() => {
                setTrail([{ type: 'game', id: 1 }]);
              }}
              icon={Swords}
            />
          </View>
          <View style={[s.panel, s.pad, s.stack]}>
            <Txt>Рабочий сайт</Txt>
            {modeButton}
            <Txt font="Body" tone={color.low}>
              Вход в профиль, чат и кнопки со стрелкой ↗ ведут на etnrapira.com. Действия там настоящие.
            </Txt>
            <Button title="Матчи на сайте" quiet icon={ArrowUpRight} onPress={() => visit('/matches.php')} />
          </View>
        </>
      );
    if (page?.type === 'saved')
      return gameList(favs, 'Нажми на звезду в карточке матча, чтобы сохранить его здесь.');
    if (game)
      return (
        <>
          <View style={[s.panel, s.pad, s.stack]}>
            <View style={s.between}>
              <Txt tone={color.violet} style={s.flex} numberOfLines={1}>
                {title(game)} · {game.bo}
              </Txt>
              <Txt size={11} tone={color.low}>
                {msk(game.startsAt)}
              </Txt>
            </View>
            <Pair game={game} demo={isDemo} />
            {game.status !== 'pending' && (
              <Txt font="Title" size={23} style={{ textAlign: 'center' }}>
                {game.scoreA ?? '–'} : {game.scoreB ?? '–'}
              </Txt>
            )}
            <View style={s.between}>
              <Txt size={12} tone={color.low}>
                {training ? 'Полуфинал нижней сетки' : stageLabel(game)}
              </Txt>
              <Tag tint={game.status === 'live' ? color.hot : color.violet}>
                {training
                  ? 'ТРЕНИРОВКА'
                  : game.technical
                    ? 'ТЕХ. РЕЗУЛЬТАТ'
                    : game.status === 'live'
                      ? 'LIVE'
                      : game.status === 'finished'
                        ? 'ИТОГ'
                        : 'ОЖИДАНИЕ'}
              </Tag>
            </View>
          </View>
          {training ? (
            <Captain state={state} dispatch={dispatch} close={() => change(2)} />
          ) : (
            <>
              {!isDemo && (
                <Button
                  title="Открыть матч на ETN"
                  onPress={() => visit('/match-detail.php?id=' + game.id)}
                  icon={ArrowUpRight}
                />
              )}
              <View style={s.panel}>
                <Menu
                  title={title(game)}
                  sub="Турнир и расписание"
                  icon={Trophy}
                  onPress={() => openTour(game.tournamentId)}
                />
              </View>
              {isDemo && (
                <Button title="Тренировка капитана" quiet icon={Swords} onPress={() => openGame(1)} />
              )}
            </>
          )}
        </>
      );
    if (tour) {
      const inTour = matches.filter((m) => m.tournamentId === tour.id);
      const rounds = [
        ...new Set([...inTour].sort((a, b) => (a.round || 999) - (b.round || 999)).map(stageLabel)),
      ];
      return (
        <>
          <View style={[s.panel, s.pad, s.stack]}>
            <Tag tint={tour.status === 'live' ? color.hot : color.violet} dot>
              {tournamentStatus[tour.status]}
            </Tag>
            <Txt font="Title" size={21}>
              {tour.title}
            </Txt>
            <Txt tone={color.low}>{[tour.format, tour.teamSize, tour.bo].filter(Boolean).join('  ·  ')}</Txt>
            <View style={s.rule} />
            {[
              ['Начало', msk(tour.startsAt)],
              ['Участники', tour.teams + (tour.capacity ? ' / ' + tour.capacity : '')],
              ['Призовой фонд', tour.prize || '—'],
            ].map(([l, v]) => (
              <View key={l} style={s.between}>
                <Txt size={13} tone={color.low}>
                  {l}
                </Txt>
                <Txt
                  size={13}
                  style={{ flexShrink: 1 }}
                  tone={l === 'Призовой фонд' ? color.gold : color.white}
                >
                  {v}
                </Txt>
              </View>
            ))}
          </View>
          {!isDemo && (
            <Button
              title="Открыть турнир на ETN"
              icon={ArrowUpRight}
              onPress={() => visit('/tournament.php?id=' + tour.id)}
            />
          )}
          {rounds.length ? (
            rounds.map((r) => (
              <React.Fragment key={r}>
                <Section title={r} />
                {gameList(inTour.filter((m) => stageLabel(m) === r))}
              </React.Fragment>
            ))
          ) : (
            <Empty>Матчи пока не назначены.</Empty>
          )}
        </>
      );
    }
    if (clan)
      return (
        <>
          <View style={[s.panel, s.pad, s.stack, s.center]}>
            <Badge team={clan} size={66} demo={isDemo} />
            <Txt font="Title" size={19}>
              {clan.name}
            </Txt>
            <Txt tone={color.violet}>
              #{rankings.indexOf(clan) + 1} · {clan.pts} PTS
            </Txt>
          </View>
          {!isDemo && (
            <Button
              title="Клан на ETN"
              onPress={() => visit('/clan.php?id=' + clan.id)}
              icon={ArrowUpRight}
            />
          )}
          <Section title="Матчи клана" />
          {gameList(
            matches.filter((m) => m.a.name === clan.name || m.b.name === clan.name),
            'В расписании нет матчей этого клана.',
          )}
        </>
      );
    if (page) return <Empty>Записи больше нет в расписании.</Empty>;
    if (tab === 4)
      return (
        <>
          {modeButton}
          {account}
        </>
      );
    if (!isDemo && !data.generatedAt)
      return busy ? (
        <ActivityIndicator color={color.violet} size="large" />
      ) : (
        <View style={[s.panel, s.pad, s.stack]}>
          <Txt>Расписание временно недоступно</Txt>
          {modeButton}
          <Txt tone={color.low} font="Body">
            Проверь подключение или открой нужный раздел на сайте ETN.
          </Txt>
          <Button title="Повторить" onPress={refresh} icon={RefreshCw} />
          <Button
            quiet
            title="Перейти на сайт"
            onPress={() => visit(['/index.php', '/tournaments.php', '/matches.php', '/rating.php'][tab])}
            icon={ArrowUpRight}
          />
        </View>
      );
    if (tab === 0)
      return (
        <>
          {featured && (
            <Hero
              title={title(featured)}
              game={featured}
              action={
                isDemo ? (state.phase === 'roster' ? 'К матчу' : stepName[state.phase]) : 'Открыть матч'
              }
              onPress={() => openGame(featured.id)}
              demo={isDemo}
            />
          )}
          {modeButton}
          <Section title="Матчи" right="Все матчи" onPress={() => change(2)} />
          {gameList(matches.slice(1, 4), 'Других матчей пока нет.')}
          <Section title="Турниры" right="Все турниры" onPress={() => change(1)} />
          {tournaments.length ? cards(tournaments.slice(0, 2)) : <Empty>Сейчас нет турниров.</Empty>}
          {isDemo && (
            <Button
              quiet
              title="Матчи на сайте ETN"
              onPress={() => visit('/matches.php')}
              icon={ArrowUpRight}
            />
          )}
        </>
      );
    if (tab === 1)
      return (
        <>
          {tournaments.length ? cards() : <Empty>Сейчас нет турниров.</Empty>}
          <Button
            quiet
            title="Каталог на ETN"
            icon={ArrowUpRight}
            onPress={() => visit('/tournaments.php')}
          />
        </>
      );
    if (tab === 2)
      return (
        <>
          <View style={[s.row, { padding: 4, borderRadius: 16, backgroundColor: color.panel, gap: 3 }]}>
            {filters.map((l, i) => (
              <Tap
                key={i}
                onPress={() => setFilter(i)}
                selected={filter === i}
                style={[
                  s.flex,
                  s.center,
                  {
                    height: 39,
                    borderRadius: 13,
                    backgroundColor: filter === i ? '#7645e6' : 'transparent',
                  },
                ]}
              >
                <Txt size={12} tone={filter === i ? 'white' : color.low}>
                  {l}
                </Txt>
              </Tap>
            ))}
          </View>
          {isDemo && filter === 0 && (
            <View style={[s.panel, { backgroundColor: '#221b37', borderColor: '#443067' }]}>
              <Menu
                title="Тренировка капитана"
                icon={Swords}
                sub={stepName[state.phase]}
                onPress={() => openGame(1)}
              />
            </View>
          )}
          <Section
            title={['Все матчи', 'Сейчас в игре', 'Предстоящие', 'Результаты'][filter]}
            right="Время МСК"
          />
          {gameList(matches.filter((m) => !filter || m.status === statusMap[filter]))}
          <Button quiet title="Матчи на ETN" onPress={() => visit('/matches.php')} icon={ArrowUpRight} />
        </>
      );
    const list = rankings.filter((c) =>
      (c.name + ' ' + c.tag).toLowerCase().includes(query.trim().toLowerCase()),
    );
    return (
      <>
        <View style={[s.panel, s.row, { paddingHorizontal: 14, borderRadius: 15 }]}>
          <Search color={color.low} size={19} />
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Найти клан или тег"
            accessibilityLabel="Найти клан или тег"
            placeholderTextColor={color.low}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1, fontSize: 16, fontFamily: 'Body', height: 48, color: color.white }}
          />
        </View>
        <Section title="Кланы" right="За всё время" />
        {list.length ? (
          <View style={s.panel}>
            {list.map((c, i) => {
              const place = rankings.indexOf(c) + 1;
              return (
                <Tap
                  key={c.id}
                  style={[
                    s.row,
                    { paddingVertical: 14, marginHorizontal: 12 },
                    i < list.length - 1 && s.rule,
                  ]}
                  onPress={() => go({ type: 'clan', id: c.id })}
                >
                  <Txt
                    size={12}
                    tone={place === 1 ? color.gold : color.low}
                    style={{ width: 22, textAlign: 'center' }}
                  >
                    {place}
                  </Txt>
                  <Badge team={c} size={30} demo={isDemo} />
                  <Txt size={13} style={s.flex} numberOfLines={1}>
                    {c.name}
                  </Txt>
                  <Txt size={12} tone={color.violet}>
                    {c.pts} PTS
                  </Txt>
                  <ChevronRight size={14} color={color.low} />
                </Tap>
              );
            })}
          </View>
        ) : (
          <Empty>{query ? 'Ничего не найдено.' : 'Рейтинг ещё не опубликован.'}</Empty>
        )}
        <Button
          quiet
          title="Рейтинг игроков на ETN"
          onPress={() => visit('/rating.php')}
          icon={ArrowUpRight}
        />
      </>
    );
  }
  return (
    <SafeAreaView
      style={[s.flex, { width: '100%', maxWidth: 570, alignSelf: 'center', backgroundColor: color.bg }]}
    >
      <View style={[s.between, { paddingHorizontal: small ? 13 : 18, minHeight: 68 }]}>
        {page ? (
          <View style={[s.row, s.flex]}>
            <IconTap label="Назад" icon={ArrowLeft} onPress={back} />
            <Txt font="Title" size={17} style={s.flex} numberOfLines={1}>
              {labels[page.type]}
            </Txt>
          </View>
        ) : tab === 0 ? (
          <Wordmark />
        ) : (
          <Txt size={small ? 18 : 21} style={s.flex} font="Title" numberOfLines={1}>
            {tabs[tab][0]}
          </Txt>
        )}
        <View style={[s.row, { gap: 7 }]}>
          {isDemo && page?.type !== 'about' && (
            <Tap
              label="О демоверсии"
              onPress={() => go({ type: 'about' })}
              style={[s.center, { minHeight: 40 }]}
            >
              <Tag>ДЕМО</Tag>
            </Tap>
          )}
          {!isDemo && !page && <IconTap label="Обновить" onPress={refresh} icon={RefreshCw} />}
          {game ? (
            <IconTap
              icon={Star}
              label={stars.includes(game.id) ? 'Убрать из избранного' : 'В избранное'}
              active={stars.includes(game.id)}
              onPress={() => toggleStar(game.id)}
            />
          ) : (
            !page && (
              <>
                <IconTap label="Избранное" icon={Star} active={favs.length > 0} onPress={bookmarks} />
                {tab === 0 && (
                  <IconTap label="Чат ETN" icon={MessagesSquare} onPress={() => visit('/etn-talk.php')} />
                )}
              </>
            )
          )}
        </View>
      </View>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: small ? 13 : 17,
          paddingBottom: 24,
          paddingTop: 3,
          gap: 10,
        }}
        refreshControl={
          !isDemo ? (
            <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={color.violet} />
          ) : undefined
        }
      >
        {!saved && (
          <Txt tone={color.gold} size={12}>
            Хранилище недоступно. Изменения действуют до закрытия.
          </Txt>
        )}
        {!isDemo && !!data.generatedAt && (
          <Txt size={12} tone={error ? color.gold : color.low}>
            {mode === 'guest' ? 'Сайт ETN · ' : ''}
            {error ? 'Сохранено ' : pagesPreview ? 'Данные на ' : 'Обновлено '}
            {msk(data.generatedAt)}
          </Txt>
        )}
        {pagesPreview && !isDemo && !page && tab === 0 && !!data.generatedAt && (
          <Txt
            size={12}
            tone={error || Date.now() - Date.parse(data.generatedAt) > 5400000 ? color.gold : color.low}
          >
            {error || Date.now() - Date.parse(data.generatedAt) > 5400000
              ? 'Данные могли устареть. Проверь результат на сайте ETN.'
              : 'Обновление по расписанию каждые 30 минут. Возможны задержки.'}
          </Txt>
        )}
        {mode === 'guest' && !page && tab === 2 && !!data.generatedAt && (
          <Txt tone={color.low} size={12}>
            Показаны матчи с первой страницы ETN.
          </Txt>
        )}
        <Screen key={pageKey}>{content()}</Screen>
      </ScrollView>
      <View style={{ paddingHorizontal: 11, paddingTop: 6, paddingBottom: 7 }}>
        <View
          style={[
            s.row,
            {
              borderWidth: 1,
              borderColor: '#33313f',
              borderRadius: 25,
              gap: 1,
              backgroundColor: '#191923',
              padding: 5,
            },
          ]}
        >
          {tabs.map(([label, Icon], i) => (
            <Tap
              onPress={() => change(i)}
              key={i}
              selected={i === tab}
              label={label}
              style={[
                s.flex,
                s.center,
                {
                  height: 54,
                  gap: 3,
                  borderRadius: 20,
                  backgroundColor: i === tab ? '#362758' : 'transparent',
                },
              ]}
            >
              <Icon size={21} strokeWidth={2.1} color={i === tab ? '#c3a6ff' : '#9493a9'} />
              <Txt size={small ? 9 : 10} tone={i === tab ? '#d2baff' : color.low}>
                {label}
              </Txt>
            </Tap>
          ))}
        </View>
      </View>
      {site && <SiteSheet path={site} onClose={() => setSite(null)} onProfile={setProfile} />}
    </SafeAreaView>
  );
}

export default function App() {
  const [mode, setMode] = useState<Mode>(initialMode);
  return (
    <SafeAreaProvider style={{ backgroundColor: color.bg }}>
      <StatusBar style="light" />
      <Main key={mode} mode={mode} switchMode={setMode} />
    </SafeAreaProvider>
  );
}
