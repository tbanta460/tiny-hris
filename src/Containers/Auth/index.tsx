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
    if (register && confirmation !== password) {
      setValidation("Konfirmasi password belum cocok.");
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
        <p className="auth-eyebrow">MEJA GUILDMASTER</p>
        <h1>{register ? "Mulai kisahmu." : "Selamat kembali."}</h1>
        <p className="auth-intro">
          {register
            ? "Daftarkan akun untuk membangun dan mengelola guild petualangmu."
            : "Masuk untuk melanjutkan perjalanan guildmu."}
        </p>
        <form onSubmit={submit}>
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
              placeholder="Nama akun"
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
              placeholder="Minimal 8 karakter"
            />
          </label>
          {register ? (
            <label>
              Konfirmasi password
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
              ? "Memproses…"
              : register
                ? "Daftar & mulai bermain"
                : "Masuk ke guild"}
            <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link href={register ? "/login" : "/register"}>
            {register ? "Masuk" : "Daftar sekarang"}
          </Link>
        </p>
      </section>
      <p className="auth-footer">Valenwood · Kerajaan Valencia</p>
    </main>
  );
}
