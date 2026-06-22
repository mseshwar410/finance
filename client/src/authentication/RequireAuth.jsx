import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import SessionLoader from "../components/ui/SessionLoader";

export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <SessionLoader />;
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}
