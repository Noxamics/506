// State 506 disimpan sebagai satu dokumen JSON di Cloudflare KV.
import seedState from '../seed/state.json';

const STATE_KEY = 'state';
const CACHE_MS = 2000;

let cache = { value: null, at: 0 };

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function initialState() {
  return clone(seedState);
}

export async function getState(env) {
  if (cache.value && Date.now() - cache.at < CACHE_MS) {
    return cache.value;
  }

  const stored = await env.SITE.get(STATE_KEY, { type: 'json' });
  if (stored) {
    cache = { value: stored, at: Date.now() };
    return stored;
  }

  const seed = initialState();
  await env.SITE.put(STATE_KEY, JSON.stringify(seed));
  cache = { value: seed, at: Date.now() };
  return seed;
}

export async function saveState(env, state) {
  cache = { value: state, at: Date.now() };
  await env.SITE.put(STATE_KEY, JSON.stringify(state));
}

export function nextId(state, kind) {
  const key = kind === 'album' ? 'album' : 'photo';
  const current = Number(state.counters?.[key] || 1);
  state.counters = state.counters || {};
  state.counters[key] = current + 1;
  return current;
}

export function nowIso() {
  return new Date().toISOString();
}
