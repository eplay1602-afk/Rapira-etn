import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePublicPages, fetchPublicPages } from './publicPages.ts';
import { parseFeed } from './feed.ts';
const guest = (marker, s) =>
  '<a href="/login.php">Войти</a><main class="' + marker + '">' + s + '</main>';
const tournament = `<section class="card tournament-card">
<span class="tag tournament-status tournament-status-finished">Завершён</span>
<span class="muted">31.12.2026 18:00 МСК</span>
<h2><a href="tournament.php?id=101">A &amp; B</a></h2>
<div class="tournament-meta"><span>DOUBLE ELIM</span><span>4×4</span><span>BO3</span></div>
<div class="home-tournament-prize">Призовой фонд: 5 000 GOLD</div>
<div class="team-counter"><span>Команды</span><strong>4 / 8</strong></div>
</section>`;
const tours = guest('tournaments-page', tournament);
const matches = guest(
  'data-mx-list',
  `<span class="mx-count">1</span>
<a data-nv-a="0" data-nv-b="2" class="mx-fixture mx-panel " href="match-detail.php?id=77">
<span class="mx-flag mx-finished">Завершён</span><span>A &amp; B</span>
<div class="mx-side"><img src="uploads/clans/logo.png"><strong>Alpha</strong></div>
<div class="mx-kick"><strong>19:00</strong><span>1 янв · МСК</span></div>
<div class="mx-side"><img src="https://invalid.example/other.png"><strong>Beta</strong></div>
<div class="mx-row mx-fixture-foot"><span>№77</span><span>Гранд-финал · 4×4 · BO3</span></div>
</a>`,
);
const rating = guest(
  'rating-page',
  `<input name="mode" value="all"><input name="tab" value="clans">
<details class="etn-mini em-v2">
<summary class="em-head"><span class="em-title">Beta</span><span class="em-tag">[B]</span>
<strong class="em-points"><span>1 099.32</span><small>PTS</small></strong></summary>
<div class="em-body"><a href="profile.php?id=42">private-fixture</a>
<a href="clan.php?id=3">Профиль клана</a></div>
</details>`,
);
test('Guest ETN archives use visible MSK dates, shown scores and clan points only', () => {
  const feed = parseFeed(parsePublicPages(tours, matches, rating));
  assert.equal(feed.tournaments[0].title, 'A & B');
  assert.equal(feed.tournaments[0].prize, '5 000 GOLD');
  const g = feed.matches[0];
  assert.equal(g.tournamentId, 101);
  assert.equal(g.id, 77);
  assert.equal(g.startsAt, '2027-01-01T19:00:00+03:00');
  assert.equal(g.a.logo, 'https://etnrapira.com/uploads/clans/logo.png');
  assert.equal(g.b.logo, null);
  assert.equal(g.stage, 'Гранд-финал');
  assert.equal(g.round, 0);
  assert.deepEqual([g.scoreA, g.scoreB], [0, 2]);
  assert.deepEqual(feed.rankings, [{ id: 3, name: 'Beta', tag: 'B', pts: 1099.32, logo: null }]);
  assert.ok(!JSON.stringify(feed).includes('private-fixture'));
});
test('Uncertain tournament mappings omitted. Unknown timezone stays null. Pending games have no score', () => {
  const ambiguous = guest('tournaments-page', tournament + tournament.replace('id=101', 'id=102'));
  assert.deepEqual(parsePublicPages(ambiguous, matches, rating).matches, []);
  assert.deepEqual(parsePublicPages(tours, matches.replace('A &amp; B', 'Other'), rating).matches, []);
  const feed = parsePublicPages(
    tours.replace('МСК', 'пояс не уточнён'),
    matches.replace('mx-finished', 'mx-pending').replace('Гранд-финал', 'Раунд 3'),
    rating,
  );
  assert.equal(feed.tournaments[0].startsAt, null);
  assert.equal(feed.matches[0].startsAt, null);
  assert.equal(feed.matches[0].round, 3);
  assert.equal(feed.matches[0].scoreB, null);
});
test('Reject authenticated-looking pages, missing markup, bogus numbers and season tab', () => {
  for (const [t, m, r] of [
    [tours.replace('login.php', 'profile.php'), matches, rating],
    [tours, '<main/>', rating],
    [tours, matches, rating.replace('1 099.32', 'NaN')],
    [tours, matches, rating.replace('"all"', '"season"')],
  ])
    assert.throws(() => parsePublicPages(t, m, r));
});
test('Optional live reader only GETs the public ETN pages, no credentials or redirects', async (t) => {
  const routes = new Map([
    ['https://etnrapira.com/tournaments.php', tours],
    ['https://etnrapira.com/matches.php', matches],
    ['https://etnrapira.com/rating.php?mode=all&season_id=0&q=&tab=clans', rating],
  ]);
  const mock = t.mock.method(globalThis, 'fetch', async (url, params) => {
    assert.ok(routes.has(url));
    assert.equal(params.method ?? 'GET', 'GET');
    assert.equal(params.credentials, 'omit');
    assert.equal(params.redirect, 'error');
    return new Response(routes.get(url), { headers: { 'content-type': 'text/html; charset=UTF-8' } });
  });
  const signal = new AbortController().signal;
  const feed = await fetchPublicPages(signal);
  assert.equal(feed.matches[0].id, 77);
  assert.equal(mock.mock.callCount(), 3);
  mock.mock.mockImplementation(async () => new Response('error', { status: 503 }));
  await assert.rejects(fetchPublicPages(signal));
});
