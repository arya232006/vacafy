// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom'
import Home from './pages/index'
import AuthPage from './pages/auth'
import TripsPage from './pages/trips'
import BookingPage from './pages/booking'
import NotFound from './pages/not-found'
import HotelsPage from './pages/hotels'
import AIAssistPage from './pages/ai'
import RouteError from './pages/route-error'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastProvider } from './components/Toast'
import { AuthProvider } from './lib/auth'
import Navbar from './components/Navbar'

function AppLayout() {
  return (
    <>
      <Navbar />
      <div className="animate-fade">
        <Outlet />
      </div>
    </>
  );
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home /> },
      { path: 'auth', element: <AuthPage /> },
      { path: 'trips', element: <TripsPage /> },
      { path: 'booking', element: <BookingPage /> },
      { path: 'hotels', element: <HotelsPage /> },
      { path: 'ai', element: <AIAssistPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <ThemeWrapper>
            <RouterProvider router={router} />
          </ThemeWrapper>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)

// Theme wrapper to toggle data-theme on <html>
function ThemeWrapper({ children }:{ children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<string>(() => localStorage.getItem('vacafy_theme') || 'light');
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('vacafy_theme', theme); } catch {}
  }, [theme]);
  return (
    <div>
      <button
        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        className="fixed bottom-4 right-4 z-[1200] px-3 py-2 rounded bg-gray-900 text-white text-xs shadow hover:opacity-90"
        title="Toggle theme"
      >{theme==='light'?'Dark':'Light'} mode</button>
      {children}
    </div>
  );
}