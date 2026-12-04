"use client";

import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { verifyTurnstile } from "@/app/actions/auth";
import { Loader2, Mail, Send } from "lucide-react";
import styles from "./login-form.module.css";
import { checkLoginRateLimit } from "@/app/actions/auth";

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js";

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Mode = "signin" | "signup";
type ErrorAction = "switchToSignIn" | "switchToSignUp" | "resend" | null;

type AuthError = { code?: string; message?: string; status?: number } | null;

function friendlyError(
  error: AuthError
): { message: string; action: ErrorAction } {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  const status = error?.status ?? 0;
  const lower = message.toLowerCase();

  if (status >= 500 || message === "{}" || message.trim() === "") {
    return {
      message: "Something went wrong on our end. Please try again in a moment.",
      action: null,
    };
  }

  if (code === "user_already_exists" || lower.includes("already registered")) {
    return {
      message: "An account with this email already exists. Sign in instead.",
      action: "switchToSignIn",
    };
  }
  if (code === "invalid_credentials") {
    return { message: "Incorrect email or password.", action: null };
  }
  if (code === "email_not_confirmed") {
    return {
      message:
        "Your email isn't confirmed yet. Check your inbox (and spam) for the confirmation link.",
      action: "resend",
    };
  }
  if (code === "weak_password") {
    return {
      message: "Password is too weak — use at least 6 characters.",
      action: null,
    };
  }
  if (code === "over_email_send_rate_limit") {
    return {
      message: "Too many confirmation emails sent. Please wait a moment and try again.",
      action: null,
    };
  }
  if (lower.includes("invalid email")) {
    return { message: "Please enter a valid email address.", action: null };
  }
  return {
    message: message || "Something went wrong. Please try again.",
    action: null,
  };
}

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("signin");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<ErrorAction>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingOAuth, setPendingOAuth] = useState(false);
  const [pendingEmail, setPendingEmail] = useState(false);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | undefined>(undefined);
  const turnstileTokenRef = useRef<string | null>(null);
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error");

  const supabase = createClient();

  useEffect(() => {
    if (!turnstileSiteKey) return;

    const siteKey: string = turnstileSiteKey;
    const container = turnstileContainerRef.current;
    if (!container) return;

    const widgetTarget: HTMLElement = container;

    let cancelled = false;
    turnstileTokenRef.current = null;

    function renderWidget() {
      if (cancelled || !window.turnstile) return;
      if (turnstileWidgetId.current) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch {
          // The widget may already be gone (e.g. tab switch); render a fresh one.
        }
        turnstileWidgetId.current = undefined;
      }
      turnstileWidgetId.current = window.turnstile.render(widgetTarget, {
        sitekey: siteKey,
        action: "turnstile-spin-v2",
        callback: (token) => {
          turnstileTokenRef.current = token;
        },
        "expired-callback": () => {
          turnstileTokenRef.current = null;
        },
      });
    }

    function loadScript() {
      if (window.turnstile) {
        renderWidget();
        return;
      }
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SCRIPT_URL}"]`
      );
      if (existing) {
        existing.addEventListener("load", renderWidget, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.addEventListener("load", renderWidget, { once: true });
      document.head.appendChild(script);
    }

    loadScript();

    return () => {
      cancelled = true;
      if (turnstileWidgetId.current && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch {
          // ignore
        }
        turnstileWidgetId.current = undefined;
      }
    };
  }, [mode]);

  function resetTurnstile() {
    turnstileTokenRef.current = null;
    if (turnstileWidgetId.current && window.turnstile) {
      try {
        window.turnstile.reset(turnstileWidgetId.current);
      } catch {
        // ignore
      }
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setErrorAction(null);
    setMessage(null);
    resetTurnstile();
  }

  function applyError(error: AuthError) {
    const { message, action } = friendlyError(error);
    setError(message);
    setErrorAction(action);
    if (action === "switchToSignIn") {
      setMode("signin");
      setPassword("");
    }
  }

  async function signInWithGoogle() {
    setError(null);
    setMessage(null);
    setPendingOAuth(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      applyError(error);
      setPendingOAuth(false);
    }
  }

  async function resendConfirmation() {
    setError(null);
    setMessage(null);
    setPendingEmail(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setPendingEmail(false);
    if (error) {
      applyError(error);
    } else {
      setErrorAction(null);
      setMessage(
        "Confirmation email sent. Check your inbox (and spam) to verify your account."
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrorAction(null);
    setMessage(null);

    const turnstileTokenValue = turnstileTokenRef.current;
    // Turnstile is a hardening layer once configured. On local/dev runs with no
    // keys set it is not enforced (so the app stays testable without
    // Cloudflare); in production builds we always require it to fail loudly if
    // the env is misconfigured.
    const turnstileEnforced = Boolean(turnstileSiteKey) || process.env.NODE_ENV === "production";
    if (turnstileEnforced && !turnstileTokenValue) {
      setError("Please complete the security check before submitting.");
      resetTurnstile();
      return;
    }

    setPendingEmail(true);

    if (turnstileTokenValue) {
      const verification = await verifyTurnstile(turnstileTokenValue);
      if (!verification.ok) {
        setError(verification.error);
        resetTurnstile();
        setPendingEmail(false);
        return;
      }
    }

    const limitCheck = await checkLoginRateLimit(email);
    if (!limitCheck.ok) {
      setError(limitCheck.error);
      setPendingEmail(false);
      return;
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: `${firstName.trim()} ${lastName.trim()}`.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        applyError(error);
      } else if (data.session) {
        window.location.href = "/dashboard";
      } else if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        applyError({
          code: "user_already_exists",
          message: "User already registered",
        });
      } else {
        setErrorAction("resend");
        setMessage(
          `We sent a confirmation link to ${email}. Check your inbox (and spam) to verify your account.`
        );
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        applyError(error);
      } else if (data.session) {
        window.location.href = "/dashboard";
      } else {
        applyError({
          code: "invalid_credentials",
          message:
            "We couldn't sign you in. Your email may not be confirmed yet — check your inbox (and spam) for the confirmation link.",
        });
      }
    }

    setPendingEmail(false);
    resetTurnstile();
  }

  return (
    <div className={styles.card}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>
          {mode === "signin" ? "Welcome back" : "Create your account"}
        </p>
        <h1 className={styles.title}>
          {mode === "signin"
            ? "Sign in to BudgetIQ"
            : "Create your BudgetIQ account"}
        </h1>
        <p className={styles.sub}>
          Track your income, expenses, and assets.
        </p>
      </header>

      <button
        type="button"
        className={styles.google}
        onClick={signInWithGoogle}
        disabled={pendingOAuth || pendingEmail}
      >
        {pendingOAuth ? (
          <Loader2 className={styles.spinner} aria-hidden="true" />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </button>

      <div className={styles.divider}>
        <span>or</span>
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className={styles.tabs}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={`${styles.tab} ${
            mode === "signin" ? styles.tabActive : ""
          }`}
          onClick={() => switchMode("signin")}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={`${styles.tab} ${
            mode === "signup" ? styles.tabActive : ""
          }`}
          onClick={() => switchMode("signup")}
        >
          Create account
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        {mode === "signup" && (
          <div className={styles.nameRow}>
            <label className={styles.field}>
              <span className={styles.label}>First name</span>
              <input
                className={styles.input}
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                autoComplete="given-name"
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Last name</span>
              <input
                className={styles.input}
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                autoComplete="family-name"
              />
            </label>
          </div>
        )}

        <label className={styles.field}>
          <span className={styles.label}>Email</span>
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Password</span>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
          />
        </label>

        {turnstileSiteKey && (
          <div key={mode} ref={turnstileContainerRef} className={styles.turnstile} />
        )}

        <button
          type="submit"
          className={styles.submit}
          disabled={pendingEmail || pendingOAuth}
        >
          {pendingEmail ? (
            <Loader2 className={styles.spinner} aria-hidden="true" />
          ) : (
            <Mail size={16} strokeWidth={2} aria-hidden="true" />
          )}
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      {callbackError && (
        <div className={styles.alert} role="alert">
          Sign-in failed. Please try again.
        </div>
      )}
      {error && (
        <div className={styles.alert} role="alert">
          {error}
        </div>
      )}
      {errorAction === "resend" && (
        <button
          type="button"
          className={styles.resend}
          onClick={resendConfirmation}
          disabled={pendingEmail}
        >
          {pendingEmail ? (
            <Loader2 className={styles.spinner} aria-hidden="true" />
          ) : (
            <Send size={14} strokeWidth={2} aria-hidden="true" />
          )}
          Resend confirmation email
        </button>
      )}
      {message && (
        <div className={styles.alertSuccess} role="status">
          {message}
        </div>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={styles.googleMark}
      focusable="false"
    >
      <path
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.87h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.35Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.41 13.91a6 6 0 0 1 0-3.82V7.5H3.07a10 10 0 0 0 0 9l3.34-2.59Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.98c1.47 0 2.79.5 3.82 1.49l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.5l3.34 2.59C7.2 7.73 9.4 5.98 12 5.98Z"
        fill="#EA4335"
      />
    </svg>
  );
}
