'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MapPin, Menu, Moon, Sun, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { getDefaultPortalPath, useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/Button';

const PILOT_CITIES = ['Kolhapur (Hub)', 'Pune (Planned)', 'Mumbai (Planned)', 'Nagpur (Planned)'];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [city, setCity] = useState(PILOT_CITIES[0]);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="mx-auto w-full max-w-[1440px] px-2 pt-2 sm:px-4 sm:pt-4 lg:px-6">
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0B1739]/95 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-[#132247] dark:text-white">
                MAHII<span className="text-brand-orange">.IN</span>
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                Apna Local Food Marketplace
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFD] px-3 py-1.5 text-xs font-semibold text-[#132247] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 md:flex">
            <MapPin className="h-3.5 w-3.5 text-brand-orange" />
            <select
              aria-label="Select city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="bg-transparent focus:outline-none"
            >
              {PILOT_CITIES.map((c) => (
                <option key={c} value={c} className="text-slate-900">
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="hidden items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-200 lg:flex">
          {[
            { href: '/', label: 'Home' },
            { href: '/explore', label: 'Explore' },
            { href: '/moments', label: 'Mahii Moment' },
            { href: '/about', label: 'About' },
            { href: '/contact', label: 'Contact Us' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 transition hover:bg-[#132247] hover:text-white dark:hover:bg-brand-orange"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-full border border-slate-200 bg-[#F8FAFD] p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href={getDefaultPortalPath(user.role)}>
                <Button size="sm" className="rounded-full bg-[#132247] hover:bg-brand-orange">
                  Open Portal
                </Button>
              </Link>
              <Button size="sm" variant="outline" onClick={logout} className="rounded-full">
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login">
                <Button size="sm" variant="ghost" className="rounded-full">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="rounded-full">
                  Get Started
                </Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle mobile menu"
            className="rounded-full border border-slate-200 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-[#0B1739] lg:hidden">
          <div className="flex flex-col gap-2 text-sm font-semibold">
            <Link href="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              Home
            </Link>
            <Link href="/explore" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              Explore
            </Link>
            <Link href="/moments" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              Mahii Moment
            </Link>
            <Link href="/about" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              About
            </Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800">
              Contact Us
            </Link>
            <div className="mt-2 flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              {user ? (
                <>
                  <Link href={getDefaultPortalPath(user.role)} className="flex-1">
                    <Button className="w-full rounded-full" size="sm">
                      Open Portal
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={logout} className="rounded-full">
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" className="flex-1">
                    <Button className="w-full rounded-full" size="sm" variant="outline">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/register" className="flex-1">
                    <Button className="w-full rounded-full" size="sm">
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
