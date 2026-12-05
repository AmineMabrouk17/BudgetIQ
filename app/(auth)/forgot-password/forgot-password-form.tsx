"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import styles from "../login/login-form.module.css";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "Could not send the reset email.");
        return;
      }
      setMessage(
        "If an account exists for that email, a password reset link is on its way. Check your inbox and spam."
      );
    } catch {
      setError("Could not send the reset email. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.card}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>Account recovery</p>
        <h1 className={styles.title}>Reset your password</h1>
        <p className={styles.sub}>
          Enter the email you use for BudgetIQ and we&rsquo;ll send a reset
          link.
        </p>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.field}>
          <span className={styles.label}>Email</span>
          <input
            className={styles.input}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </label>

        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className={styles.spinner} aria-hidden="true" />
          ) : (
            <Mail size={16} strokeWidth={2} aria-hidden="true" />
          )}
          Send reset link
        </button>
      </form>

      {error && (
        <div className={styles.alert} role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className={styles.alertSuccess} role="status">
          {message}
        </div>
      )}

      <p className="mt-4 text-center text-xs text-[#5f6974]">
        <Link href="/login" className="font-semibold text-[#2a34d6] underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
