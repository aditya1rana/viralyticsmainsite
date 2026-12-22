import "server-only";

// Wrong client sign-ins, counted in memory so guessing passwords is slow. Each running copy of the site keeps
// its own count, which is enough here: passwords are twelve random characters, and a guesser is stopped after
// a handful of tries by whichever copy answers. Nothing is stored about anyone.

const WINDOW = 15 * 60_000;
/** Wrong tries allowed in one window: from one address, and on one username from every address together. */
const PER_ADDRESS = 10;
const PER_NAME = 40;

const tries = new Map<string, number[]>();

const recent = (key: string) => (tries.get(key) ?? []).filter((t) => t > Date.now() - WINDOW);

export function tooManyTries(address: string, name: string) {
  return recent(`a:${address}`).length >= PER_ADDRESS || recent(`n:${name}`).length >= PER_NAME;
}

export function triedAndFailed(address: string, name: string) {
  if (tries.size > 5000) for (const k of tries.keys()) if (!recent(k).length) tries.delete(k);
  // Still full of live entries: someone is flooding it, so the oldest go first.
  while (tries.size > 5000) tries.delete(tries.keys().next().value!);
  for (const key of [`a:${address}`, `n:${name}`]) tries.set(key, [...recent(key), Date.now()].slice(-PER_NAME));
}
