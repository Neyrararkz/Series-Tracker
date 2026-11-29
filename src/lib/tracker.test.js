import { describe, it, expect, vi } from 'vitest';
import {
  stripHtml, groupBySeason, seasonProgress, nextEpisode,
  watchTime, formatMinutes, isAired, trackerReducer, loadTracker,
} from './tracker';

const ep = (id, season, number, runtime = 45, airdate = '2020-01-01') =>
  ({ id, season, number, runtime, airdate, name: `E${id}` });

const season1 = [1, 2, 3, 4, 5, 6, 7].map((n) => ep(n, 1, n));
const season2 = [ep(8, 2, 1), ep(9, 2, 2)];
const all = [...season1, ...season2];

describe('tracker', () => {
  it('stripHtml убирает теги', () => {
    expect(stripHtml('<p><b>Breaking Bad</b> is</p>')).toBe('Breaking Bad is');
  });

  it('stripHtml(null) -> пустая строка', () => {
    expect(stripHtml(null)).toBe('');
  });

  it('groupBySeason: сезоны и число серий', () => {
    const g = groupBySeason(all);
    expect(Object.keys(g)).toEqual(['1', '2']);
    expect(g[1]).toHaveLength(7);
  });

  it('seasonProgress: 3 из 7 = 43%', () => {
    expect(seasonProgress(season1, [1, 2, 3])).toEqual({ watched: 3, total: 7, percent: 43 });
  });

  it('seasonProgress: спецвыпуск не входит в total', () => {
    const list = [...season1, ep(99, 1, null)];
    expect(seasonProgress(list, []).total).toBe(7);
  });

  it('nextEpisode: после первого сезона — S02E01', () => {
    const next = nextEpisode(all, [1, 2, 3, 4, 5, 6, 7]);
    expect(next.season).toBe(2);
    expect(next.number).toBe(1);
  });

  it('nextEpisode: всё просмотрено -> null', () => {
    expect(nextEpisode(all, all.map((e) => e.id))).toBeNull();
  });

  it('watchTime: 10 серий по 45 минут = 7 ч 30 мин', () => {
    const eps = Array.from({ length: 10 }, (_, i) => ep(i + 1, 1, i + 1, 45));
    const minutes = watchTime(eps, eps.map((e) => e.id));
    expect(minutes).toBe(450);
    expect(formatMinutes(minutes)).toBe('7 ч 30 мин');
  });

  it('isAired: будущая дата -> false', () => {
    expect(isAired('2099-01-01', '2026-11-11')).toBe(false);
    expect(isAired(null, '2026-11-11')).toBe(false);
  });

  it('reducer: отметка серии дважды снимает её, state не меняется', () => {
    const s0 = trackerReducer({}, { type: 'ADD_SHOW', showId: 169, name: 'BB', image: null });
    const s1 = trackerReducer(s0, { type: 'TOGGLE_EPISODE', showId: 169, episodeId: 5 });
    expect(s1[169].watched).toEqual([5]);
    expect(s0[169].watched).toEqual([]);
    const s2 = trackerReducer(s1, { type: 'TOGGLE_EPISODE', showId: 169, episodeId: 5 });
    expect(s2[169].watched).toEqual([]);
  });

  it('loadTracker: в localStorage "abc" -> {}', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'abc', setItem: () => {} });
    expect(loadTracker()).toEqual({});
    vi.unstubAllGlobals();
  });
});