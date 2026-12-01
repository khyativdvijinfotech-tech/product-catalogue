import { useSelector } from "react-redux";
import LoginPage from "./LoginPage";

function ProtectedRoute({ children }) {
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated,
  );

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return children;
}

export default ProtectedRoute;
