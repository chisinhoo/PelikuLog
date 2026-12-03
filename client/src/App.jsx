import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import HomePage from "./pages/HomePage";
import BrowsePage from "./pages/BrowsePage";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminTitles from "./pages/admin/AdminTitles";
import TitlePage from "./pages/TitlePage";

import ListsPage from "./pages/ListsPage";
import ListDetailPage from "./pages/ListDetailPage";
import ListEditorPage from "./pages/ListEditorPage";
import ProfilePage from "./pages/ProfilePage";
import CommunityPage from "./pages/CommunityPage";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminReports from "./pages/admin/AdminReports";
import AdminLists from "./pages/admin/AdminLists";

function NotFound() {
  return (
    <div className="page">
      <h1 className="heading">Page not found</h1>
      <p className="mt-2 text-muted">This page does not exist yet.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Member pages: navbar + footer */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/titles/:id" element={<TitlePage />} />
            <Route path="/diary" element={<Navigate to="/profile/diary" replace />} />
            <Route path="/watchlist" element={<Navigate to="/profile/watchlist" replace />} />
            <Route path="/lists" element={<ListsPage />} />
            <Route path="/lists/new" element={<ProtectedRoute><ListEditorPage /></ProtectedRoute>} />
            <Route path="/lists/:id" element={<ListDetailPage />} />
            <Route path="/lists/:id/edit" element={<ProtectedRoute><ListEditorPage /></ProtectedRoute>} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/profile/:tab" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/u/:username" element={<ProfilePage />} />
            <Route path="/u/:username/:tab" element={<ProfilePage />} />
            <Route path="/feed" element={<Navigate to="/profile/activity?show=following" replace />} />
          </Route>

          {/* Admin pages: admin navbar, no footer */}
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="titles" element={<AdminTitles />} />
            <Route path="lists" element={<AdminLists />} />
            <Route path="lists/new" element={<ListEditorPage />} />
            <Route path="lists/:id/edit" element={<ListEditorPage />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}