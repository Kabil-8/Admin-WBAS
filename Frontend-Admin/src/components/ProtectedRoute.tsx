import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

const ProtectedRoute = ({ children, allowedRoles = [] }: ProtectedRouteProps) => {
  const { user } = useAuth();
  const location = useLocation();

  const token =
    localStorage.getItem("adminToken") || sessionStorage.getItem("adminToken");

  // If no token, not logged in
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If token exists but user not loaded yet, don't redirect (avoid ping-pong)
  // You can show a loader OR just render children
  if (!user) {
    return (
      <div >
      </div>
    );
  }

  // Role protection
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;