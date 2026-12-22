// Only selected, validated guest fields are eligible for publication.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { parseFeed } from './feed.ts';
import { fetchPublicPages } from './publicPages.ts';

const directory = new URL('./public-demo/', import.meta.url);
const target = new URL('etn.json', directory);
const pending = new URL('.etn-' + randomUUID() + '.tmp', directory);

function validated(value) {
  const feed = parseFeed(value);
  const { tournaments, matches, rankings } = feed;
  if (!tournaments.length || !matches.length || !rankings.length) throw new Error('Empty feed');
  const json =
    JSON.stringify(feed, (key, value) => {
      if (typeof value === 'string' && key !== 'logo' && /<[^>]*>|:\/\/|\S+@\S+\.\S+/i.test(value))
        throw new Error('Unexpected public field');
      return value;
    }) + '\n';
  if (Buffer.byteLength(json) > 1024 * 1024) throw new Error('Feed exceeds size limit');
  return json;
}

async function current() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return validated(await fetchPublicPages(AbortSignal.timeout(25000)));
    } catch (e) {
      const code = e?.cause?.code || e?.name;
      const safe = typeof code === 'string' && /^[A-Z0-9_]{2,45}$/i.test(code) ? code : 'InvalidFeed';
      console.warn('ETN refresh failed (' + safe + ')');
      if (
        attempt ||
        !['UND_ERR_CONNECT_TIMEOUT', 'ETIMEDOUT', 'ECONNRESET', 'TimeoutError', 'EAI_AGAIN'].includes(code)
      )
        throw e;
      await delay(2500);
    }
  }
}

async function prepare() {
  try {
    return await current();
  } catch (e) {
    if (process.argv.includes('--scheduled')) {
      console.warn('::warning::ETN data could not be refreshed. Keeping the last successful deployment.');
      return null;
    }
    if (!process.argv.includes('--bootstrap')) throw e;
    // The reviewed, dated guest snapshot enables the first deployment when
    // etnrapira.com is temporarily unreachable. Never overwrite newer data.
    const initial = validated(
      JSON.parse(await readFile(new URL('./ETN-public.json', import.meta.url), 'utf8')),
    );
    const previous = await fetch('https://eplay1602-afk.github.io/Rapira-etn/etn.json', {
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(18000),
    });
    if (previous.ok) {
      const latest = parseFeed(await previous.json());
      if (Date.parse(latest.generatedAt) >= Date.parse(JSON.parse(initial).generatedAt)) {
        console.warn('::warning::A newer ETN summary is already published. No changes.');
        return null;
      }
    } else if (previous.status !== 404) throw e;
    console.warn('::warning::Using the reviewed public snapshot with its original timestamp.');
    return initial;
  }
}

try {
  const json = await prepare();
  if (json) {
    await mkdir(directory, { recursive: true });
    try {
      await writeFile(pending, json, { flag: 'wx' });
      await rename(pending, target);
    } finally {
      await rm(pending, { force: true });
    }
    const { tournaments, matches, rankings, generatedAt } = JSON.parse(json);
    console.log(
      `ETN · ${generatedAt} · турниры ${tournaments.length} · матчи ${matches.length} · кланы ${rankings.length}`,
    );
  }
} catch {
  console.error('Не удалось обновить открытые данные ETN.');
  process.exitCode = 1;
}
