import fs from 'node:fs';
fs.mkdirSync('public-demo', { recursive: true });
fs.copyFileSync('icon.png', 'public-demo/icon.png');
const html = fs.readFileSync('ETN_Rapira_Demo.html', 'utf8');
if (!html.includes('__ETN_STANDALONE__ = true')) throw Error('Expected standalone demo');
const head = [
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="ETN Rapira">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<link rel="apple-touch-icon" href="./icon.png">',
  '<link rel="manifest" href="./manifest.webmanifest">',
].join('\n');
fs.writeFileSync(
  'public-demo/index.html',
  html
    .replace(
      'globalThis.__ETN_STANDALONE__ = true;',
      'globalThis.__ETN_STANDALONE__ = true; globalThis.__ETN_PAGES__ = true;',
    )
    .replace(
      'img-src data:',
      "manifest-src 'self'; img-src 'self' https://etnrapira.com/uploads/clans/ data:",
    )
    .replace('connect-src data:', "connect-src 'self' data:")
    .replace('</head>', head + '</head>'),
);
fs.writeFileSync(
  'public-demo/manifest.webmanifest',
  JSON.stringify({
    name: 'ETN Rapira',
    short_name: 'ETN',
    lang: 'ru',
    display: 'standalone',
    start_url: './',
    scope: './',
    background_color: '#0b0b11',
    theme_color: '#0b0b11',
    icons: [{ src: './icon.png', sizes: '1024x1024', type: 'image/png' }],
  }),
);
