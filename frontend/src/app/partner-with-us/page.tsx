import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, Store } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function PartnerWithUsPage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-10">
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-8 text-white shadow-lg md:flex-row md:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/20 px-3 py-1 text-xs font-bold text-brand-orange">
                <Store className="h-3.5 w-3.5" /> Business Partner Onboarding
              </span>
              <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Grow Your Local Food Business on MAHII.IN
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Built for restaurants, mess services, daily tiffin providers, hotels, bakeries,
                sweet shops, and cloud kitchens. Every business undergoes admin verification before
                going live.
              </p>
              <div className="mt-6">
                <Link href="/register?role=business_partner">
                  <Button className="rounded-full">Create Business Partner Account</Button>
                </Link>
              </div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 text-xs backdrop-blur md:w-72">
              <p className="flex items-center gap-2 font-bold text-amber-300">
                <ShieldCheck className="h-4 w-4" /> Trust &amp; Verification Gate
              </p>
              <p className="mt-2 leading-relaxed text-slate-200">
                Submit shop details and applicable FSSAI/GST records in the Partner Portal for
                admin approval.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              'Daily mess & tiffin menu controls',
              'Instant Veg / Non-Veg / Jain / Vegan tags & sold-out toggles',
              'Incoming order accept / reject workflow',
              'Transparent INR payout & commission records',
            ].map((feature) => (
              <Card key={feature} className="rounded-3xl">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <p className="mt-3 text-sm font-bold text-[#132247] dark:text-white">{feature}</p>
              </Card>
            ))}
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
