'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const links = [
  { label: 'Features', href: '#features' },
  { label: 'AI', href: '#ai' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Customers', href: '#reviews' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center pt-3 px-4">
      <nav
        className={`flex items-center justify-between transition-all duration-300 ${
          scrolled
            ? 'bg-bg/70 backdrop-blur-xl border border-line shadow-2xl shadow-black/40'
            : 'bg-bg/30 backdrop-blur-md border border-line/50'
        } rounded-full pl-5 pr-2 py-2 w-full max-w-5xl`}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 pr-4">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-bg font-extrabold text-xs tracking-tight">
            CM
          </span>
          <span className="text-[17px] font-semibold text-fg tracking-tight">
            CareMango
          </span>
        </Link>

        {/* Desktop nav */}
        <ul className="hidden md:flex items-center gap-1">
          {links.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                className="px-3 py-1.5 text-[13px] font-medium text-fg-muted hover:text-fg transition-colors rounded-full"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        {/* CTAs */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            href="/login"
            className="px-3 py-1.5 text-[13px] font-medium text-fg-muted hover:text-fg transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center gap-1.5 rounded-full bg-fg text-bg px-4 py-2 text-[13px] font-semibold hover:bg-emerald-300 transition-colors"
          >
            Start free
            <span className="text-bg/60">→</span>
          </Link>
        </div>

        {/* Mobile */}
        <button
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          className="md:hidden flex h-9 w-9 items-center justify-center rounded-full bg-fg text-bg text-base font-bold"
        >
          {open ? '×' : '☰'}
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden absolute top-16 inset-x-4 bg-bg-elev border border-line rounded-2xl p-4 shadow-2xl">
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              onClick={() => setOpen(false)}
              className="block py-3 text-base font-medium text-fg"
            >
              {label}
            </a>
          ))}
          <div className="pt-3 mt-3 border-t border-line flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="w-full text-center py-2.5 text-sm font-medium text-fg-muted border border-line rounded-full"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              className="w-full text-center py-2.5 text-sm font-semibold bg-fg text-bg rounded-full"
            >
              Start free →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
