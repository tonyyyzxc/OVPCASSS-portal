import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import logo from "../assets/ovpcasss-logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNote, Field } from "@/components/common";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/authContext";

const RECAPTCHA_SITE_KEY = import.meta.env.RECAPTCHA_SITE_KEY?.trim();
let recaptchaScriptPromise;

function loadRecaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha);
  if (recaptchaScriptPromise) return recaptchaScriptPromise;

  recaptchaScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!window.grecaptcha) return reject(new Error("reCAPTCHA did not load"));
      window.grecaptcha.ready(() => resolve(window.grecaptcha));
    };
    script.onerror = () => reject(new Error("Could not load reCAPTCHA"));
    document.head.appendChild(script);
  }).catch((error) => {
    recaptchaScriptPromise = null;
    throw error;
  });

  return recaptchaScriptPromise;
}

function RecaptchaV2({ onChange, onLoadError, resetVersion }) {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [scale, setScale] = useState(1);
  const onChangeRef = useRef(onChange);
  const onLoadErrorRef = useRef(onLoadError);
  useEffect(() => {
    onChangeRef.current = onChange;
    onLoadErrorRef.current = onLoadError;
  });

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const resizeObserver = new ResizeObserver(([entry]) => {
      setScale(Math.min(entry.contentRect.width / 304, 0.88));
    });
    resizeObserver.observe(wrapper);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadRecaptcha()
      .then((grecaptcha) => {
        if (cancelled || !containerRef.current || widgetIdRef.current !== null) return;
        widgetIdRef.current = grecaptcha.render(containerRef.current, {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token) => onChangeRef.current(token),
          "expired-callback": () => onChangeRef.current(null),
          "error-callback": () => onChangeRef.current(null),
        });
      })
      .catch(() => {
        if (!cancelled) onLoadErrorRef.current();
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (widgetIdRef.current === null || !window.grecaptcha?.reset) return;
    window.grecaptcha.reset(widgetIdRef.current);
    onChangeRef.current(null);
  }, [resetVersion]);

  return (
    <div
      ref={wrapperRef}
      className="w-full"
      style={{ height: `${78 * scale}px` }}
    >
      <div
        ref={containerRef}
        className="origin-top-left"
        style={{
          width: "304px",
          height: "78px",
          transform: `scale(${scale})`,
        }}
      />
    </div>
  );
}

export default function Login() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaResetVersion, setCaptchaResetVersion] = useState(0);
  const googleRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.title = "Sign in | OVPCASSS";
  }, []);

  const signIn = async (path, body) => {
    setError("");
    setBusy(true);
    try {
      await api(path, { method: "POST", body });
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!captchaToken) return setError("Tick “I’m not a robot” before signing in.");
    const token = captchaToken;
    setCaptchaToken(null);
    setCaptchaResetVersion((version) => version + 1);
    signIn("/api/auth/login", { email, password, captchaToken: token });
  };

  // Google only allows its own button to start sign-in, so ours clicks it.
  const openGoogle = () => {
    const button = googleRef.current?.querySelector('div[role="button"]');
    if (button) button.click();
    else setError("Google sign-in isn’t ready. Check your connection, or use your password.");
  };

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="grid min-h-dvh bg-card lg:grid-cols-[1.15fr_1fr]">
      <div className="flex flex-col bg-navy text-white">
        <div aria-hidden="true" className="weave weave-in h-24 lg:h-[46vh] lg:[--weave-size:96px]" />
        <div aria-hidden="true" className="selvage mx-6 my-3 lg:mx-12 lg:mt-5 lg:mb-0" />
        <div className="hidden flex-1 flex-col justify-between gap-10 px-12 py-10 lg:flex">
          <h1 className="max-w-[17ch] font-display text-5xl leading-[1.05] font-bold tracking-tight xl:text-6xl">
            <span className="block">We serve.</span> <span className="block">We support.</span>{" "}
            <span className="block">We care.</span>
          </h1>
          <p className="max-w-[52ch] text-white/75">
            Bukidnon State University, Office of the Vice President for Culture, Arts, Sports and Student Services
          </p>
        </div>
      </div>

      <main className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <img src={logo} width="478" height="120" alt="OVPCASSS" className="mb-8 h-auto w-64" />
          <h2 className="font-display text-3xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 mb-6 text-muted-foreground">
            Documents, schedules and announcements for every office.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorNote error={error} />
            <Field label="Email" htmlFor="email">
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                placeholder="name@buksu.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="pr-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            {RECAPTCHA_SITE_KEY ? (
              <RecaptchaV2
                onChange={setCaptchaToken}
                onLoadError={() => setError("Could not load reCAPTCHA. Check your connection and reload the page.")}
                resetVersion={captchaResetVersion}
              />
            ) : (
              <ErrorNote error="Password sign-in is off until RECAPTCHA_SITE_KEY is set in client/.env." />
            )}

            <Button type="submit" size="lg" className="w-full" disabled={busy || !RECAPTCHA_SITE_KEY}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <Button variant="outline" size="lg" className="mt-3 w-full" onClick={openGoogle} disabled={busy}>
            <GoogleIcon />
            Sign in with Google
          </Button>
          <div ref={googleRef} className="pointer-events-none absolute h-0 overflow-hidden opacity-0">
            <GoogleLogin
              onSuccess={(res) => signIn("/api/auth/google", { idToken: res.credential })}
              onError={() => setError("Google sign-in didn’t finish. Try again.")}
            />
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            New here, or forgot your password? Ask your office’s portal admin to add you, then sign in with Google.
          </p>
        </div>
      </main>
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
