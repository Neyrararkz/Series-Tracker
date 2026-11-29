import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getShowFull } from '../api/tvmaze';
import {
  stripHtml, groupBySeason, seasonProgress, isAired, formatEpisodeCode,
} from '../lib/tracker';
import { todayLocal } from '../lib/date';

export default function Show({ tracker, dispatch }) {
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setShow(null);
    setError('');
    getShowFull(id)
      .then((d) => {
        if (ignore) return;
        if (!d) setError('Сериал не найден');
        else setShow(d);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!show) return <p className="hint">Загрузка…</p>;

  const episodes = show._embedded?.episodes ?? [];
  const cast = show._embedded?.cast ?? [];
  const seasons = groupBySeason(episodes);
  const today = todayLocal();
  const image = show.image?.medium ?? null;
  const entry = tracker[show.id];
  const tracked = Boolean(entry);
  const watched = entry?.watched ?? [];

  function toggleEpisode(episodeId) {
    dispatch({ type: 'TOGGLE_EPISODE', showId: show.id, episodeId });
  }

  function markSeason(list) {
    const ids = list
      .filter((e) => e.number !== null && isAired(e.airdate, today))
      .map((e) => e.id);
    dispatch({ type: 'MARK_SEASON', showId: show.id, episodeIds: ids });
  }

  return (
    <>
      <section className="card show-head">
        {image && <img src={image} alt={show.name} />}
        <div>
          <h1>{show.name}</h1>
          <p className="muted">{show.genres?.join(', ')}</p>
          <p>{stripHtml(show.summary)}</p>
          {tracked ? (
            <span className="badge">В трекере</span>
          ) : (
            <button onClick={() => dispatch({ type: 'ADD_SHOW', showId: show.id, name: show.name, image })}>
              Добавить в мои сериалы
            </button>
          )}
        </div>
      </section>

      {cast.length > 0 && (
        <section className="card">
          <h2>Актёры</h2>
          <ul className="cast">
            {cast.slice(0, 12).map((c, i) => (
              <li key={i}>
                <b>{c.person?.name ?? '—'}</b>
                <span className="muted"> — {c.character?.name ?? '—'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {Object.entries(seasons).map(([num, list]) => {
        const p = seasonProgress(list, watched);
        return (
          <section key={num} className="card">
            <div className="season-head">
              <b>Сезон {num}</b>
              <span className="muted">{p.watched} из {p.total}</span>
              <button
                className="ghost"
                disabled={!tracked}
                onClick={() => markSeason(list)}
              >
                Отметить весь сезон
              </button>
            </div>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${p.percent}%` }} />
            </div>
            <ul className="eps">
              {list.map((e) => {
                const aired = isAired(e.airdate, today);
                const special = e.number === null;
                return (
                  <li key={e.id} className={aired ? '' : 'future'}>
                    <label>
                      <input
                        type="checkbox"
                        disabled={!tracked || !aired || special}
                        checked={watched.includes(e.id)}
                        onChange={() => toggleEpisode(e.id)}
                      />
                      <span>{formatEpisodeCode(e.season, e.number)} {e.name}</span>
                    </label>
                    <span className="muted">
                      {aired ? e.airdate : `выйдет ${e.airdate ?? '—'}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}