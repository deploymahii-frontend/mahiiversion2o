import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, PhoneCall, ShieldCheck, Store, Truck, UserCheck, Utensils } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const LEADERSHIP_TEAM = [
  {
    name: 'Om Jaunjal',
    role: 'Founder & Chief Executive Officer (CEO)',
    initials: 'OJ',
    focus: 'Company vision, hyperlocal merchant partnerships, and Kolhapur-to-India expansion.',
  },
  {
    name: 'Ayush Mane',
    role: 'Co-Founder & Chief Technology Officer (CTO)',
    initials: 'AM',
    focus: 'Platform engineering, multi-portal architecture, security, and scalable marketplace systems.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen pb-6">
      <Navbar />
      <div className="mx-auto mt-4 max-w-[1440px] space-y-4 px-2 sm:px-4 lg:px-6">
        <main className="rounded-3xl border border-slate-200/80 bg-[#F8FAFD] p-5 shadow-xl dark:border-slate-800 dark:bg-[#0B1120] sm:p-10">
          <div className="rounded-3xl bg-gradient-to-r from-[#132247] via-[#1B2F63] to-[#101828] p-8 text-white shadow-lg">
            <span className="inline-block rounded-full bg-brand-orange/20 px-3 py-1 text-xs font-bold text-brand-orange">
              About Mahii Hyperlocal Technologies
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Kolhapur&apos;s Hyperlocal Marketplace — Expanding Across India
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              MAHII.IN (&ldquo;Apna Local Food Marketplace&rdquo;) connects residents with trusted
              local shops, authentic food joints, restaurants &amp; messes, organic groceries,
              sweets &amp; bakeries, fresh dairy, and daily local services.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/explore">
                <Button className="rounded-full">Explore Local Food</Button>
              </Link>
              <Link href="/contact">
                <Button variant="outline" className="rounded-full border-white/30 text-white hover:bg-white/10">
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <Card className="rounded-3xl">
              <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                Mission &amp; Core Objectives
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <strong>Support Local Shop Owners:</strong> Equipping traditional shop owners with
                  digital tools to manage orders and inventory without heavy commission margins.
                </li>
                <li>
                  <strong>Hyperlocal Speed:</strong> Fast, direct deliveries from neighbourhood hubs
                  including KIT College, Kolhapur and surrounding city zones.
                </li>
                <li>
                  <strong>Authentic Experiences:</strong> Highlighting regional staples such as
                  Kolhapuri Misal joints, daily messes, and community-driven commerce.
                </li>
              </ul>
            </Card>
            <Card className="rounded-3xl">
              <h2 className="text-lg font-extrabold text-[#132247] dark:text-white">
                Headquarters &amp; Direct Support
              </h2>
              <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                  <span>
                    <strong>Address:</strong> KIT Kolhapur, Maharashtra 416234, India
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <PhoneCall className="h-4 w-4 shrink-0 text-brand-orange" />
                  <span>
                    <strong>Phone:</strong> +91 7757096119 / 920179770
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-brand-orange" />
                  <span>
                    <strong>Email:</strong>{' '}
                    <a
                      href="mailto:supportmahii@gmail.com"
                      className="font-semibold text-brand-orange hover:underline"
                    >
                      supportmahii@gmail.com
                    </a>
                  </span>
                </p>
              </div>
            </Card>
          </div>

          {/* Founder & Leadership Team */}
          <div className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge tone="orange">Leadership Team</Badge>
                <h2 className="mt-2 text-2xl font-extrabold text-[#132247] dark:text-white">
                  Founder &amp; Co-Founder Details
                </h2>
              </div>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-2">
              {LEADERSHIP_TEAM.map((leader) => (
                <Card key={leader.name} className="rounded-3xl">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#132247] to-brand-orange text-lg font-extrabold text-white shadow">
                      {leader.initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold text-[#132247] dark:text-white">
                          {leader.name}
                        </h3>
                        <UserCheck className="h-4 w-4 text-emerald-600" />
                      </div>
                      <p className="text-xs font-bold text-brand-orange">{leader.role}</p>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {leader.focus}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Customers', desc: 'Nearby discovery, cart & live tracking', icon: Utensils },
              { title: 'Business Partners', desc: 'Daily menus, stock & revenue reports', icon: Store },
              { title: 'Delivery Partners', desc: 'Verified KYC & clear INR payouts', icon: Truck },
              { title: 'Company Admin', desc: 'Approvals, policies & audit trails', icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl bg-[#132247] p-5 text-white shadow-md dark:bg-[#0D1733]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-orange/20 text-brand-orange">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-bold">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-300">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </main>
        <Footer framed={false} />
      </div>
    </div>
  );
}
