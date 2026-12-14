import { Navigate, Route, Routes } from "react-router";
import { homePath, loginPath, signupPath, profilePath } from "./paths";
import Profile from "./pages/Profile";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ProtectedRoute from "./components/ProtectedRoute";
import AppBg from "./components/AppBg";
import { Toaster } from "react-hot-toast";
import { useAuthStore } from "./store/useAuthStore";
import { useEffect } from "react";
import NotFound from "./pages/NotFound";

export default function App() {
  const { status, checkAuth } = useAuthStore();

  useEffect(() => {
    if (status === "checking") {
      checkAuth();
    }
  }, [status, checkAuth]);

  return (
    <AppBg>
      <Routes>
        <Route path="*" element={<NotFound />} />
        <Route element={<ProtectedRoute />}>
          <Route path={homePath()} element={<Home />} />
          <Route path={profilePath()} element={<Profile />} />
        </Route>

        <Route
          path={loginPath()}
          element={status === "authenticated" ? <Navigate to="/" /> : <Login />}
        />
        <Route
          path={signupPath()}
          element={status === "authenticated" ? <Navigate to="/" /> : <Signup />}
        />
      </Routes>
      <Toaster />
    </AppBg>
  );
}