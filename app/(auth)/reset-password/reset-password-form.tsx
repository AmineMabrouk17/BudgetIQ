"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Lock } from "lucide-react";
import styles from "../login/login-form.module.css";

export default function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "Could not update the password.");
        return;
      }
      setMessage("Your password has been updated. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Could not update the password. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.card}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>Account recovery</p>
        <h1 className={styles.title}>Choose a new password</h1>
        <p className={styles.sub}>
          Use at least 12 characters. A longer, unique password is best.
        </p>
      </header>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.field}>
          <span className={styles.label}>New password</span>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Confirm password</span>
          <input
            className={styles.input}
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
          />
        </label>

        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className={styles.spinner} aria-hidden="true" />
          ) : (
            <Lock size={16} strokeWidth={2} aria-hidden="true" />
          )}
          Update password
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
