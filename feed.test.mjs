import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demo } from './demo.ts';
import { parseFeed, msk, fetchFeed } from './feed.ts';
test('valid schedule, Moscow time, unknown and midnight', () => {
  assert.equal(parseFeed(demo), demo);
  assert.equal(msk('2026-12-31T21:15:00Z'), '1 янв · 00:15 МСК');
  assert.equal(msk(null), 'Уточняется');
});
test('refuse duplicate games, invalid dates, unknown tournament, hostile URLs', () => {
  for (const change of [
    (x) => x.matches.push(x.matches[0]),
    (x) => (x.matches[0].startsAt = 'bad'),
    (x) => (x.matches[0].tournamentId = 999),
    (x) => (x.rankings[0].logo = 'https://outside.invalid/'),
    (x) => (x.tournaments[0].title = {}),
    (x) => (x.matches[0].scoreB = -2),
    (x) => (x.matches[0].a = null),
  ]) {
    const x = structuredClone(demo);
    change(x);
    assert.throws(() => parseFeed(x));
  }
});
test('public feed requests only JSON without credentials', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url, params) => {
    assert.match(url, /^https:\/\//);
    assert.equal(params.credentials, 'omit');
    return Response.json(demo);
  });
  assert.deepEqual(await fetchFeed(new AbortController().signal), demo);
  mock.mock.mockImplementation(async () => new Response('<html/>'));
  await assert.rejects(fetchFeed(new AbortController().signal));
});
