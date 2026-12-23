import Link from 'next/link';
import { cacheLife } from 'next/cache';

async function getCurrentYear() {
  'use cache';
  cacheLife('max');
  return new Date().getFullYear();
}

export async function MarketingFooter() {
  const year = await getCurrentYear();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-4">
        <div>
          <p className="text-lg font-bold text-[#172B3A]">Task 4 Cash</p>
          <p className="mt-2 text-sm text-slate-600">
            Post a task. Get it done. Get paid.
          </p>
          <p className="mt-4 text-xs text-slate-500">
            Lagos, Nigeria
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-[#172B3A]">Marketplace</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link href="/tasks" className="hover:text-[#087F5B]">Browse tasks</Link></li>
            <li><Link href="/categories" className="hover:text-[#087F5B]">Categories</Link></li>
            <li><Link href="/taskers" className="hover:text-[#087F5B]">Find taskers</Link></li>
            <li><Link href="/become-a-tasker" className="hover:text-[#087F5B]">Become a tasker</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-[#172B3A]">Company</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link href="/about" className="hover:text-[#087F5B]">About us</Link></li>
            <li><Link href="/how-it-works" className="hover:text-[#087F5B]">How it works</Link></li>
            <li><Link href="/trust-and-safety" className="hover:text-[#087F5B]">Trust & Safety</Link></li>
            <li><Link href="/contact" className="hover:text-[#087F5B]">Contact</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-[#172B3A]">Support</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link href="/help" className="hover:text-[#087F5B]">Help centre</Link></li>
            <li><Link href="/faqs" className="hover:text-[#087F5B]">FAQs</Link></li>
            <li><Link href="/terms" className="hover:text-[#087F5B]">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:text-[#087F5B]">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        © {year} Task 4 Cash. All rights reserved.
      </div>
    </footer>
  );
}
