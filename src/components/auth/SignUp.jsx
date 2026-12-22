import React, { useState } from "react";
import { createUserWithEmailAndPassword, sendEmailVerification, signOut } from "firebase/auth";
import { auth } from "../../firebase";

export const SignUp = ({ onNavigateToSignIn }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok!");
      return;
    }

    setLoading(true);

    try {
      // 1) Firebase Auth createUserWithEmailAndPassword
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);

      // Send verification email
      try {
        await sendEmailVerification(userCredential.user);
      } catch (e) {
        console.warn("Could not send verification email:", e);
      }

      // 1) Do NOT auto-login — sign out immediately after signup
      await signOut(auth);

      // 2) Keep / pre-fill the email they just used for signup in the Sign In form
      // 3) Redirect the user to the Sign In page with email passed via query param & sessionStorage
      sessionStorage.setItem("signup_success", "true");
      sessionStorage.setItem("signup_success_email", email.trim());

      if (typeof onNavigateToSignIn === "function") {
        onNavigateToSignIn(email.trim());
      } else {
        window.location.href = `/login?registered=true&email=${encodeURIComponent(email.trim())}`;
      }
    } catch (err) {
      let msg = err?.message || "Terjadi kesalahan saat pendaftaran.";
      if (err?.code === "auth/email-already-in-use") {
        msg = "Email ini sudah terdaftar. Silakan masuk pada halaman Sign In.";
      } else if (err?.code === "auth/weak-password") {
        msg = "Kata sandi terlalu lemah. Minimal 6 karakter.";
      } else if (err?.code === "auth/invalid-email") {
        msg = "Format email tidak valid.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl text-slate-100">
      <div className="mb-6 text-center space-y-1">
        <h2 className="text-xl font-black text-white">Sign Up</h2>
        <p className="text-xs text-slate-400">Pendaftaran akun baru civitas pascasarjana</p>
      </div>

      <form onSubmit={handleSignUp} className="space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-300 block mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@unimen.ac.id"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-300 block mb-1">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min. 6 karakter"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-300 block mb-1">Konfirmasi Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-xl transition cursor-pointer disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Sign Up"}
        </button>

        {/* Error handling if signup fails */}
        {error && (
          <p className="text-xs text-rose-400 mt-2 text-center font-medium animate-fadeIn">
            {error}
          </p>
        )}
      </form>
    </div>
  );
};

export default SignUp;
