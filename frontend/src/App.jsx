import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { PageLoader } from './components/Feedback.jsx';
import { useAuth } from './contexts/AuthContext.jsx';
import { SiteLayout } from './layouts/SiteLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { AlbumsPage } from './pages/AlbumsPage.jsx';
import { AlbumFormPage } from './pages/AlbumFormPage.jsx';
import { AlbumShowPage } from './pages/AlbumShowPage.jsx';
import { TimelinePage } from './pages/TimelinePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loader page-loader-shell">
        <span className="page-loader-mark">✳</span>
        <span>Membuka ruang kita...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <SiteLayout>
      <Outlet />
    </SiteLayout>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedLayout />}>
        <Route index element={<HomePage />} />
        <Route path="albums" element={<AlbumsPage />} />
        <Route path="albums/create" element={<AlbumFormPage mode="create" />} />
        <Route path="albums/:albumId" element={<AlbumShowPage />} />
        <Route path="albums/:albumId/edit" element={<AlbumFormPage mode="edit" />} />
        <Route path="timeline" element={<TimelinePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
