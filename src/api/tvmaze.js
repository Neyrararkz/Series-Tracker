const BASE = 'https://api.tvmaze.com';
const cache = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getJson(path) {
  const url = `${BASE}${path}`;
  if (cache.has(url)) return cache.get(url);

  let res = await fetch(url);
  if (res.status === 429) {
    await sleep(2000);
    res = await fetch(url);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Ошибка TVmaze: ${res.status}`);

  const data = await res.json();
  cache.set(url, data);
  return data;
}

export async function searchShows(q) {
  const data = await getJson(`/search/shows?q=${encodeURIComponent(q)}`);
  return data ?? [];
}

// сериал + серии + актёры одним запросом
export function getShowFull(id) {
  return getJson(`/shows/${id}?embed[]=episodes&embed[]=cast`);
}