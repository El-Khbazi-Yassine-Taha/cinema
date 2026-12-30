import UserBooking from './pages/UserBooking.jsx';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { useAppState } from './hooks/useAppState.js';
import { t } from './i18n/index.js';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EntityList from './pages/EntityList.jsx';
import EntityDetail from './pages/EntityDetail.jsx';

function EntityListWrapper({ lang, dataVersion }) {
  const { entity } = useParams();
  return <EntityList key={entity} lang={lang} dataVersion={dataVersion} />;
}

export default function App() {
  const { session, lang, theme, online, dataVersion, ready } = useAppState();

  if (!ready) {
    return <div className="loader-screen">{t('common.loading')}</div>;
  }

  if (session?.role === 'user') return <UserBooking session={session} lang={lang} />;

  return (
    <Routes>
      <Route
        path="/login"
        element={<Login session={session} lang={lang} theme={theme} />}
      />

      <Route
        element={
          session ? (
            <Layout session={session} lang={lang} theme={theme} online={online} dataVersion={dataVersion} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
                    element={session?.role === 'admin' ? <Dashboard lang={lang} theme={theme} dataVersion={dataVersion} /> : <Navigate to="/entities/reservations" replace />}
        />
        <Route
          path="/entities/:entity"
          element={<EntityListWrapper lang={lang} dataVersion={dataVersion} />}
        />
        <Route
          path="/entities/:entity/:id"
          element={<EntityDetail lang={lang} dataVersion={dataVersion} />}
        />
      </Route>

      <Route path="*" element={<Navigate to={session ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}


