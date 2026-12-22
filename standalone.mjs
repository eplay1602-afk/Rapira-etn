// Bundle the single-page Expo web export without hosting or a service worker.
// node scripts/standalone.mjs dist ../preview.html
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';

const [, , directory, output] = process.argv;
if (!directory || !output || !/\.html?$/i.test(output)) {
  throw new Error('Использование: node scripts/standalone.mjs dist ../preview.html');
}

const root = realpathSync(directory);
const mime = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};
const cache = new Map();

function local(url) {
  if (!/^\/(?!\/)/.test(url)) throw new Error('Нужен локальный путь ' + url);
  const filename = realpathSync(join(root, decodeURIComponent(url.slice(1))));
  if (!filename.startsWith(root + sep)) throw new Error('Файл за пределами экспорта');
  return filename;
}

function dataUri(url) {
  if (cache.has(url)) return cache.get(url);
  const file = local(url);
  const type = mime[extname(file).toLowerCase()];
  if (!type) throw new Error('Неизвестный тип ресурса ' + url);
  const uri = 'data:' + type + ';base64,' + readFileSync(file, 'base64');
  cache.set(url, uri);
  return uri;
}

const index = readFileSync(local('/index.html'), 'utf8');
const scripts = [...index.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((m) => m[1]);
if (
  !scripts.length ||
  scripts.some((url) => !/^\/_expo\/static\/js\/web\/.+\.js$/.test(url)) ||
  /<link\b[^>]*\brel=["']stylesheet["']/i.test(index)
) {
  throw new Error('Ожидается одностраничный экспорт Expo Web без внешних стилей.');
}

const code = scripts
  .map((url) => {
    // Expo Metro emits each image as {uri:"/assets/...",width,…} and each
    // font as a string. Keep the module itself intact, replacing only the URL.
    const js = readFileSync(local(url), 'utf8')
      .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
      .replace(/(["'])(\/assets\/[^"'\r\n]+)\1/g, (_, quote, asset) => quote + dataUri(asset) + quote)
      .replace(/<\/script/gi, (match) => '<\\/' + match.slice(2));
    if (/["']\/(?:assets|_expo\/static)\//.test(js)) {
      throw new Error('В сборке остались внешние ресурсы. Отключите разделение кода.');
    }
    return js;
  })
  .join('\n;\n');

const icon = existsSync(join(root, 'favicon.ico')) ? dataUri('/favicon.ico') : 'data:,';
const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b0b11">
<meta name="color-scheme" content="dark">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:; base-uri 'none'; form-action 'none'">
<title>ETN Rapira · Матчи и турниры</title>
<link rel="icon" href="${icon}">
<style id="expo-reset">
html,body{height:100%;margin:0;background:#0b0b11;color:#fff}
body{overflow:hidden;overscroll-behavior:none}
#root{display:flex;height:100%;height:100dvh;flex:1}
</style>
</head>
<body>
<noscript>Для просмотра ETN Rapira включи JavaScript в браузере.</noscript>
<div id="root"></div>
<script>
globalThis.__ETN_STANDALONE__ = true;
${code}
</script>
</body>
</html>
`;
const dest = resolve(output);
if (dest === join(root, 'index.html')) throw new Error('Укажи новый файл для демоверсии.');
writeFileSync(dest, html);
console.log(
  relative(process.cwd(), dest),
  '·',
  cache.size,
  'ресурсов ·',
  Buffer.byteLength(html),
  'байт',
);
