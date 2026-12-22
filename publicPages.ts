import type { Feed, Game, Team, Tournament, Clan } from './feed';

// Optional guest reader for the current ETN markup. Never execute, inject or
// persist HTML. Call parseFeed() on the result before rendering or caching.
const origin = 'https://etnrapira.com';
const routes = ['tournaments.php', 'matches.php', 'rating.php?mode=all&season_id=0&q=&tab=clans'];
const limit = 1024 * 1024;
const invalid = (): never => {
  throw new Error('Не удалось прочитать открытые данные ETN');
};
const capture = (s: string, r: RegExp) => s.match(r)?.[1] ?? '';
const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function plain(s: string) {
  const clean = s
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, key: string) => {
      if (key[0] !== '#') return entities[key.toLowerCase()];
      const n = Number(key.slice(1).replace(/^x/i, '0x'));
      return n >= 32 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length > 240 || /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(clean)) invalid();
  return clean;
}
function main(html: string, marker: string) {
  if (!html || html.length > limit || !/href="\/?login\.php"/i.test(html)) invalid();
  const body = capture(html, /<main\b([^]*?)<\/main>/i);
  if (!body.split('>', 1)[0].includes(marker)) invalid();
  return body
    .replace(/<!--[^]*?-->|<(script|style|svg)\b[^>]*>[^]*?<\/\1>/gi, '')
    .replace(/>\s+</g, '><');
}
function logo(html: string) {
  const path = capture(html, /<img\b[^>]*\ssrc="\/?(uploads\/clans\/[\w-]+\.(?:png|jpe?g|webp))"/i);
  return path ? origin + '/' + path : null;
}
function moscow(year: number, month: number, day: number, clock: string) {
  const padded = (n: number) => String(n).padStart(2, '0');
  const iso = year + '-' + padded(month) + '-' + padded(day) + 'T' + clock + ':00+03:00';
  const date = new Date(Date.parse(iso) + 10800000);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === iso.slice(0, 16)
    ? iso
    : null;
}
function matchTime(row: string, start: string | null) {
  const d = row.match(
    /class="mx-kick"><strong>(\d\d:\d\d)<\/strong><span>(\d{1,2}) ([а-я]{3}) · МСК<\/span>/,
  );
  if (!start || !d) return null;
  const month = 'янв фев мар апр май июн июл авг сен окт ноя дек'.split(' ').indexOf(d[3]) + 1;
  // Match cards omit the year. Only resolve a unique date close to a known
  // tournament start. Unknown time zones and impossible dates stay null.
  const year = Number(start.slice(0, 4));
  for (const y of [year, year + 1]) {
    const iso = moscow(y, month, Number(d[2]), d[1]);
    if (
      iso &&
      Date.parse(iso) >= Date.parse(start) - 86400000 &&
      Date.parse(iso) - Date.parse(start) <= 90 * 86400000
    )
      return iso;
  }
  return null;
}
function tournamentsOf(body: string): Tournament[] {
  const cards = body.match(/<section\b[^>]*class="card tournament-card"[^>]*>[^]*?<\/section>/g) ?? [];
  if (!cards.length || cards.length > 256) invalid();
  return cards.map((c) => {
    const ref = c.match(/<h2><a href="\/?tournament\.php\?id=([1-9]\d*)">([^<]+)<\/a><\/h2>/);
    const status = capture(
      c,
      /\btournament-status-(soon|registration|live|finished)\b/,
    ) as Tournament['status'];
    const info = c.match(
      /class="tournament-meta"><span>([^<]*)<\/span><span>([^<]*)<\/span><span>([^<]*)<\/span>/,
    );
    const count = c.match(/class="team-counter"><span>[^<]*<\/span><strong>(\d+)\s*\/\s*(\d+)<\/strong>/);
    const start = c.match(/class="muted">(\d\d)\.(\d\d)\.(\d{4}) (\d\d:\d\d) МСК<\/span>/);
    if (!ref || !info || !count || !status) return invalid();
    const startsAt = start ? moscow(+start[3], +start[2], +start[1], start[4]) : null;
    const prize = plain(capture(c, /class="home-tournament-prize">Призовой фонд:\s*([^<]*)</));
    return {
      id: +ref[1],
      title: plain(ref[2]),
      status,
      startsAt,
      format: plain(info[1]),
      teamSize: plain(info[2]),
      bo: plain(info[3]),
      teams: +count[1],
      capacity: +count[2],
      prize,
    };
  });
}
function matchesOf(body: string, tournaments: Tournament[]): Game[] {
  const cards = body.match(/<a\b[^>]*class="mx-fixture [^"]*"[^>]*>[^]*?<\/a>/g) ?? [];
  const count = capture(body, /class="mx-count">(\d+)</);
  if ((!cards.length && count !== '0') || cards.length > 256) invalid();
  const matches: (Game & { stage: string })[] = [];
  for (const card of cards) {
    const header = card.match(
      /class="mx-flag mx-(pending|live|finished)">[^<]*<\/span><span>([^<]+)<\/span>/,
    );
    const id = Number(capture(card, /\shref="\/?match-detail\.php\?id=([1-9]\d*)"/));
    const top = card.slice(0, card.indexOf('>'));
    const sides = card.match(/<div class="mx-side">[^]*?<\/div>/g);
    const footer = plain(
      capture(card, /class="mx-row mx-fixture-foot"><span>[^<]*<\/span><span>([^<]+)<\/span>/),
    );
    if (!header || !id || sides?.length !== 2 || !footer) return invalid();
    const title = plain(header[2]);
    const links = tournaments.filter((t) => t.title === title);
    if (links.length !== 1) continue; // no guess when two events have the same title
    const tour = links[0];
    const [a, b] = sides.map((s): Team => ({
      name: plain(capture(s, /<strong>([^<]+)<\/strong>/)),
      logo: logo(s),
    }));
    if (!a.name || !b.name) continue;
    const status = header[1] as Game['status'];
    const stage = footer.split(' · ')[0];
    const round = Number(capture(stage, /^Раунд (\d+)$/));
    const bo = capture(footer, /\b(BO[13579])\b/);
    const score = (r: RegExp) =>
      status === 'pending' || !capture(top, r) ? null : Number(capture(top, r));
    matches.push({
      id,
      tournamentId: tour.id,
      status,
      startsAt: matchTime(card, tour.startsAt),
      stage,
      round,
      bo,
      a,
      b,
      scoreA: score(/\sdata-nv-a="(\d+)"/),
      scoreB: score(/\sdata-nv-b="(\d+)"/),
      technical: /(?:^|\s)ТП(?:$|\s)/.test(footer),
    });
  }
  return matches;
}
function rankingsOf(body: string): Clan[] {
  if (!body.includes('name="mode" value="all"') || !body.includes('name="tab" value="clans"')) invalid();
  const rows = body.match(/<details class="etn-mini em-v2">[^]*?<\/details>/g) ?? [];
  if ((!rows.length && !/Участников:\s*0</.test(body)) || rows.length > 256) invalid();
  return rows.map((row) => {
    const summary = capture(row, /<summary class="em-head">([^]*?)<\/summary>/);
    const id = Number(capture(row, /\shref="\/?clan\.php\?id=([1-9]\d*)"/));
    const name = plain(capture(summary, /class="em-title">([^<]+)</));
    const tag = plain(capture(summary, /class="em-tag">\[([^<]*)\]</));
    const pts = plain(capture(summary, /class="em-points"><span>([^<]+)<\/span>/))
      .replace(/ /g, '')
      .replace(',', '.');
    if (!id || !name || !/^-?\d+(?:\.\d+)?$/.test(pts)) return invalid();
    return { id, name, tag, pts: Number(pts), logo: logo(summary) };
  });
}
export function parsePublicPages(tournamentsHtml: string, matchesHtml: string, ratingHtml: string): Feed {
  const tournaments = tournamentsOf(main(tournamentsHtml, 'tournaments-page'));
  const matches = matchesOf(main(matchesHtml, 'data-mx-list'), tournaments);
  const rankings = rankingsOf(main(ratingHtml, 'rating-page'));
  return { version: 1, generatedAt: new Date().toISOString(), tournaments, matches, rankings };
}
export async function fetchPublicPages(signal: AbortSignal): Promise<Feed> {
  const pages = await Promise.all(
    routes.map(async (path) => {
      const url = origin + '/' + path;
      const r = await fetch(url, {
        signal,
        credentials: 'omit',
        redirect: 'error',
        headers: { Accept: 'text/html' },
      });
      if (
        !r.ok ||
        r.redirected ||
        (r.url && r.url !== url) ||
        !/^text\/html\b/i.test(r.headers.get('content-type') || '') ||
        Number(r.headers.get('content-length')) > limit
      )
        return invalid();
      return r.text();
    }),
  );
  return parsePublicPages(pages[0], pages[1], pages[2]);
}
