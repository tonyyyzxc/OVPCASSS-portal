import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./authContext";

const API_URL = import.meta.env.VITE_API_URL;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });

        if (res.status === 401) {
          if (!cancelled) {
            setUser(null);
            if (window.location.pathname !== "/") {
              navigate("/", { replace: true });
            }
          }
          return;
        }

        if (!res.ok) throw new Error("Could not restore the session");

        const data = await res.json();
        if (!cancelled) setUser(data.user);
      } catch (err) {
        console.error("Session restore failed:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
