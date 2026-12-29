import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_BY_ROLE } from '../constants';

// Higher-order component: wraps a page and allows only the listed roles
export function withRole(Page, ...roles) {
  return function Guarded(props) {
    const { user } = useAuth();
    return roles.includes(user.role) ? <Page {...props} /> : <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  };
}

export function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  return user ? children : <Navigate to="/login" state={{ from: location }} replace />;
}
