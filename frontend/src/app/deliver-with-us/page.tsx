import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Truck } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { ScooterBannerIllustration } from '@/components/marketplace/ScooterBannerIllustration';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function DeliverWithUsPage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-10">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-8 text-white shadow-lg md:flex-row">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/20 px-3 py-1 text-xs font-bold text-brand-orange">
                <Truck className="h-3.5 w-3.5" /> Local Delivery Network
              </span>
              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Deliver With MAHII.IN
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Join our city pilot delivery network with verified KYC onboarding, simple duty
                online/offline switching, and transparent INR payout tracking.
              </p>
              <div className="mt-6">
                <Link href="/register?role=delivery_partner">
                  <Button className="rounded-full">Register as Delivery Partner</Button>
                </Link>
              </div>
            </div>
            <ScooterBannerIllustration />
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              'Identity & vehicle verification workflow',
              'Simple Online / Offline duty availability toggle',
              'Privacy-conscious pickup & customer drop details',
              'Clear INR earnings summary & payout history',
            ].map((item) => (
              <Card key={item} className="rounded-3xl">
                <CheckCircle2 className="h-6 w-6 text-brand-orange" />
                <p className="mt-3 text-sm font-bold text-[#132247] dark:text-white">{item}</p>
              </Card>
            ))}
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
