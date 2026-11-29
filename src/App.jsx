import { useEffect, useReducer } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import { trackerReducer, loadTracker, saveTracker } from './lib/tracker';
import Home from './pages/Home';
import Show from './pages/Show';
import My from './pages/My';
import NotFound from './pages/NotFound';

export default function App() {
  const [tracker, dispatch] = useReducer(trackerReducer, undefined, loadTracker);

  useEffect(() => {
    saveTracker(tracker);
  }, [tracker]);

  return (
    <>
      <header className="header">
        <NavLink to="/" end>Поиск</NavLink>
        <NavLink to="/my">Мои сериалы</NavLink>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/show/:id" element={<Show tracker={tracker} dispatch={dispatch} />} />
          <Route path="/my" element={<My tracker={tracker} dispatch={dispatch} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        Данные: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze.com</a>
      </footer>
    </>
  );
}