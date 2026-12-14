// Official Commander precon decklists from MTGJSON (free, CORS-enabled).
// The full deck index is ~650 KB, so only the Commander decks are kept and
// cached for a week; each deck file has exact printings (Scryfall ids) and foils.
const BASE = "https://mtgjson.com/api/v5";
const CACHE_KEY = "mtg-precons";
const WEEK = 7 * 24 * 60 * 60 * 1000;

async function getJson(url) {
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) throw new Error("Couldn't load precon decklists. Check your connection and try again.");
  return res.json();
}

// [{ fileName, name, code, releaseDate }], newest first.
export async function listPrecons() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached && Date.now() - cached.at < WEEK) return cached.decks;
  } catch {}
  const { data } = await getJson(`${BASE}/DeckList.json`);
  const decks = data
    .filter((d) => d.type === "Commander Deck")
    .map(({ fileName, name, code, releaseDate }) => ({ fileName, name, code, releaseDate }))
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || a.name.localeCompare(b.name));
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), decks }));
  } catch {} // storage full: just refetch next time
  return decks;
}

// { name, code, cards: [{ scryfallId, name, set, number, count, foil, commander }] }
export async function loadPrecon(fileName) {
  const { data } = await getJson(`${BASE}/decks/${encodeURIComponent(fileName)}.json`);
  const toLine = (commander) => (c) => ({
    scryfallId: c.identifiers?.scryfallId,
    name: c.name,
    set: c.setCode?.toLowerCase(),
    number: c.number,
    count: c.count ?? 1,
    foil: !!(c.isFoil || c.isEtched),
    commander,
  });
  const cards = [...(data.commander ?? []).map(toLine(true)), ...(data.mainBoard ?? []).map(toLine(false))];
  return { name: data.name, code: data.code, cards };
}
