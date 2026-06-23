import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import SessionLoader from "../components/ui/SessionLoader";

export default function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <SessionLoader />;
  }

  if (user) {
    if (user.role === "superadmin" || user.role === "super_admin") {
      return <Navigate to="/superadmin" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
