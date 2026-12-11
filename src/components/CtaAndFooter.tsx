import React from 'react';
import { BrandMark } from './BrandMark';

interface CtaAndFooterProps {
  onOpenStudio: (featureTitle?: string) => void;
  onNavigateFeatures: () => void;
  onOpenLogin: () => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
}

export const CtaAndFooter: React.FC<CtaAndFooterProps> = ({
  onOpenStudio,
  onNavigateFeatures,
  onOpenLogin,
  onOpenLegal,
}) => {
  return (
    <div className="bg-[#0D0B0A]">
      {/* Elevated Obsidian CTA Banner */}
      <section className="pt-16 pb-16 sm:pt-20 sm:pb-20">
        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="obsidian-glow-bg rounded-3xl border border-white/12 px-6 py-14 sm:px-12 sm:py-20 text-center shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
            <h2 className="text-[26px] sm:text-[36px] font-bold tracking-[-0.02em] text-[#F5F3F0] text-balance">
              Make Your Next Application Count.
            </h2>
            <p className="mt-3.5 text-[14px] sm:text-[15px] leading-relaxed text-[#A8A19A] max-w-md mx-auto">
              Start with the resume you already have. Your first application takes
              just a couple of minutes.
            </p>
            <div className="mt-8">
              <button
                type="button"
                onClick={() => onOpenStudio('Create Your Application')}
                className="bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13.5px] font-semibold px-6 py-3 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Create Your Application
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0A0807]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-6">
            <BrandMark />
            <p className="mt-4 text-[13px] leading-[1.65] text-[#A8A19A] max-w-xs">
              shkk ai turns your existing resume and a job description into a
              tailored cover letter, a professional resume summary and a polished
              PDF.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[12.5px] font-semibold text-[#F5F3F0]">Product</h3>
            <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#A8A19A]">
              <li>
                <button
                  type="button"
                  onClick={onNavigateFeatures}
                  className="hover:text-[#F5F3F0] transition-colors cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="hover:text-[#F5F3F0] transition-colors cursor-pointer"
                >
                  Login
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[12.5px] font-semibold text-[#F5F3F0]">Legal</h3>
            <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#A8A19A]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-[#F5F3F0] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-[#F5F3F0] transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-6 text-center text-[12px] text-[#7C756E]">
          © 2026 shkk ai. All rights reserved.
        </div>
      </footer>
    </div>
  );
};
