import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: wire up to auth endpoint
    console.log({ email, password });
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-black px-16 py-12 text-white md:flex">
        <span className="absolute left-16 top-16 h-[70px] w-[70px] rounded-full border border-yellow-400" />
        <span className="absolute left-40 top-32 h-9 w-9 rounded-md bg-black border border-yellow-400" />
        <span className="absolute bottom-20 left-24 h-[50px] w-[50px] rounded-full bg-yellow-400" />

        <p className="mb-3 text-xs font-semibold tracking-widest text-yellow-400">
          BukSU-OVPCASS PORTAL
        </p>
        <h1 className="mb-4 max-w-md text-4xl font-semibold leading-tight">
          Manage your office, in one place
        </h1>
        <p className="max-w-sm text-[15px] leading-relaxed text-neutral-300">
          Plans and manages student programs and activities aimed at broadening
          opportunities for the physical, social, moral, spiritual, and
          intellectual development of students.
        </p>

        <p className="absolute bottom-8 left-16 text-xs text-neutral-500">
          © 2026 Office of the Student Services. Internal use only.
        </p>
      </div>

      {/* Right panel */}
      <div className="flex flex-1 items-center justify-center stone-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="mb-1 text-2xl font-semibold text-black">Welcome!</h1>
          <p className="mb-7 text-sm text-neutral-500">
            Please sign in to your account.
          </p>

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
              className="mb-4 h-[42px] w-full rounded-lg border border-neutral-200 px-3.5 text-sm outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/30"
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
                className="h-[42px] w-full rounded-lg border border-neutral-200 px-3.5 pr-14 text-sm outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-neutral-500"
              >
                {showPassword ? "Hide" : "Show"}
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
            <p className="text-xs text-neutral-500">Or continue with</p>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>

          <button
            type="button"
            className="mb-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-neutral-200 text-sm font-medium text-black hover:bg-neutral-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="rounded-lg bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-500">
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
