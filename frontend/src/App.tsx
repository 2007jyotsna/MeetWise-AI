import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Public Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

// Protected Pages
import DashboardPage from './pages/DashboardPage';
import CreateMeetingPage from './pages/CreateMeetingPage';
import MeetingRoomPage from './pages/MeetingRoomPage';
import JoinMeetingPage from './pages/JoinMeetingPage';
import MeetingPreJoinPage from './pages/MeetingPreJoinPage';
import UploadRecordingPage from './pages/UploadRecordingPage';
import AIProcessingPage from './pages/AIProcessingPage';
import MeetingResultsPage from './pages/MeetingResultsPage';
import MeetingHistoryPage from './pages/MeetingHistoryPage';
import ProfilePage from './pages/ProfilePage';

import { useAuthStore } from './store/authStore';
import { useUIStore } from './store/uiStore';
import { loadUserMeetings } from './store/meetingStore';

function App() {
  const { user, isAuthenticated } = useAuthStore();
  const { darkMode } = useUIStore();

  // Load this user's personal meeting history whenever auth state changes
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      loadUserMeetings(user.id);
    }
  }, [isAuthenticated, user?.id]);

  // Apply dark/light mode to the root HTML element
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
      document.body.style.setProperty('--color-bg', '#0f0f1a');
      document.body.style.setProperty('--color-card', '#1a1a2e');
      document.body.style.setProperty('--color-border', '#2a2a4a');
      document.body.style.setProperty('--color-text', '#ffffff');
      document.body.style.setProperty('--color-text-muted', '#9ca3af');
      document.body.style.backgroundColor = '#0f0f1a';
      document.body.style.color = '#ffffff';
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
      document.body.style.setProperty('--color-bg', '#f0f2f8');
      document.body.style.setProperty('--color-card', '#ffffff');
      document.body.style.setProperty('--color-border', '#e2e5f0');
      document.body.style.setProperty('--color-text', '#111827');
      document.body.style.setProperty('--color-text-muted', '#6b7280');
      document.body.style.backgroundColor = '#f0f2f8';
      document.body.style.color = '#111827';
    }
  }, [darkMode]);

  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Processing (no sidebar needed) */}
          <Route path="/processing/:id" element={<AIProcessingPage />} />

          {/* Pre-join Lobby */}
          <Route path="/lobby/:code" element={<MeetingPreJoinPage />} />
          <Route path="/join" element={<JoinMeetingPage />} />
          <Route path="/join/:code" element={<MeetingPreJoinPage />} />

          {/* Meeting Room (full screen) */}
          <Route path="/meeting/:id" element={<MeetingRoomPage />} />

          {/* Protected Dashboard Routes */}
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/create-meeting" element={<CreateMeetingPage />} />
            <Route path="/upload" element={<UploadRecordingPage />} />
            <Route path="/results/:id" element={<MeetingResultsPage />} />
            <Route path="/history" element={<MeetingHistoryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}

export default App;
