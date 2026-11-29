import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { searchShows } from '../api/tvmaze';

export default function Home() {
  const [query, setQuery] = useState('');
  const [shows, setShows] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | success | empty | error
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setShows([]);
      setStatus('idle');
      return;
    }
    let ignore = false;
    setStatus('loading');
    const timer = setTimeout(() => {
      searchShows(q)
        .then((list) => {
          if (ignore) return;
          setShows(list.map((r) => r.show));
          setStatus(list.length ? 'success' : 'empty');
        })
        .catch((e) => {
          if (ignore) return;
          setError(e.message);
          setStatus('error');
        });
    }, 500);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <>
      <h1>Найти сериал</h1>
      <input
        className="search"
        value={query}
        placeholder="Breaking Bad, Dark, Friends…"
        onChange={(e) => setQuery(e.target.value)}
      />

      {status === 'idle' && <p className="hint">Введите название сериала.</p>}
      {status === 'loading' && <p className="hint">Поиск…</p>}
      {status === 'empty' && <p className="hint">Ничего не найдено.</p>}
      {status === 'error' && <p className="error">{error}</p>}

      {status === 'success' && (
        <div className="grid">
          {shows.map((s) => (
            <Link key={s.id} to={`/show/${s.id}`} className="card show-card">
              {s.image?.medium
                ? <img src={s.image.medium} alt={s.name} />
                : <div className="poster-empty">Нет постера</div>}
              <b>{s.name}</b>
              <span className="muted">
                {s.premiered?.slice(0, 4) ?? '—'} · {s.genres?.join(', ') || 'без жанра'}
              </span>
              <span className="muted">
                {s.rating?.average ? `★ ${s.rating.average}` : 'без рейтинга'} ·{' '}
                {s.status === 'Running' ? 'Выходит' : 'Завершён'}
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}