const KEY = 'series-tracker:v1';
const pad = (n) => String(n).padStart(2, '0');

export function formatEpisodeCode(season, number) {
  return number === null ? 'Спецвыпуск' : `S${pad(season)}E${pad(number)}`;
}

// убирает теги из summary; текст потом выводится через React, без dangerouslySetInnerHTML
export function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

export function groupBySeason(episodes) {
  const groups = {};
  for (const e of episodes) {
    (groups[e.season] ??= []).push(e);
  }
  for (const list of Object.values(groups)) {
    list.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  }
  return groups;
}

// спецвыпуски (number === null) в прогресс не входят
export function seasonProgress(episodes, watched) {
  const regular = episodes.filter((e) => e.number !== null);
  const done = regular.filter((e) => watched.includes(e.id)).length;
  const total = regular.length;
  return { watched: done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

// первая непросмотренная обычная серия (по сезону и номеру) или null
export function nextEpisode(episodes, watched) {
  const sorted = episodes
    .filter((e) => e.number !== null)
    .sort((a, b) => a.season - b.season || a.number - b.number);
  return sorted.find((e) => !watched.includes(e.id)) ?? null;
}

// суммарное время просмотренных обычных серий в минутах
export function watchTime(episodes, watched, averageRuntime = 0) {
  return episodes
    .filter((e) => e.number !== null && watched.includes(e.id))
    .reduce((sum, e) => sum + (e.runtime ?? averageRuntime ?? 0), 0);
}

export function formatMinutes(total) {
  return `${Math.floor(total / 60)} ч ${total % 60} мин`;
}

// airdate — строка 'ГГГГ-ММ-ДД', сравнение строк работает для дат
export function isAired(airdate, today) {
  return Boolean(airdate) && airdate <= today;
}

export function trackerReducer(state, action) {
  switch (action.type) {
    case 'ADD_SHOW': {
      if (state[action.showId]) return state;
      return {
        ...state,
        [action.showId]: { name: action.name, image: action.image, watched: [] },
      };
    }
    case 'REMOVE_SHOW': {
      const next = { ...state };
      delete next[action.showId];
      return next;
    }
    case 'TOGGLE_EPISODE': {
      const entry = state[action.showId];
      if (!entry) return state;
      const watched = entry.watched.includes(action.episodeId)
        ? entry.watched.filter((id) => id !== action.episodeId)
        : [...entry.watched, action.episodeId];
      return { ...state, [action.showId]: { ...entry, watched } };
    }
    case 'MARK_SEASON': {
      const entry = state[action.showId];
      if (!entry) return state;
      const watched = [...new Set([...entry.watched, ...action.episodeIds])];
      return { ...state, [action.showId]: { ...entry, watched } };
    }
    default:
      return state;
  }
}

export function loadTracker() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function saveTracker(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // переполнено или приватный режим: не падаем
  }
}