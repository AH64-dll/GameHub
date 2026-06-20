// src/components/ProtectedRoute.jsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Layout-route wrapper: renders child routes (<Outlet />) when the user is
 * authenticated; redirects to /login otherwise.
 *
 * Usage in App.jsx:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/settings" element={<SettingsPage />} />
 *     <Route path="/posts/new" element={<NewPostPage />} />
 *   </Route>
 *
 * `replace` on <Navigate> prevents the protected URL from entering the
 * browser history, so the back button returns to wherever the user came
 * from rather than creating an infinite redirect loop.
 */
export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" state={{ from: location }} replace />;
}
