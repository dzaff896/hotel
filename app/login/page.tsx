import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/app/login/LoginForm";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/hotel");

  return (
    <main className="login-page">
      <section aria-label="Login hotel" className="login-shell">
        <div className="login-art">
          <div className="login-brand">
            <span aria-hidden="true" className="login-brand-icon">
              <svg fill="none" viewBox="0 0 32 32">
                <path
                  d="M5 23V10m0 9h22v4M5 19h8v-6a4 4 0 0 0-8 0m8 6h14a4 4 0 0 1 4 4v-5a5 5 0 0 0-5-5h-5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.4"
                />
              </svg>
            </span>
            <span>
              Huss Huss Huss Hotel
              <small>Menginap nyaman, pelayanan sepenuh hati</small>
            </span>
          </div>
          <div className="login-art-copy">
            <span>Hotel Management</span>
            <h1>
              Selamat datang
              <br />
              <strong>kembali.</strong>
            </h1>
            <p>Masuk untuk mengelola kamar, tamu, dan operasional hotel Anda.</p>
          </div>
        </div>
        <div className="login-card">
          <p className="eyebrow">Area staf hotel</p>
          <h2>Masuk ke akun</h2>
          <p className="subtitle">Gunakan email dan password akun hotel Anda.</p>
          <LoginForm />
          <p className="login-note">
            Hak akses Admin, Manager, dan Resepsionis mengikuti role yang diberikan pada akun Anda.
          </p>
        </div>
      </section>
    </main>
  );
}
