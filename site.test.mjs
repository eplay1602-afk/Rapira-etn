import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { SITE, siteUrl, isSiteUrl, profileScript, readProfile } from './site.ts';

test('Website opens only supported first-party entry points', () => {
  for (const path of [
    '/',
    '/login.php',
    '/profile.php',
    '/logout.php',
    '/etn-talk.php',
    '/clan.php',
    '/clan.php?id=19',
    '/transfers.php',
    '/match-detail.php?id=204',
    '/tournament.php?id=7&tab=grid',
    '/tournaments.php',
    '/matches.php',
    '/rating.php',
  ]) {
    assert.equal(siteUrl(path), SITE + path);
    assert.ok(isSiteUrl(siteUrl(path)));
  }
  for (const path of [
    null,
    'https://etnrapira.com/login.php',
    '//example.org',
    '/../',
    '/admin.php',
    '/login.php?next=1',
    '/tournament.php?id=1&tab=no',
    '/match-detail.php?id=0',
    '/match-detail.php?id=15&next=1',
    '/clan.php?id=2\n',
  ])
    assert.equal(siteUrl(path), null);
});

test('In-app navigation only admits the exact ETN HTTPS origin', () => {
  assert.ok(isSiteUrl(SITE));
  assert.ok(isSiteUrl(SITE + '/profile-view.php?id=15&tab=stats#chart'));
  for (const uri of [
    'http://etnrapira.com/',
    'https://www.etnrapira.com/',
    SITE + '.invalid/',
    SITE + ':8443/',
    SITE + '@example.org/',
    SITE + '\\@example.org/',
    'https://user@etnrapira.com/',
    SITE + '/page\n',
    'file:///login.php',
    'about:blank',
    'javascript:void(0)',
    null,
    undefined,
  ]) {
    assert.equal(isSiteUrl(uri), false);
  }
});

const account = {
  logged_in: true,
  nickname: 'Player',
  pts: -12.5,
  kills: 12,
  deaths: 0,
  assists: 2,
  matches: 1,
  mvp: null,
  avatar: 'not-for-app',
  private_notes: 'not-for-app',
};
const page = 5;
const message = (extra = {}) => JSON.stringify({ kind: 'etn.summary', page, ...account, ...extra });
const summary = {
  nickname: 'Player',
  pts: -12.5,
  kills: 12,
  deaths: 0,
  assists: 2,
  matches: 1,
  mvp: null,
};

test('Native display data accepts only known scalar fields, and guest explicitly clears profile', () => {
  assert.deepEqual(readProfile(SITE, message(), page), summary);
  assert.equal(readProfile(SITE, message({ logged_in: false }), page), null);
  const malformed = message({ pts: '100', matches: 1.5, kills: {}, deaths: -1 });
  assert.deepEqual(readProfile(SITE, malformed, page), {
    ...summary,
    pts: null,
    matches: null,
    kills: null,
    deaths: null,
  });
});

test('Ignore malformed, old and unrelated profile messages', () => {
  assert.equal(readProfile(SITE, message(), page + 1), undefined);
  assert.equal(readProfile(SITE + '.invalid/', message(), page), undefined);
  for (const raw of [
    '{',
    'null',
    message({ kind: 'other' }),
    message({ logged_in: 'true' }),
    message({ nickname: ' ' }),
    message({ nickname: 'a\u202eb' }),
    message({ nickname: 1 }),
    message({ nickname: 'a'.repeat(65) }),
    message({ padding: 'x'.repeat(1024) }),
  ]) {
    assert.equal(readProfile(SITE, raw, page), undefined);
  }
});

async function simulate({
  origin = SITE,
  json = account,
  ok = true,
  media = 'application/json',
  embedded = false,
  offline = false,
} = {}) {
  const calls = [],
    messages = [];
  const window = {
    location: { origin },
    ReactNativeWebView: {
      postMessage: (value) => messages.push(value),
    },
  };
  window.top = embedded ? {} : window;
  const fetch = async (path, options) => {
    calls.push({ path, options });
    if (offline) throw new Error('offline');
    return { ok, headers: { get: () => media }, json: async () => json };
  };
  runInNewContext(profileScript(page), { window, fetch }, { timeout: 500 });
  await new Promise((resolve) => setImmediate(resolve));
  return { calls, messages };
}

test('First-party bridge fetches only the summary, drops unknown fields before posting', async () => {
  const { calls, messages } = await simulate();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, '/etn-v5/me.php');
  assert.equal(calls[0].options.mode, 'same-origin');
  assert.equal(calls[0].options.credentials, 'same-origin');
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[0].options.cache, 'no-store');
  assert.equal(messages.length, 1);
  assert.deepEqual(JSON.parse(messages[0]), { kind: 'etn.summary', page, logged_in: true, ...summary });
  assert.deepEqual(readProfile(SITE, messages[0], page), summary);
  const guest = await simulate({ json: { ...account, logged_in: false } });
  assert.deepEqual(JSON.parse(guest.messages[0]), { kind: 'etn.summary', page, logged_in: false });
});

test('Bridge ignores iframes, outside origins and unavailable or malformed endpoints', async () => {
  assert.throws(() => profileScript('a'), RangeError);
  assert.throws(() => profileScript(0), RangeError);
  for (const opts of [{ origin: 'https://example.org' }, { embedded: true }]) {
    assert.deepEqual(await simulate(opts), { calls: [], messages: [] });
  }
  for (const opts of [
    { offline: true },
    { media: 'text/html' },
    { ok: false },
    { json: {} },
    { json: null },
  ]) {
    assert.deepEqual((await simulate(opts)).messages, []);
  }
});
