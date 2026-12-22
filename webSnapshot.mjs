// Node 24. Publish only validated guest data, never the source pages.
import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { parseFeed } from './feed.ts';
import { fetchPublicPages } from './publicPages.ts';

const directory = new URL('./public-demo/', import.meta.url);
const target = new URL('etn.json', directory);
const pending = new URL('.etn-' + randomUUID() + '.tmp', directory);

try {
  const feed = parseFeed(await fetchPublicPages(AbortSignal.timeout(20000)));
  const { tournaments, matches, rankings } = feed;
  if (!tournaments.length || !matches.length || !rankings.length) throw new Error();

  // The reader constructs public records field by field. Only a validated
  // ETN clan logo may contain a URL. Never publish markup or contact addresses.
  const json = JSON.stringify(feed, (key, value) => {
    if (typeof value === 'string' && key !== 'logo' &&
        /<[^>]*>|:\/\/|\S+@\S+\.\S+/i.test(value)) throw new Error();
    return value;
  }) + '\n';
  if (Buffer.byteLength(json) > 1024 * 1024) throw new Error();

  await mkdir(directory, { recursive: true });
  try {
    await writeFile(pending, json, { flag: 'wx' });
    await rename(pending, target);
  } finally {
    await rm(pending, { force: true });
  }
  console.log(`ETN · турниры ${tournaments.length} · матчи ${matches.length} · кланы ${rankings.length}`);
} catch {
  console.error('Не удалось обновить открытые данные ETN.');
  process.exitCode = 1;
}
