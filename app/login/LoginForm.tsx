"use client";

import { useActionState, useState } from "react";
import { authenticate, type LoginState } from "@/app/login/actions";

const initialState: LoginState = {};

const demoAccounts = [
  {
    role: "Admin",
    email: "admin@hotel.com",
    password: "bpOpJ0dKImy3rwzqlCFhwWUJ",
  },
  {
    role: "Manager",
    email: "manager@hotel.com",
    password: "Uyv4rAn6f5vYXD2iDnGoRxzy",
  },
  {
    role: "Resepsionis",
    email: "resepsionis@hotel.com",
    password: "b40PFrJua36H0o3Gyev7G1SE",
  },
];

export function LoginForm() {
  const [state, formAction, pending] = useActionState(authenticate, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState("");

  return (
    <div className="login-form-wrap">
      <form action={formAction} className="login-form">
        <label htmlFor="email">
          Email
          <input
            autoComplete="username"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@hotel.com"
            required
            type="email"
            value={email}
          />
        </label>
        <label htmlFor="password">
          Password
          <input
            autoComplete="current-password"
            id="password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan password"
            required
            type="password"
            value={password}
          />
        </label>
      {state.error ? (
        <p aria-live="polite" className="login-error" role="alert">
          {state.error}
        </p>
      ) : null}
        <button className="login-submit" disabled={pending} type="submit">
          {pending ? "Memverifikasi..." : "Masuk ke Dashboard"}
        </button>
      </form>

      <div className="role-account-picker" aria-label="Daftar akun role">
        <p>Isi cepat akun demo</p>
        <div>
          {demoAccounts.map((account) => (
            <button
              className={selectedRole === account.role ? "selected" : ""}
              key={account.role}
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setSelectedRole(account.role);
              }}
              type="button"
            >
              <strong>{account.role}</strong>
              <span>{account.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
