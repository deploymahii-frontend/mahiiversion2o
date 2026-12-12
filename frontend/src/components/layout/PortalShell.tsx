'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { UserRole } from '@mahii/shared';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export interface PortalNavItem {
  label: string;
  href: string;
  badge?: string;
  active?: boolean;
}

interface PortalShellProps {
  portalTitle: string;
  portalSubtitle: string;
  allowedRoles: UserRole[];
  navItems: PortalNavItem[];
  variant?: 'clean' | 'obsidian';
  rightPanel?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  portalTitle,
  portalSubtitle,
  allowedRoles,
  navItems,
  variant = 'clean',
  rightPanel,
  children,
}: PortalShellProps) {
  const { user, isLoading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isObsidian = variant === 'obsidian';

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-brand-obsidian">
        <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Verifying MAHII.IN session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-brand-obsidian">
        <Card className="max-w-md text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-brand-orange dark:bg-orange-950/40">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-brand-navy dark:text-white">
            Sign in required for {portalTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {portalSubtitle}. Authenticate with an authorized MAHII.IN account to enter this
            workspace.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login">
              <Button>Sign In</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline">Create Account</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-brand-obsidian">
        <Card className="max-w-md text-center">
          <Badge tone="amber">Role Isolation Enforced</Badge>
          <h1 className="mt-3 text-xl font-bold text-brand-navy dark:text-white">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your signed-in role (<span className="font-semibold">{user.role}</span>) does not have
            permission to view {portalTitle}.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const shellBg = isObsidian
    ? 'bg-brand-obsidian text-slate-100'
    : 'bg-[#EAF0FA] text-slate-900 dark:bg-brand-obsidian dark:text-slate-100';

  const sidebarBg = isObsidian
    ? 'border-slate-800/80 bg-[#0B132B]'
    : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0B1739]';

  const headerBg = isObsidian
    ? 'border-slate-800/80 bg-[#0B132B]/90'
    : 'border-slate-200/80 bg-white/95 dark:border-slate-800 dark:bg-[#0B1739]/95';

  const SidebarContent = (
    <>
      <Link href="/" className="flex items-center gap-2.5">
        <BrandLogo size="sm" />
        <div>
          <span
            className={`block text-base font-extrabold ${
              isObsidian ? 'text-white' : 'text-brand-navy dark:text-white'
            }`}
          >
            MAHII<span className="text-brand-orange">.IN</span>
          </span>
          <span className="block text-[11px] text-slate-400">{portalTitle}</span>
        </div>
      </Link>

      <div
        className={`mt-5 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
          isObsidian
            ? 'border-slate-800 bg-slate-900/70 text-slate-300'
            : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span>Quick jump...</span>
      </div>

      <nav className="mt-5 flex-1 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              item.active
                ? isObsidian
                  ? 'bg-gradient-to-r from-brand-orange/25 to-indigo-500/15 text-white border border-brand-orange/30'
                  : 'bg-[#132247] text-white shadow-sm dark:bg-brand-orange'
                : isObsidian
                  ? 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isObsidian
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="mt-4 rounded-2xl border border-brand-orange/20 bg-gradient-to-br from-brand-orange/15 to-transparent p-3.5">
        <p className="text-xs font-bold text-brand-orange">MAHII.IN Pilot Ready</p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          Modular Scrum Build · INR (₹) · +91
        </p>
      </div>

      <div className="mt-4 border-t border-slate-200/80 pt-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-orange text-xs font-bold text-white">
            {user.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p
              className={`truncate text-sm font-semibold ${
                isObsidian ? 'text-white' : 'text-brand-navy dark:text-white'
              }`}
            >
              {user.fullName}
            </p>
            <p className="truncate text-xs text-slate-400">{user.email ?? user.phone}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={logout}
          className="mt-3 w-full justify-start"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>
    </>
  );

  return (
    <div className={`flex min-h-screen ${shellBg}`}>
      <aside className={`hidden w-64 shrink-0 flex-col border-r p-5 lg:flex ${sidebarBg}`}>
        {SidebarContent}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className={`relative z-10 flex w-72 flex-col border-r p-5 ${sidebarBg}`}>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400"
              aria-label="Close portal menu"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3.5 backdrop-blur sm:px-6 ${headerBg}`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open portal sidebar"
              className="rounded-lg border border-slate-200 p-2 dark:border-slate-700 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1
                className={`text-lg font-bold ${
                  isObsidian ? 'text-white' : 'text-brand-navy dark:text-white'
                }`}
              >
                {portalTitle}
              </h1>
              <p className="hidden text-xs text-slate-400 sm:block">{portalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge tone="orange">{user.role}</Badge>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <div className="flex flex-1 flex-col xl:flex-row">
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
          {rightPanel && (
            <aside className="w-full shrink-0 border-t border-slate-200/80 p-4 dark:border-slate-800 sm:p-6 xl:w-80 xl:border-l xl:border-t-0">
              {rightPanel}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
