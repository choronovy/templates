'use client';

import { useToast } from '@/components/ui/ToastProvider';

const THEME_KEY = 'viryo_portfolio_theme';

export function ThemeToggle({ className = '' }) {
  const { showToast } = useToast();

  function handleToggle() {
    const root = document.documentElement;
    const isLight = root.getAttribute('data-theme') === 'light';
    if (isLight) {
      root.removeAttribute('data-theme');
      try {
        localStorage.setItem(THEME_KEY, 'dark');
      } catch (_) {}
      showToast('Tema Gelap (Midnight Void) aktif', 'ri-moon-clear-line');
    } else {
      root.setAttribute('data-theme', 'light');
      try {
        localStorage.setItem(THEME_KEY, 'light');
      } catch (_) {}
      showToast('Tema Terang (Frost Alabaster) aktif', 'ri-sun-line');
    }
  }

  return (
    <button
      id="themeToggleBtn"
      className={`theme-toggle-btn ${className}`.trim()}
      type="button"
      aria-label="Ganti Tema"
      onClick={handleToggle}
    >
      <i className="ri-sun-line icon-sun" aria-hidden="true" />
      <i className="ri-moon-line icon-moon" aria-hidden="true" />
    </button>
  );
}
