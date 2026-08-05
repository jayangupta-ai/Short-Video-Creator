import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import DashboardPage from './features/dashboard/DashboardPage';
import StudioPage from './features/studio/StudioPage';
import SettingsPage from './features/settings/SettingsPage';
import { useStudio } from './state/studioStore';
import { ToastHost } from './components/Toast';

export default function App() {
  const loadStatus = useStudio((s) => s.loadStatus);
  const loadStyles = useStudio((s) => s.loadStyles);
  const location = useLocation();

  useEffect(() => {
    void loadStatus();
    void loadStyles();
  }, [loadStatus, loadStyles]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/studio/:id" element={<StudioPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
    </>
  );
}
