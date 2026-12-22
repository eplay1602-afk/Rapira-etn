export type Team = { name: string; logo: string | null };
export type Clan = Team & { id: number; tag: string; pts: number };
export type Tournament = {
  id: number;
  title: string;
  status: 'soon' | 'registration' | 'live' | 'finished';
  startsAt: string | null;
  format: string;
  bo: string;
  teamSize: string;
  prize: string;
  teams: number;
  capacity: number;
};
export type Game = {
  id: number;
  tournamentId: number;
  status: 'pending' | 'live' | 'finished';
  startsAt: string | null;
  round: number;
  stage?: string;
  bo: string;
  a: Team;
  b: Team;
  scoreA: number | null;
  scoreB: number | null;
  technical: boolean;
};
export type Feed = {
  version: 1;
  generatedAt: string;
  tournaments: Tournament[];
  matches: Game[];
  rankings: Clan[];
};

const id = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const num = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
const str = (v: unknown) =>
  typeof v === 'string' && v.length <= 240 && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(v);
const time = (v: unknown) =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) &&
  Number.isFinite(Date.parse(v));
function team(v: Team) {
  return (
    v &&
    str(v.name) &&
    !!v.name.trim() &&
    (v.logo === null ||
      (str(v.logo) &&
        /^https:\/\/etnrapira\.com\/uploads\/clans\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(v.logo)))
  );
}
export function parseFeed(value: unknown): Feed {
  const x = value as Feed;
  const valid =
    x &&
    x.version === 1 &&
    time(x.generatedAt) &&
    [x.tournaments, x.matches, x.rankings].every(
      (arr) =>
        Array.isArray(arr) && arr.length <= 256 && new Set(arr.map((i) => i?.id)).size === arr.length,
    ) &&
    x.tournaments.every(
      (t) =>
        t &&
        id(t.id) &&
        str(t.title) &&
        !!t.title.trim() &&
        ['soon', 'registration', 'live', 'finished'].includes(t.status) &&
        (t.startsAt === null || time(t.startsAt)) &&
        [t.format, t.bo, t.teamSize, t.prize].every(str) &&
        num(t.teams) &&
        num(t.capacity),
    ) &&
    x.matches.every(
      (m) =>
        m &&
        id(m.id) &&
        x.tournaments.some((t) => t.id === m.tournamentId) &&
        ['pending', 'live', 'finished'].includes(m.status) &&
        (m.startsAt === null || time(m.startsAt)) &&
        num(m.round) &&
        (m.stage === undefined || str(m.stage)) &&
        str(m.bo) &&
        team(m.a) &&
        team(m.b) &&
        [m.scoreA, m.scoreB].every((s) => s === null || num(s)) &&
        typeof m.technical === 'boolean',
    ) &&
    x.rankings.every((c) => team(c) && id(c.id) && str(c.tag) && Number.isFinite(c.pts));
  if (!valid) throw new Error('Формат ответа ETN изменился');
  return x;
}
export function msk(date: string | null, mode: 'time' | 'date' | 'all' = 'all') {
  if (!date) return 'Уточняется';
  const d = new Date(Date.parse(date) + 3 * 3600000);
  const hhmm = d.toISOString().slice(11, 16);
  const day =
    d.getUTCDate() +
    ' ' +
    ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.getUTCMonth()];
  return mode === 'time' ? hhmm : mode === 'date' ? day : day + ' · ' + hhmm + ' МСК';
}
export const endpoint =
  process.env.EXPO_PUBLIC_ETN_FEED_URL || 'https://etnrapira.com/etn-mobile-feed.php';
export async function fetchFeed(signal: AbortSignal) {
  if (
    !/^https:\/\/(?:[a-z0-9-]+\.)*etnrapira\.com\/(?:[a-zA-Z0-9_-]+\/)*etn-mobile-feed\.php$/.test(
      endpoint,
    )
  )
    throw new Error('Проверь адрес сервера ETN');
  const r = await fetch(endpoint, {
    signal,
    credentials: 'omit',
    headers: { Accept: 'application/json' },
    redirect: 'error',
  });
  if (!r.ok || !r.headers.get('content-type')?.includes('application/json'))
    throw new Error('Сервер ETN недоступен');
  const raw = await r.text();
  if (raw.length > 1024 * 1024) throw new Error('Слишком большой ответ ETN');
  return parseFeed(JSON.parse(raw));
}

export function stageLabel(game: Game) {
  return game.stage || (game.round > 0 ? 'Раунд ' + game.round : 'Финальный этап');
}
