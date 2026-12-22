import React, { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient.js";

export const ProtectedRoute = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data?.session) {
          // If no session, redirect to /login
          if (window.location.pathname !== "/login") {
            window.location.href = "/login";
          }
        } else {
          setSession(data.session);
        }
      } catch (err) {
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!currentSession) {
        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      } else {
        setSession(currentSession);
      }
    });

    return () => subscription?.unsubscribe?.();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs font-medium">
        Memverifikasi sesi...
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
