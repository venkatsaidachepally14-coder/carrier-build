import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AuthUser, NavPage } from '../types.ts';

interface NavbarProps {
  activePage: NavPage;
  user: AuthUser | null;
  onNavigate: (page: NavPage) => void;
  onOpenAuth: () => void;
}

const LINKS: { id: NavPage; label: string }[] = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'discover', label: 'Discover' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'chatbot', label: 'AI Chatbot' },
  { id: 'dashboard', label: 'Dashboard' },
];

export function Navbar({ activePage, user, onNavigate, onOpenAuth }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Clean single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="text-xl font-bold tracking-tight bg-gradient-to-r from-violet-700 to-blue-600 bg-clip-text text-transparent whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          CareerAI
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {LINKS.map((link) => {
            const active = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`transition-colors whitespace-nowrap shrink-0 underline-offset-8 ${
                  active
                    ? 'font-semibold text-violet-700 underline decoration-2 decoration-violet-600'
                    : 'hover:text-slate-950 hover:underline'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="hidden sm:inline-flex items-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
          >
            {user ? user.name : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden space-y-2">
          {LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                onNavigate(link.id);
                setMobileOpen(false);
              }}
              className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                activePage === link.id
                  ? 'bg-violet-50 text-violet-700 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onOpenAuth();
              setMobileOpen(false);
            }}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            {user ? `Account (${user.name})` : 'Sign In / Register'}
          </button>
        </div>
      )}
    </header>
  );
}
