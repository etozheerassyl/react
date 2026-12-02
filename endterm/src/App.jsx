import { Component, Suspense, lazy, useEffect } from 'react';
import { Provider, useDispatch } from 'react-redux';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { PageLoader } from './components/common/FeedbackStates.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { RootLayout } from './components/layout/RootLayout.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { PwaProvider } from './context/PwaContext.jsx';
import { loadProfileThunk } from './features/profile/profileSlice.js';
import OfflinePage from './pages/OfflinePage.jsx';
import { store } from './store/store.js';

// Lazy-loaded pages using React.lazy + Suspense (9 lazy route bundles)
const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const SignupPage = lazy(() => import('./pages/SignupPage.jsx'));
const ItemsListPage = lazy(() => import('./pages/ItemsListPage.jsx'));
const ItemDetailsPage = lazy(() => import('./pages/ItemDetailsPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const MissionsPage = lazy(() => import('./pages/MissionsPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <OfflinePage />;
    }
    return this.props.children;
  }
}

/**
 * Synchronizes reactive Firebase Auth identity changes into the personalized
 * Redux profile slice (switching cleanly between per-UID records and guest storage).
 */
function AuthProfileSyncBridge() {
  const dispatch = useDispatch();
  const { user, authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    dispatch(loadProfileThunk(user?.uid || 'guest'));
  }, [dispatch, user?.uid, authLoading]);

  return null;
}

export default function App() {
  return (
    <Provider store={store}>
      <PwaProvider>
        <HashRouter>
          <AuthProvider>
            <AuthProfileSyncBridge />
            <AppErrorBoundary>
              <Suspense fallback={<PageLoader message="Loading AstraOps module..." />}>
                <Routes>
                  {/* Shared Nested Layout */}
                  <Route path="/" element={<RootLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="about" element={<AboutPage />} />
                    <Route path="login" element={<LoginPage />} />
                    <Route path="signup" element={<SignupPage />} />
                    <Route path="items" element={<ItemsListPage />} />
                    <Route path="items/:id" element={<ItemDetailsPage />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="missions" element={<MissionsPage />} />
                    <Route path="offline" element={<OfflinePage />} />

                    {/* Protected Authenticated Routes */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="profile" element={<ProfilePage />} />
                    </Route>

                    {/* Custom 404 Not Found Route */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </AppErrorBoundary>
          </AuthProvider>
        </HashRouter>
      </PwaProvider>
    </Provider>
  );
}
