"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";

type AuthFormProps = {
  mode: "login" | "register";
  nextPath?: string;
};

export function AuthForm({ mode, nextPath = "/" }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@psgitech\.ac\.in$/.test(normalizedEmail)) {
      setError("Please use your college email ending in @psgitech.ac.in.");
      return;
    }
    if (mode === "register" && password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Unable to continue.");
        return;
      }

      const destination =
        result.user.role === "ADMIN"
          ? "/admin"
          : nextPath.startsWith("/") && !nextPath.startsWith("//")
            ? nextPath
            : "/";
      router.push(destination);
    } catch {
      setError("Could not reach the store. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-back"><ArrowLeft size={17} /> Back to store</Link>
      <div className="auth-card">
        <div className="mb-7 flex items-center gap-3">
          <div className="brand-mark !h-12 !w-12 !rounded-2xl text-lg">P</div>
          <div>
            <p className="font-serif text-lg font-bold text-[#233d35]">PSG iTech</p>
            <p className="text-xs text-stone-500">Stationary Store</p>
          </div>
        </div>

        <div className="mb-6">
          <span className="eyebrow"><Sparkles size={13} /> Campus essentials, made easy</span>
          <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#233d35]">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-stone-500">
            Sign in with your PSG iTech college email to shop stationery.
          </p>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          <label className="form-label">
            College email
            <span className="input-icon-wrap"><Mail size={17} /><input className="form-input with-icon" type="email" autoComplete="email" required placeholder="you@psgitech.ac.in" value={email} onChange={(event) => setEmail(event.target.value)} /></span>
          </label>
          <label className="form-label" htmlFor="password">Password</label>
          <span className="input-icon-wrap">
            <LockKeyhole size={17} />
            <input id="password" className="form-input with-icon with-password-toggle" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} />
            <button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="button-primary w-full justify-center !py-3" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-500">
          {mode === "login" ? "New to the store?" : "Already have an account?"}{" "}
          <Link className="font-semibold text-[#315b4e] hover:underline" href={mode === "login" ? "/register" : "/login"}>
            {mode === "login" ? "Create account" : "Sign in"}
          </Link>
        </p>
        <p className="mt-6 border-t border-stone-100 pt-4 text-center text-xs leading-5 text-stone-400">
          Access is restricted to @psgitech.ac.in email addresses.
        </p>
      </div>
    </main>
  );
}
