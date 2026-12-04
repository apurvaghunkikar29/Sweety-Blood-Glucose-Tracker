import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

function LoadingScreen() {
  return (
    <div className="page-loading">
      <p>
        <span className="spinner" aria-hidden="true" /> Loading Sweety…
      </p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
}
