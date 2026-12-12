import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, PhoneCall, UserCheck } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function ContactPage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-10">
          <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-8 text-white shadow-lg">
            <span className="inline-block rounded-full bg-brand-orange/20 px-3 py-1 text-xs font-bold text-brand-orange">
              Contact MAHII.IN
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Connect With Mahii Hyperlocal Technologies
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Reach out for customer support, shop onboarding, delivery partnerships, or company
              inquiries in Kolhapur and across Maharashtra.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <Card className="rounded-3xl">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange dark:bg-orange-950/40">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-[#132247] dark:text-white">
                Office Address
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                KIT Kolhapur, Maharashtra 416234, India
              </p>
            </Card>

            <Card className="rounded-3xl">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange dark:bg-orange-950/40">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-[#132247] dark:text-white">
                Phone Support
              </h2>
              <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <a href="tel:+917757096119" className="hover:text-brand-orange">
                  +91 7757096119
                </a>
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                920179770
              </p>
            </Card>

            <Card className="rounded-3xl">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange dark:bg-orange-950/40">
                <Mail className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-extrabold text-[#132247] dark:text-white">
                Email Address
              </h2>
              <p className="mt-2 text-sm">
                <a
                  href="mailto:supportmahii@gmail.com"
                  className="font-bold text-brand-orange hover:underline"
                >
                  supportmahii@gmail.com
                </a>
              </p>
              <p className="mt-1 text-xs text-slate-500">Customer, merchant &amp; partner support</p>
            </Card>
          </div>

          {/* Leadership Reference */}
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card className="rounded-3xl">
              <Badge tone="navy">Leadership</Badge>
              <h2 className="mt-3 text-lg font-extrabold text-[#132247] dark:text-white">
                Founder &amp; Executive Team
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-brand-orange" />
                  <span>
                    <strong>Om Jaunjal</strong> — Founder &amp; Chief Executive Officer (CEO)
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-brand-orange" />
                  <span>
                    <strong>Ayush Mane</strong> — Co-Founder &amp; Chief Technology Officer (CTO)
                  </span>
                </div>
              </div>
            </Card>

            <Card className="rounded-3xl">
              <Badge tone="orange">Onboarding</Badge>
              <h2 className="mt-3 text-lg font-extrabold text-[#132247] dark:text-white">
                Partner With MAHII.IN
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Want to register your shop, mess, tiffin service, bakery, or join as a delivery
                captain? Start directly in the portal.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/partner-with-us">
                  <Button size="sm" className="rounded-full">
                    Business Partner
                  </Button>
                </Link>
                <Link href="/deliver-with-us">
                  <Button size="sm" variant="outline" className="rounded-full">
                    Delivery Captain
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
