import { useState, useRef, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const hiddenGoogleBtn = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL;

  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "/dashboard";
    } catch (err) {
      console.error("Login error:", err);
      setError("Something went wrong. Try again.");
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: credentialResponse.credential }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Google sign-in failed");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "/dashboard";
    } catch (err) {
      console.error("Google login error:", err);
      setError("Something went wrong. Try again.");
    }
  };

  const triggerGoogleLogin = () => {
    const realButton =
      hiddenGoogleBtn.current?.querySelector('div[role="button"]');
    realButton?.click();
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-black px-16 py-12 text-white md:flex">
        {/* Circle outline - top left */}
        <span className="absolute left-16 top-16 h-17.5 w-17.5 rounded-full border border-yellow-400" />
        {/* Square outline */}
        <span className="absolute left-40 top-32 h-9 w-9 rounded-md bg-black border border-yellow-400" />
        {/* Filled circle */}
        <span className="absolute bottom-20 left-24 h-12.5 w-12.5 rounded-full bg-yellow-400" />

        {/* Large faint circle - background texture, top right */}
        <span className="absolute right-10 top-10 h-40 w-40 rounded-full border border-neutral-800" />
        {/* Rotated square (diamond) */}
        <span className="absolute right-24 top-52 h-8 w-8 rotate-45 rounded-md border border-yellow-400/50" />
        {/* Small filled dot */}
        <span className="absolute right-4 top-1/3 h-3 w-3 rounded-full bg-yellow-400/70" />
        {/* Rotated square outline - left mid */}
        <span className="absolute left-6 top-1/2 h-14 w-14 -translate-y-1/2 rotate-12 rounded-md border border-neutral-700" />
        {/* Large faint circle - bottom right area */}
        <span className="absolute right-1/3 bottom-10 h-28 w-28 rounded-full border border-neutral-800/70" />
        {/* Small filled dot - neutral gray */}
        <span className="absolute left-1/2 bottom-44 h-4 w-4 rounded-full bg-neutral-500" />
        {/* Rotated square outline - faint yellow */}
        <span className="absolute right-16 bottom-1/3 h-20 w-20 -rotate-6 rounded-md border border-yellow-400/20" />
        {/* Tiny dot */}
        <span className="absolute left-1/3 top-6 h-2 w-2 rounded-full bg-neutral-500" />
        {/* Small circle outline */}
        <span className="absolute right-50 bottom-8 h-6 w-6 rounded-full border border-neutral-600" />
        {/* Tiny yellow dot */}
        <span className="absolute left-8 top-1/4 h-1.5 w-1.5 rounded-full bg-yellow-400" />
        {/* Center circle outline */}
        <span className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-700" />
        {/* Center-offset diamond */}
        <span className="absolute left-[46%] top-[58%] h-10 w-10 rotate-45 rounded-md border border-yellow-400/40" />
        {/* Star - top right, yellow accent */}
        <Star className="absolute right-12 top-40 h-6 w-6 text-yellow-400/60" />
        {/* Star - bottom left, neutral */}
        <Star className="absolute left-1/4 bottom-24 h-4 w-4 rotate-12 text-neutral-600" />

        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 700 900"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M 100 250 C 250 180, 350 320, 500 220 S 650 380, 600 500"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-yellow-400/30"
          />
          <path
            d="M 60 650 Q 200 600, 300 720 T 550 700"
            stroke="currentColor"
            strokeWidth="1"
            className="text-neutral-700"
          />
        </svg>

        <p className="mb-3 text-s font-semibold tracking-widest text-yellow-400">
          BukSU-OVPCASS PORTAL
        </p>
        <h1 className="mb-4 max-w-md text-6xl font-semibold leading-tight">
          Student affairs, organized
        </h1>
        <p className="max-w-sm text-l6 font-mono leading-relaxed text-neutral-300">
          The Office of the Student Services plans and manages student programs
          and activities aimed at broadening opportunities for the physical,
          social, moral, spiritual and intellectual development of students.
        </p>

        <p className="absolute bottom-8 left-16 text-xs text-neutral-500">
          © 2026 Bukidnon State University — Office of the VP for Campus Affairs
          and Student Services. Internal use only.
        </p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 items-center justify-center stone-100 px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="mb-1 text-2xl font-semibold text-black">Welcome!</h1>
          <p className="mb-7 text-sm text-black">
            Please sign in to your account.
          </p>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}
          <form onSubmit={handleSubmit}>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-black"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="name@university.edu.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mb-4 h-10.5 w-full rounded-lg border border-neutral-500 px-3.5 text-sm outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400"
            />

            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-black"
            >
              Password
            </label>
            <div className="relative mb-5">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-10.5 w-full rounded-lg border border-neutral-500 px-3.5 pr-14 text-sm outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-600"
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="mb-5 text-right">
              <a
                href="/forgot-password"
                className="text-sm text-black hover:underline hover:decoration-black"
              >
                Reset password
              </a>
            </div>

            <button
              type="submit"
              className="mb-5 h-11 w-full rounded-lg bg-black text-sm font-semibold text-white hover:bg-neutral-800"
            >
              Login
            </button>
          </form>

          <div className="mb-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-neutral-200" />
            <p className="text-xs text-neutral-600">Or</p>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>

          <button
            type="button"
            onClick={triggerGoogleLogin}
            className="mb-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-neutral-400 text-sm font-medium text-black hover:bg-neutral-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div
            ref={hiddenGoogleBtn}
            style={{
              position: "absolute",
              opacity: 0,
              pointerEvents: "none",
              height: 0,
              overflow: "hidden",
            }}
          >
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError("Google sign-in failed")}
            />
          </div>

          <div className="rounded-lg bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
            Having trouble signing in?{" "}
            <a
              href="/signup"
              className="border-b border-black font-semibold text-black"
            >
              Contact Admin
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function EyeIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a20.3 20.3 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a20.6 20.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="M1 1l22 22" />
    </svg>
  );
}

function Star({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <path d="M12 2 L14.5 9 L22 9.5 L16 14.5 L18 22 L12 17.5 L6 22 L8 14.5 L2 9.5 L9.5 9 Z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
export default App;
