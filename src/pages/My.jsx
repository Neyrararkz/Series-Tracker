import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getShowFull } from '../api/tvmaze';
import {
  seasonProgress, nextEpisode, watchTime, formatMinutes,
  formatEpisodeCode, isAired,
} from '../lib/tracker';
import { todayLocal } from '../lib/date';

export default function My({ tracker, dispatch }) {
  const ids = Object.keys(tracker);
  const idsKey = ids.join(',');
  const [shows, setShows] = useState({}); // id -> полный сериал из API
  const [loading, setLoading] = useState(ids.length > 0);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    if (ids.length === 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all(ids.map((id) => getShowFull(id)))
      .then((list) => {
        if (ignore) return;
        const map = {};
        list.forEach((s, i) => {
          if (s) map[ids[i]] = s;
        });
        setShows(map);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  if (loading) return <p className="hint">Загрузка…</p>;
  if (error) return <p className="error">{error}</p>;
  if (ids.length === 0) {
    return <p className="hint">Пока нет сериалов. Найдите их на странице поиска.</p>;
  }

  const today = todayLocal();
  let totalWatched = 0;
  let totalMinutes = 0;

  const rows = ids.map((id) => {
    const entry = tracker[id];
    const show = shows[id];
    const episodes = show?._embedded?.episodes ?? [];
    const avg = show?.averageRuntime ?? 0;
    const progress = seasonProgress(episodes, entry.watched);
    const next = nextEpisode(episodes, entry.watched);
    const minutes = watchTime(episodes, entry.watched, avg);
    totalWatched += progress.watched;
    totalMinutes += minutes;
    return { id, entry, progress, next, minutes };
  });

  return (
    <>
      <h1>Мои сериалы</h1>
      <p className="summary">
        Просмотрено {totalWatched} серий, {formatMinutes(totalMinutes)}
      </p>

      <ul className="list">
        {rows.map(({ id, entry, progress, next }) => (
          <li key={id} className="card my-row">
            {entry.image
              ? <img src={entry.image} alt="" width="60" />
              : <div className="poster-empty small">Нет</div>}
            <div className="my-info">
              <Link to={`/show/${id}`}><b>{entry.name}</b></Link>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${progress.percent}%` }} />
              </div>
              <span className="muted">{progress.watched} из {progress.total} серий</span>
              <div>
                {next
                  ? <>
                      Следующая серия: {formatEpisodeCode(next.season, next.number)} — {next.name}
                      {!isAired(next.airdate, today) && ` (выйдет ${next.airdate ?? '—'})`}
                    </>
                  : 'Всё просмотрено'}
              </div>
            </div>
            <button
              className="ghost"
              onClick={() => dispatch({ type: 'REMOVE_SHOW', showId: id })}
            >
              Удалить
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}