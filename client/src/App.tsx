import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './lib/theme';
import { Layout } from './components/Layout';
import { LoadingState } from './components/StatusStates';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { LearningWorkspace } from './pages/LearningWorkspace';
import { VisualizationsPage } from './pages/VisualizationsPage';
import { VideosPage } from './pages/VideosPage';
import { GamesPage } from './pages/GamesPage';
import { PracticePage } from './pages/PracticePage';
import { CodingLabPage } from './pages/CodingLabPage';
import { FacultyDashboard } from './pages/FacultyDashboard';
import { FacultyContentPage } from './pages/FacultyContentPage';
import { FacultyQuestionsPage } from './pages/FacultyQuestionsPage';
import { FacultyEvaluationPage } from './pages/FacultyEvaluationPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { MandatoryBankPage } from './pages/MandatoryBankPage';
import { NumericalPracticePage } from './pages/NumericalPracticePage';
import { CodeArenaPage } from './pages/CodeArenaPage';
import { CertificatePage, VerifyCertificatePage } from './pages/CertificatePage';
import type { Role } from './types';

function Protected({ children, roles }: { children: React.ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#fffdf0] dark:bg-navy-950"><LoadingState /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const dest = user.role === 'admin' ? '/admin' : user.role === 'faculty' ? '/faculty' : '/dashboard';
    return <Navigate to={dest} replace />;
  }
  return <Layout>{children}</Layout>;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />

            {/* Student + Shared Learning Routes */}
            <Route path="/dashboard" element={<Protected><StudentDashboard /></Protected>} />
            <Route path="/learn" element={<Protected><LearningWorkspace /></Protected>} />
            <Route path="/visualizations" element={<Protected><VisualizationsPage /></Protected>} />
            <Route path="/videos" element={<Protected><VideosPage /></Protected>} />
            <Route path="/games" element={<Protected><GamesPage /></Protected>} />
            <Route path="/practice" element={<Protected><PracticePage /></Protected>} />
            <Route path="/coding" element={<Protected><CodingLabPage /></Protected>} />
            <Route path="/code-arena" element={<Protected><CodeArenaPage /></Protected>} />
            <Route path="/mandatory" element={<Protected><MandatoryBankPage /></Protected>} />
            <Route path="/numerical" element={<Protected><NumericalPracticePage /></Protected>} />
            <Route path="/certificate" element={<Protected><CertificatePage /></Protected>} />
            <Route path="/verify/:certId" element={<VerifyCertificatePage />} />
            <Route path="/submissions" element={<Navigate to="/dashboard" replace />} />

            {/* Faculty / Admin Routes */}
            <Route path="/faculty" element={<Protected roles={['faculty', 'admin']}><FacultyDashboard /></Protected>} />
            <Route path="/faculty/content" element={<Protected roles={['faculty', 'admin']}><FacultyContentPage /></Protected>} />
            <Route path="/faculty/questions" element={<Protected roles={['faculty', 'admin']}><FacultyQuestionsPage /></Protected>} />
            <Route path="/faculty/evaluations" element={<Protected roles={['faculty', 'admin']}><FacultyEvaluationPage /></Protected>} />

            {/* Admin Route */}
            <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
