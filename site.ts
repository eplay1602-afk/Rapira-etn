// The website owns the session. These fields are strictly for display.
export type SiteProfile = {
  nickname: string;
  pts: number | null;
  matches: number | null;
  kills: number | null;
  assists: number | null;
  deaths: number | null;
  mvp: number | null;
};

export type SiteSheetProps = {
  path: string;
  onClose: () => void;
  onProfile: (profile: SiteProfile | null) => void;
};

export const SITE = 'https://etnrapira.com';

// Entry points are selected by native UI. Never accept a URL from a feed.
const pages = new Set([
  '/',
  '/index.php',
  '/login.php',
  '/register.php',
  '/logout.php',
  '/profile.php',
  '/etn-talk.php',
  '/transfers.php',
  '/community-clans.php',
  '/clan.php',
  '/rating.php',
  '/matches.php',
  '/tournaments.php',
  '/tickets.php',
]);
const detail = /^\/(?:clan|match-detail|profile-view)\.php\?id=[1-9]\d*$/;
const tournament = /^\/tournament\.php\?id=[1-9]\d*(?:&tab=(?:grid|teams|overview))?$/;

export function siteUrl(path: string): string | null {
  if (typeof path !== 'string' || path.length > 160) return null;
  return pages.has(path) || detail.test(path) || tournament.test(path) ? SITE + path : null;
}

// Compare the entire scheme and authority, including the path boundary.
export function isSiteUrl(url: string): boolean {
  return (
    typeof url === 'string' &&
    !/[\x00-\x20\\\x7f]/.test(url) &&
    (url === SITE || url.startsWith(SITE + '/'))
  );
}

// A navigation number excludes late messages arriving after the user has left
// a page. A WebView message is untrusted and must never authorize actions.
export function readProfile(url: string, raw: string, page: number): SiteProfile | null | undefined {
  if (!isSiteUrl(url) || typeof raw !== 'string' || raw.length > 1024) return;
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }
  if (payload?.kind !== 'etn.summary' || payload.page !== page) return;
  if (payload.logged_in === false) return null;
  if (payload.logged_in !== true || typeof payload.nickname !== 'string') return;
  const nickname = payload.nickname.trim();
  if (!nickname || nickname.length > 64 || /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(nickname))
    return;
  const count = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null);
  return {
    nickname,
    pts:
      Number.isFinite(payload.pts) && Math.abs(payload.pts) <= Number.MAX_SAFE_INTEGER
        ? payload.pts
        : null,
    matches: count(payload.matches),
    kills: count(payload.kills),
    assists: count(payload.assists),
    deaths: count(payload.deaths),
    mvp: count(payload.mvp),
  };
}

// Executed in the first-party document. No DOM access, cookie extraction,
// request interception, user-supplied JavaScript or privileged commands.
export function profileScript(page: number): string {
  if (!Number.isSafeInteger(page) || page < 1) throw new RangeError('Invalid page number');
  return `(function () {
    if (window.top !== window || window.location.origin !== '${SITE}') return;
    fetch('/etn-v5/me.php', {
      mode: 'same-origin', credentials: 'same-origin', redirect: 'error',
      cache: 'no-store', headers: {Accept: 'application/json'}
    }).then(function (r) {
      return r.ok && (r.headers.get('content-type') || '').includes('application/json')
        ? r.json() : null;
    }).then(function (data) {
      if (!data || typeof data.logged_in !== 'boolean') return;
      var msg = {kind: 'etn.summary', page: ${page}, logged_in: data.logged_in};
      if (data.logged_in) {
        if (typeof data.nickname !== 'string' || data.nickname.length > 64) return;
        msg.nickname = data.nickname;
        ['pts', 'matches', 'kills', 'assists', 'deaths', 'mvp'].forEach(function (key) {
          msg[key] = Number.isFinite(data[key]) ? data[key] : null;
        });
      }
      window.ReactNativeWebView.postMessage(JSON.stringify(msg));
    }).catch(function () {});
  })(); true;`;
}
