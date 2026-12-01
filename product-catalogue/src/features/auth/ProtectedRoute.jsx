import { useEffect } from "react";
import { useSelector } from "react-redux";
import LoginPage from "./LoginPage";

function ProtectedRoute({ children, requiredRole }) {
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated,
  );
  const role = useSelector((state) => state.auth.user?.role);

  useEffect(() => {
    if (isAuthenticated && requiredRole && role !== requiredRole) {
      window.location.hash = "";
    }
  }, [isAuthenticated, requiredRole, role]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  if (requiredRole && role !== requiredRole) {
    return <p role="alert">Admin access required. Returning to the catalogue...</p>;
  }

  return children;
}

export default ProtectedRoute;
