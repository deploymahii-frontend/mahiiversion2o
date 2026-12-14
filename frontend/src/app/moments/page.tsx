'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { MahiiMomentsFeed } from '@/components/moments/MahiiMomentsFeed';

export default function MahiiMomentsPage() {
  return (
    <div className="min-h-screen pb-8">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-4 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-8">
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#132247] hover:text-brand-orange dark:text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Home
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-orange to-pink-500 px-3 py-1 text-[11px] font-extrabold text-white shadow-sm">
                <Camera className="h-3.5 w-3.5" /> Food Community Feed
              </span>
            </div>

            <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-6 text-white shadow-md">
              <h1 className="text-2xl font-extrabold sm:text-3xl">Mahii Moment</h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Upload food photos from your favourite hotels, mess &amp; local stalls. Like and
                comment with fellow food lovers on MAHII.IN.
              </p>
            </div>

            <MahiiMomentsFeed variant="full" />
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
