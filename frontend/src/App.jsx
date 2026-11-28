import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import WorkspacePage from './pages/WorkspacePage';
import { rolePages, slug } from './config/pages';
const roles = Object.keys(rolePages);
export default function App() {
  const { token, user } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={token && user ? <Navigate to="/app" replace /> : <LoginPage />}
      />
      <Route element={<ProtectedRoute roles={roles} />}>
        <Route
          path="/app"
          element={
            <Navigate
              to={'/app/' + slug(rolePages[user?.role]?.[0]?.title || 'dashboard')}
              replace
            />
          }
        />
        <Route path="/app/:pageId" element={<WorkspacePage />} />
      </Route>
      <Route path="*" element={<Navigate to={token ? '/app' : '/login'} replace />} />
    </Routes>
  );
}
