import React, { useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "firebase/auth";
import { auth } from "../../firebase";

export const SignIn = ({ initialEmail = "" }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    // Check remembered preferences
    const savedRemember = localStorage.getItem("firebase_remember_me");
    if (savedRemember !== null) {
      setRememberMe(savedRemember === "true");
    }

    const savedEmail = localStorage.getItem("simprodi_saved_identifier");

    // Check if user came from a successful signup
    const searchParams = new URLSearchParams(window.location.search);
    const registeredQuery = searchParams.get("registered") === "true";
    const emailQuery = searchParams.get("email");

    const sessionSuccess = sessionStorage.getItem("signup_success") === "true";
    const sessionEmail = sessionStorage.getItem("signup_success_email");

    if (registeredQuery || sessionSuccess) {
      const emailToUse = emailQuery || sessionEmail || initialEmail || savedEmail;
      if (emailToUse) {
        setEmail(emailToUse);
      }
      setSuccessMessage(
        "Your account has been created. Please check your email and verify your address before logging in."
      );

      sessionStorage.removeItem("signup_success");
      sessionStorage.removeItem("signup_success_email");
    } else if (initialEmail) {
      setEmail(initialEmail);
    } else if (savedEmail) {
      setEmail(savedEmail);
    }
  }, [initialEmail]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Persist user's session preference using browser session persistence settings
      const persistenceMode = rememberMe ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistenceMode);

      if (rememberMe) {
        localStorage.setItem("firebase_remember_me", "true");
        localStorage.setItem("simprodi_saved_identifier", email);
      } else {
        localStorage.setItem("firebase_remember_me", "false");
        localStorage.removeItem("simprodi_saved_identifier");
      }

      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);

      if (userCredential?.user) {
        // Redirect to Home page ("/")
        window.location.href = "/";
      } else {
        setError("Sesi autentikasi tidak ditemukan.");
      }
    } catch (err) {
      let msg = err?.message || "Terjadi kesalahan saat masuk.";
      if (err?.code === "auth/invalid-credential" || err?.code === "auth/user-not-found" || err?.code === "auth/wrong-password") {
        msg = "Email atau kata sandi yang Anda masukkan salah.";
      } else if (err?.code === "auth/invalid-email") {
        msg = "Format email tidak valid.";
      } else if (err?.code === "auth/too-many-requests") {
        msg = "Terlalu banyak percobaan gagal. Silakan coba lagi nanti.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl text-slate-100">
      <div className="mb-6 text-center space-y-1">
        <h2 className="text-xl font-black text-white">Sign In</h2>
        <p className="text-xs text-slate-400">Masuk ke akun civitas pascasarjana Anda</p>
      </div>

      {/* Success message above the form when user comes from successful signup */}
      {successMessage && (
        <div className="mb-4 p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <span>✓ {successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSignIn} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-300 block mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Masukkan email Anda..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-300 block mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Remember Me Checkbox */}
        <div className="flex items-center justify-between pt-0.5">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500/20 focus:ring-offset-0 cursor-pointer accent-emerald-500"
            />
            <span className="text-xs text-slate-300 font-medium">Ingat Saya (Remember Me)</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-xl transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Sign In"}
        </button>

        {/* Small error message under the form */}
        {error && (
          <p className="text-xs text-rose-400 mt-2 text-center font-medium animate-fadeIn">
            {error}
          </p>
        )}
      </form>
    </div>
  );
};

export default SignIn;
