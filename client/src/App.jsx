import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';

import { Navbar } from './components/layout/Navbar.jsx';
import { Footer } from './components/layout/Footer.jsx';
import { StudentLayout } from './components/layout/StudentLayout.jsx';
import { AdminLayout } from './components/layout/AdminLayout.jsx';

// Public pages
import { Landing } from './pages/public/Landing.jsx';
import { Login } from './pages/public/Login.jsx';
import { Register } from './pages/public/Register.jsx';
import { ForgotPassword, ResetPassword } from './pages/public/ForgotPassword.jsx';

// Student pages
import { Dashboard } from './pages/student/Dashboard.jsx';
import { DiscoverSkills } from './pages/student/DiscoverSkills.jsx';
import { StudentProfile } from './pages/student/StudentProfile.jsx';
import { IncomingRequests } from './pages/student/IncomingRequests.jsx';
import { SentRequests } from './pages/student/SentRequests.jsx';
import { Messages } from './pages/student/Messages.jsx';
import { MyExchanges } from './pages/student/MyExchanges.jsx';
import { EditProfile } from './pages/student/EditProfile.jsx';
import { BlockedUsers } from './pages/student/BlockedUsers.jsx';
import { SendRequest } from './pages/student/SendRequest.jsx';
import { CommunityFeed } from './pages/student/CommunityFeed.jsx';

// Admin pages
import { AdminOverview } from './pages/admin/AdminOverview.jsx';
import { StudentManagement } from './pages/admin/StudentManagement.jsx';
import { VerificationQueue } from './pages/admin/VerificationQueue.jsx';
import { SkillModeration } from './pages/admin/SkillModeration.jsx';
import { ReportsModeration } from './pages/admin/ReportsModeration.jsx';
import { AdministratorManagement } from './pages/admin/AdministratorManagement.jsx';
import { AuditLog } from './pages/admin/AuditLog.jsx';
import { PlatformSettings } from './pages/admin/PlatformSettings.jsx';

import { LoadingSpinner } from './components/common/LoadingSpinner.jsx';

// Public Layout Wrapper
function PublicLayout({ children }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

// Student Route Protection
function ProtectedStudentRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage message="Authenticating..." />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// Admin Route Protection
function ProtectedAdminRoute({ children }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <LoadingSpinner fullPage message="Verifying permissions..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/student" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* Public website */}
              <Route path="/" element={<Landing />} />
              <Route
                path="/discover"
                element={
                  <PublicLayout>
                    <div className="w-full bg-[#0d1017] py-4 sm:py-6 px-2 sm:px-4 lg:px-6 min-h-[calc(100vh-80px)]">
                      <div className="max-w-[1520px] mx-auto rounded-[28px] sm:rounded-[36px] lg:rounded-[42px] bg-[#ebe8e2]/90 backdrop-blur-2xl p-5 sm:p-8 lg:p-10 border border-black/[0.08] shadow-2xl">
                        <DiscoverSkills />
                      </div>
                    </div>
                  </PublicLayout>
                }
              />
              <Route
                path="/community"
                element={
                  <PublicLayout>
                    <div className="w-full bg-[#0d1017] py-4 sm:py-6 px-2 sm:px-4 lg:px-6 min-h-[calc(100vh-80px)]">
                      <div className="max-w-[1520px] mx-auto rounded-[28px] sm:rounded-[36px] lg:rounded-[42px] bg-[#ebe8e2]/90 backdrop-blur-2xl p-5 sm:p-8 lg:p-10 border border-black/[0.08] shadow-2xl">
                        <CommunityFeed />
                      </div>
                    </div>
                  </PublicLayout>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Authenticated Student Portal */}
              <Route
                path="/student"
                element={
                  <ProtectedStudentRoute>
                    <StudentLayout />
                  </ProtectedStudentRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="community" element={<CommunityFeed />} />
                <Route path="discover" element={<DiscoverSkills />} />
                <Route path="profile" element={<EditProfile />} />
                <Route path="profile/:studentId" element={<StudentProfile />} />
                <Route path="requests/new" element={<SendRequest />} />
                <Route path="requests/new/:studentId" element={<SendRequest />} />
                <Route path="requests/incoming" element={<IncomingRequests />} />
                <Route path="requests/sent" element={<SentRequests />} />
                <Route path="messages" element={<Messages />} />
                <Route path="exchanges" element={<MyExchanges />} />
                <Route path="blocked" element={<BlockedUsers />} />
              </Route>

              {/* Administrative Portal */}
              <Route
                path="/admin"
                element={
                  <ProtectedAdminRoute>
                    <AdminLayout />
                  </ProtectedAdminRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="students" element={<StudentManagement />} />
                <Route path="verification" element={<VerificationQueue />} />
                <Route path="skills" element={<SkillModeration />} />
                <Route path="reports" element={<ReportsModeration />} />
                <Route path="administrators" element={<AdministratorManagement />} />
                <Route path="audit" element={<AuditLog />} />
                <Route path="settings" element={<PlatformSettings />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
