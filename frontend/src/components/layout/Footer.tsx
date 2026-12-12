import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

export function Footer({ framed = true }: { framed?: boolean }) {
  const inner = (
    <footer className="overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-[#132247] via-[#0F1B3A] to-[#0B132B] text-slate-300 shadow-xl">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <span className="block text-lg font-extrabold text-white">
                MAHII<span className="text-brand-orange">.IN</span>
              </span>
              <span className="block text-[11px] font-medium text-amber-300/90">
                Mahii Hyperlocal Technologies
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-300">
            Kolhapur&apos;s hyperlocal marketplace connecting residents with trusted local shops,
            authentic food joints, restaurants &amp; messes, organic groceries, sweets, dairy, and
            daily local services.
          </p>
          <div className="mt-4 space-y-2 text-[11px] text-slate-300">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-orange" />
              <span>KIT Kolhapur, Maharashtra 416234, India</span>
            </div>
            <div className="flex items-center gap-2">
              <PhoneCall className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>+91 7757096119 / 920179770</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
              <a href="mailto:supportmahii@gmail.com" className="hover:text-brand-orange">
                supportmahii@gmail.com
              </a>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Top Categories
          </h3>
          <ul className="mt-4 space-y-2.5 text-xs font-medium">
            <li>
              <Link href="/" className="hover:text-brand-orange transition-colors">
                Home Marketplace
              </Link>
            </li>
            <li>
              <Link href="/explore" className="hover:text-brand-orange transition-colors">
                Restaurants &amp; Messes
              </Link>
            </li>
            <li>
              <Link href="/explore?category=sweets" className="hover:text-brand-orange transition-colors">
                Sweets &amp; Bakeries
              </Link>
            </li>
            <li>
              <Link href="/explore?category=cafe" className="hover:text-brand-orange transition-colors">
                Organic Groceries, Dairy &amp; Cafes
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Partner With Mahii
          </h3>
          <ul className="mt-4 space-y-2.5 text-xs font-medium">
            <li>
              <Link href="/customer" className="hover:text-brand-orange transition-colors">
                Customer Portal
              </Link>
            </li>
            <li>
              <Link href="/partner" className="hover:text-brand-orange transition-colors">
                Shop Owner Login Portal
              </Link>
            </li>
            <li>
              <Link href="/delivery" className="hover:text-brand-orange transition-colors">
                Partner as Delivery Captain
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-brand-orange transition-colors">
                Admin Portal Access
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Company &amp; Leadership
          </h3>
          <ul className="mt-4 space-y-2.5 text-xs font-medium">
            <li>
              <Link href="/about" className="hover:text-brand-orange transition-colors">
                About Mahii &amp; Founders
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-brand-orange transition-colors">
                Contact &amp; Support
              </Link>
            </li>
            <li>
              <Link href="/partner-with-us" className="hover:text-brand-orange transition-colors">
                Register Your Shop / Store
              </Link>
            </li>
            <li>
              <Link href="/deliver-with-us" className="hover:text-brand-orange transition-colors">
                Join Delivery Network
              </Link>
            </li>
            <li className="inline-flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin-verified partner gate
            </li>
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/20 px-6 py-4 text-[11px] text-slate-400 sm:px-8">
        <span>
          © {new Date().getFullYear()} Mahii Hyperlocal Technologies · https://www.mahii.in ·
          Kolhapur, India
        </span>
        <span>
          Founded by Om Jaunjal (CEO) &amp; Ayush Mane (CTO)
        </span>
      </div>
    </footer>
  );

  if (!framed) return inner;

  return <div className="mx-auto mt-4 max-w-[1440px]">{inner}</div>;
}
