"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import styles from "./login.module.css";
import Link from "next/link";
import Image from "next/image";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "Akses ditolak. Akun Anda tidak diizinkan masuk.",
  OAuthCallbackError: "Gagal memverifikasi login Google. Silakan coba lagi.",
  CallbackRouteError: "Terjadi kesalahan saat memproses callback login Google. Silakan coba lagi.",
  Configuration: "Konfigurasi autentikasi bermasalah. Hubungi administrator.",
  OAuthSignin: "Gagal memulai login Google. Silakan coba lagi.",
};

interface LoginFormProps {
  error?: string;
}

export default function LoginForm({ error }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const errorMessage = error
    ? `${AUTH_ERROR_MESSAGES[error] ?? "Gagal masuk dengan akun Google. Silakan coba lagi."} (Kode: ${error})`
    : null;

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    await signIn("google", { callbackUrl: "/login" });
  };

  return (
    <div className={styles.container}>
      <div className={`${styles.loginCard} animate-fade-in`}>
        <Link href="/" className={styles.backLink}>
          ← Kembali
        </Link>
        <div className={styles.header}>
          <Image 
            src="https://splytgbmvhobfvyidovq.supabase.co/storage/v1/object/public/voting-duta/logo_duta_kampus.jpeg" 
            alt="Logo Duta" 
            width={80}
            height={80}
            style={{ borderRadius: "50%", objectFit: "cover", margin: "0 auto 20px", display: "block", border: "2px solid var(--color-accent)", padding: "2px", background: "white" }}
          />
          <h1 className={styles.title}>Masuk</h1>
          <p className={styles.subtitle}>
            Gunakan akun Google Anda
          </p>
        </div>

        <div className={styles.content}>
          {errorMessage && (
            <div className={styles.errorMessage} style={{ marginBottom: "20px" }}>
              {errorMessage}
            </div>
          )}

          <button
            className={styles.googleButton}
            onClick={handleGoogleLogin}
            disabled={isLoading}
          >
            <svg className={styles.googleIcon} viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {isLoading ? "Memproses..." : "Sign in with Google"}
          </button>
        </div>
      </div>
    </div>
  );
}
