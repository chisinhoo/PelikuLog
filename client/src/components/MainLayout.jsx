import { Navigate, Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ScrollManager from "./ScrollManager";
import { useAuth } from "../context/AuthContext";
import { LikesProvider } from "../context/LikesContext";

// Every member page: navbar on top, page in the middle, footer at the bottom.
// Admins are supervisors, so they are sent to the admin pages instead.
export default function MainLayout() {
  const { user } = useAuth();

  if (user && user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return (
    <LikesProvider>
      <div className="flex min-h-screen flex-col">
        <ScrollManager />
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </LikesProvider>
  );
}
