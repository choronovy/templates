'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useToast } from '@/components/ui/ToastProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mendaftarkan akun.');
        setSubmitting(false);
        return;
      }

      showToast('Akun berhasil dibuat, mengarahkan ke dashboard...');
      router.push('/dashboard');
      router.refresh();
    } catch (_) {
      setErrorMsg('Tidak dapat terhubung ke server.');
      setSubmitting(false);
    }
  }

  return (
    <main className="login-split">
      <aside className="login-visual-pane sky-art" aria-label="Daftar chronovyr IG-Bot">
        <div className="sky" aria-hidden="true">
          <span className="sky-sun" />
          {[0, 1, 2, 3, 4].map((idx) => (
            <svg key={idx} className="sky-c" viewBox="0 -10 124 66">
              <path d="M22 46h76a16 16 0 0 0 2-32 24 24 0 0 0-46-6A18 18 0 0 0 22 46z" />
            </svg>
          ))}
        </div>
        <div className="auth-ground" aria-hidden="true" />

        <div className="login-visual-top">
          <div className="login-visual-brand">
            <div className="auth-logo-chip">
              <img className="login-visual-logo-img" src="/assets/img/logo-c.png" alt="" />
            </div>
            <span>chronovyr</span>
          </div>
        </div>

        <div className="login-visual-main">
          <span className="login-visual-eyebrow">Isolasi Data Per Akun</span>
          <h2 className="login-visual-title">Buat workspace pribadi untuk akun Instagram bisnis Anda.</h2>
          <p className="login-visual-desc">
            Setiap pengguna memiliki isolasi data penuh atas akun Instagram, aturan balasan, percakapan, dan log
            aktivitas.
          </p>
        </div>

        <div className="login-visual-foot">
          <span>chronovyr &bull; Enkripsi Token AES-256-GCM</span>
        </div>
      </aside>

      <section className="login-form-pane" aria-label="Registrasi Pengguna">
        <ThemeToggle className="login-theme-toggle" />

        <div className="login-form-inner">
          <header className="login-header">
            <div className="login-brand-mark">
              <img src="/assets/img/logo-c.png" alt="Logo chronovyr" />
            </div>
            <span className="login-brand-label">chronovyr &bull; Registrasi</span>
            <h1 className="login-title">Buat Akun Workspace</h1>
            <p className="login-sub">Password di-hash aman dengan bcrypt sebelum disimpan ke MySQL.</p>
          </header>

          {errorMsg && (
            <div
              role="alert"
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid rgba(244, 63, 94, 0.4)',
                background: 'rgba(244, 63, 94, 0.12)',
                color: 'var(--brand-rose)',
                fontSize: '0.82rem'
              }}
            >
              {errorMsg}
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="regName">
                Nama Lengkap
              </label>
              <div className="input-field-wrap">
                <i className="ri-user-line input-leading-icon" aria-hidden="true" />
                <input
                  id="regName"
                  className="form-input"
                  type="text"
                  placeholder="Nama Anda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regEmail">
                Email
              </label>
              <div className="input-field-wrap">
                <i className="ri-mail-line input-leading-icon" aria-hidden="true" />
                <input
                  id="regEmail"
                  className="form-input"
                  type="email"
                  placeholder="nama@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="regPass">
                Kata Sandi (min. 8 karakter)
              </label>
              <div className="input-field-wrap has-trailing">
                <i className="ri-lock-2-line input-leading-icon" aria-hidden="true" />
                <input
                  id="regPass"
                  className="form-input"
                  type={showPass ? 'text' : 'password'}
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  className="input-trailing-btn"
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  <i className={showPass ? 'ri-eye-off-line' : 'ri-eye-line'} aria-hidden="true" />
                </button>
              </div>
            </div>

            <button className="btn btn-primary login-submit-btn" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <i className="ri-loader-4-line spin-icon" aria-hidden="true" />
                  <span>Mendaftarkan akun...</span>
                </>
              ) : (
                <>
                  <span>Daftar &amp; Masuk</span>
                  <i className="ri-arrow-right-line" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <footer className="login-footer">
            <Link href="/login" className="login-back-link">
              <i className="ri-arrow-left-line" aria-hidden="true" />
              <span>Sudah punya akun? Masuk di sini</span>
            </Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
