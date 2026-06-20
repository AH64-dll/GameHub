// src/App.jsx
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { SSEProvider } from './context/SSEContext';
import { FavoritesProvider } from './context/FavoritesContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingFallback from './components/LoadingFallback';

const HomePage = lazy(() => import('./pages/HomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const GameDetailsPage = lazy(() => import('./pages/GameDetailsPage'));
const FeedPage = lazy(() => import('./pages/FeedPage'));
const PostDetailsPage = lazy(() => import('./pages/PostDetailsPage'));
const CreatePostPage = lazy(() => import('./pages/CreatePostPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));

function AppFallback() {
  return (
    <div className="app-fallback">
      <LoadingFallback />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <ToastProvider>
            <SSEProvider>
              <FavoritesProvider>
                <a href="#main-content" className="skip-link">Skip to content</a>
                <Navbar />
                <main id="main-content">
                  <Suspense fallback={<AppFallback />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/games/:id" element={<GameDetailsPage />} />
                      <Route path="/feed" element={<FeedPage />} />
                      <Route path="/posts/:id" element={<PostDetailsPage />} />
                      <Route element={<ProtectedRoute />}>
                        <Route path="/posts/new" element={<CreatePostPage />} />
                        <Route path="/profile/:username" element={<ProfilePage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/friends" element={<FriendsPage />} />
                        <Route path="/messages" element={<MessagesPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </main>
              </FavoritesProvider>
            </SSEProvider>
            <Toast />
          </ToastProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
