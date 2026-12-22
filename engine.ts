// Local BO3 rehearsal only. Never use these transitions to authorize a live match.
export const MAPS = ['PALACE', 'MIRAMASH', 'DUST II', 'MIRAGE FPS', 'ALMERO', 'MIRAGE'] as const;
export type MapName = (typeof MAPS)[number];
export type Side = 'T' | 'CT';

export type Move = {
  kind: 'ban' | 'pick' | 'decider';
  team: 'A' | 'B' | null;
  map: MapName;
  sideA?: Side;
  sideB?: Side;
};

export type MatchState = {
  phase: 'roster' | 'ready' | 'ban' | 'pick' | 'side' | 'done';
  mains: number[];
  history: Move[];
};

export type MatchAction =
  | { type: 'toggle'; index: number }
  | { type: 'lock' }
  | { type: 'ready' }
  | { type: 'map'; map: MapName }
  | { type: 'side'; side: Side }
  | { type: 'reset' };

const STARTERS = 4;
const ROSTER_SIZE = 5;

export function initialMatch(): MatchState {
  return { phase: 'roster', mains: [0, 1, 2, 3], history: [] };
}

function unused(moves: Move[]): MapName[] {
  return MAPS.filter((map) => !moves.some((move) => move.map === map));
}

export function remainingMaps(state: MatchState): MapName[] {
  return unused(state.history);
}

export function selectedMaps(state: MatchState): Move[] {
  return state.history.filter((move) => move.kind !== 'ban');
}

function validIndex(index: number) {
  return Number.isInteger(index) && index >= 0 && index < ROSTER_SIZE;
}

// A and B alternate map actions. Choosing sides never consumes a map action.
// The demo opponent bans the last available map and picks the first available.
export function matchReducer(state: MatchState, action: MatchAction): MatchState {
  const { phase, mains, history } = state;
  switch (action.type) {
    case 'reset':
      return initialMatch();
    case 'toggle': {
      const index = action.index;
      if (phase !== 'roster' || !validIndex(index)) return state;
      if (mains.includes(index)) return { ...state, mains: mains.filter((i) => i !== index) };
      if (mains.length >= STARTERS) return state;
      return { ...state, mains: [...mains, index].sort((a, b) => a - b) };
    }
    case 'lock':
      return phase === 'roster' && mains.length === STARTERS ? { ...state, phase: 'ready' } : state;
    case 'ready':
      // In rehearsal the opponent is ready and the referee starts VETO immediately.
      return phase === 'ready' ? { ...state, phase: 'ban' } : state;
    case 'map': {
      const map = action.map;
      if ((phase !== 'ban' && phase !== 'pick') || !remainingMaps(state).includes(map)) return state;
      const next: Move[] = [...history, { map, kind: phase, team: 'A' }];
      const rest = unused(next);
      if (phase === 'pick') {
        // ETN's automatic choice gives T to the team choosing the side.
        next[next.length - 1] = { map, kind: 'pick', team: 'A', sideA: 'CT', sideB: 'T' };
        next.push({ kind: 'pick', team: 'B', map: rest[0]! });
        return { ...state, phase: 'side', history: next };
      }
      if (rest.length === 1) {
        next.push({ kind: 'decider', team: null, map: rest[0]! });
        return { ...state, phase: 'done', history: next };
      }
      next.push({ kind: 'ban', team: 'B', map: rest[rest.length - 1]! });
      return { ...state, phase: 'pick', history: next };
    }
    case 'side': {
      const side = action.side;
      if (phase !== 'side' || (side !== 'T' && side !== 'CT')) return state;
      const pick = history[history.length - 1]!;
      const chosen: Move = { ...pick, sideA: side, sideB: side === 'T' ? 'CT' : 'T' };
      return { ...state, phase: 'ban', history: [...history.slice(0, -1), chosen] };
    }
    default:
      return state;
  }
}

// Replaying saved human decisions catches stale rosters, duplicate maps,
// impossible bot moves and a missing side after an interrupted session.
export function validMatch(value: unknown): value is MatchState {
  if (!value || typeof value !== 'object') return false;
  const { phase, mains, history } = value as MatchState;
  if (
    !Array.isArray(mains) ||
    mains.length > STARTERS ||
    !Array.isArray(history) ||
    history.length > MAPS.length
  )
    return false;
  for (let i = 0; i < mains.length; i++) {
    if (!validIndex(mains[i]!) || (i > 0 && mains[i - 1]! >= mains[i]!)) return false;
  }
  if (phase === 'roster') return history.length === 0;
  if (mains.length !== STARTERS) return false;
  for (const move of history) {
    if (!move || typeof move !== 'object' || !MAPS.includes(move.map)) return false;
  }
  let expected: MatchState = { phase: 'ready', mains, history: [] };
  if (phase !== 'ready') expected = matchReducer(expected, { type: 'ready' });
  if (history[0]) expected = matchReducer(expected, { type: 'map', map: history[0].map });
  if (history[2]) expected = matchReducer(expected, { type: 'map', map: history[2].map });
  if (history[3]?.sideA) expected = matchReducer(expected, { type: 'side', side: history[3].sideA });
  if (history[4]) expected = matchReducer(expected, { type: 'map', map: history[4].map });
  return (
    expected.phase === phase &&
    expected.history.length === history.length &&
    expected.history.every((move, i) => {
      const saved = history[i]!;
      return (
        move.kind === saved.kind &&
        move.map === saved.map &&
        move.team === saved.team &&
        move.sideA === saved.sideA &&
        move.sideB === saved.sideB
      );
    })
  );
}
