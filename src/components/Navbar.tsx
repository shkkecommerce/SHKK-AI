import React, { useState } from 'react';
import { Menu, X, LogOut, FolderClock } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { UserAccount } from '../types';

interface NavbarProps {
  activeView: 'landing' | 'studio';
  user: UserAccount | null;
  historyCount: number;
  onNavigateLanding: (sectionId?: string) => void;
  onOpenStudio: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  user,
  historyCount,
  onNavigateLanding,
  onOpenStudio,
  onOpenLogin,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateLanding(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0807]/85 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <BrandMark onClick={() => handleNavClick('home')} />

        <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#A8A19A]">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className={`hover:text-[#F5F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'landing' ? 'text-[#F5F3F0]' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('features')}
            className="hover:text-[#F5F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('how-it-works')}
            className="hover:text-[#F5F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            How It Works
          </button>
          {historyCount > 0 && (
            <button
              type="button"
              onClick={onOpenStudio}
              className={`hover:text-[#F5F3F0] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                activeView === 'studio' ? 'text-[#F5F3F0] font-semibold' : ''
              }`}
            >
              <span>Workspace</span>
              <span className="text-[11px] text-[#E2A06B] tabular-nums">({historyCount})</span>
            </button>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#E2A06B] hover:text-[#F5F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderClock className="w-4 h-4" />
                <span className="max-w-[150px] truncate">{user.email}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                className="text-[13px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-[13.5px] font-medium text-[#D6D0C9] hover:text-[#F5F3F0] transition-colors px-2 py-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStudio}
            className="bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13px] font-semibold px-4 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
          >
            {activeView === 'studio' ? 'New Application' : 'Get Started'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden p-2 rounded-lg text-[#F5F3F0] hover:bg-white/10 transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#12100F] px-5 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium text-[#A8A19A]">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="text-left py-1.5 hover:text-[#F5F3F0] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('features')}
              className="text-left py-1.5 hover:text-[#F5F3F0] cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('how-it-works')}
              className="text-left py-1.5 hover:text-[#F5F3F0] cursor-pointer"
            >
              How It Works
            </button>
          </div>
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="text-sm font-medium text-[#A8A19A] hover:text-[#F5F3F0] cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenLogin();
                }}
                className="text-sm font-medium text-[#F5F3F0] cursor-pointer"
              >
                Login
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenStudio();
              }}
              className="bg-[#F5F3F0] text-[#0A0807] text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
