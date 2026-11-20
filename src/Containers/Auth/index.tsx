"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, ArrowRight } from "lucide-react";
import { useLoginMutation } from "@/Stores/api/auth/useLoginMutation";
import "./auth.css";

export default function AuthContainer({
  mode,
}: {
  mode: "login" | "register";
}) {
  const router = useRouter();
  const mutation = useLoginMutation(mode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [validation, setValidation] = useState("");
  const register = mode === "register";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation("");
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(username.trim())) {
      setValidation("Username must be 3–32 letters, numbers, or underscores.");
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setValidation("Password must contain 8–128 characters.");
      return;
    }
    if (register && confirmation !== password) {
      setValidation("Passwords do not match.");
      return;
    }
    try {
      await mutation.mutateAsync({ username, password });
      router.replace("/dashboard");
      router.refresh();
    } catch {
      /* Error is rendered by the form. */
    }
  }
  return (
    <main className="auth-page">
      <div className="auth-ornament" aria-hidden="true">
        ✦
      </div>
      <section className="auth-card">
        <Link className="auth-brand" href="/login">
          <Shield size={32} />
          <span>
            Silverbranch<small>GUILD CHRONICLES</small>
          </span>
        </Link>
        <p className="auth-eyebrow">GUILDMASTER’S DESK</p>
        <h1>{register ? "Begin your journey." : "Welcome back."}</h1>
        <p className="auth-intro">
          {register
            ? "Create an account to build and manage your adventurers’ guild."
            : "Sign in to continue your guild’s journey."}
        </p>
        <form onSubmit={submit} noValidate>
          <label>
            Username
            <input
              required
              minLength={3}
              maxLength={32}
              pattern="[a-zA-Z0-9_]+"
              autoComplete="username"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Username"
            />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              minLength={8}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
            />
          </label>
          {register ? (
            <label>
              {" "}
              Confirm password{" "}
              <input
                required
                type="password"
                minLength={8}
                autoComplete="new-password"
                name="confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </label>
          ) : null}
          {validation || mutation.error ? (
            <p className="auth-error" role="alert">
              {validation || mutation.error?.message}
            </p>
          ) : null}
          <button disabled={mutation.isPending} type="submit">
            {mutation.isPending
              ? "Processing…"
              : register
                ? "Register & start playing"
                : "Sign in to your guild"}
            <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {register ? "Already have an account?" : "New here?"}{" "}
          <Link href={register ? "/login" : "/register"}>
            {register ? "Sign in" : "Register now"}
          </Link>
        </p>
      </section>
      <p className="auth-footer">Valenwood · Kingdom of Valencia</p>
    </main>
  );
}
