"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShieldCheck, Vote, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/candidates", label: "Candidates" },
  { href: "/election-info", label: "Election Information" },
  { href: "/vote", label: "Vote Now" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdminSignedIn, setIsAdminSignedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      setIsAdminSignedIn(Boolean(data.session));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdminSignedIn(Boolean(session));
    });

    return () => subscription.unsubscribe();
  }, []);

  const adminHref = isAdminSignedIn ? "/admin" : "/admin/login";
  const adminLabel = isAdminSignedIn ? "Admin Dashboard" : "Admin Login";

  return (
    <header className="sticky top-3 z-50 mx-auto w-full max-w-6xl px-3 sm:top-4 sm:px-4">
      <nav
        aria-label="Primary Navigation"
        className="rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 shadow-lg shadow-slate-900/5 backdrop-blur-md transition-all sm:px-4"
      >
        <div className="flex items-center justify-between gap-4">
          {/* College / Election Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-2 py-1 transition-colors hover:bg-slate-100/70"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <Vote className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                CampusVote
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                College Elections
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <div className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Right Admin Button & Mobile Toggle */}
          <div className="flex items-center gap-2">
            <Link
              href={adminHref}
              className="hidden items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-150 hover:bg-slate-800 md:inline-flex"
            >
              <ShieldCheck className="h-4 w-4 text-indigo-300" />
              {adminLabel}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="mt-3 border-t border-slate-100 pt-3 md:hidden">
            <div className="flex flex-col gap-1.5">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href={adminHref}
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                <ShieldCheck className="h-4 w-4 text-indigo-300" />
                {adminLabel}
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
