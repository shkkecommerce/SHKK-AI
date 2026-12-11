import React from 'react';
import {
  PenLine,
  Sparkles,
  FileText,
  FileCheck2,
  Mail,
  History,
} from 'lucide-react';

interface FeatureItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: PenLine,
    title: 'Personalized Cover Letters',
    description:
      "Letters written around the role's requirements and your real experience.",
  },
  {
    icon: Sparkles,
    title: 'Professional Resume Summaries',
    description:
      'A concise, role-specific summary you can drop into your resume.',
  },
  {
    icon: FileText,
    title: 'PDF and TXT Resume Support',
    description: 'Upload the resume you already have — PDF or plain text.',
  },
  {
    icon: FileCheck2,
    title: 'Professional PDF Generation',
    description: 'Your documents formatted into a clean, ready-to-send PDF.',
  },
  {
    icon: Mail,
    title: 'Automatic Email Delivery',
    description: 'The finished PDF is prepared for the email address you choose.',
  },
  {
    icon: History,
    title: 'Secure Application History',
    description: 'Every application is stored privately in your account.',
  },
];

interface FeaturesSectionProps {
  onOpenStudio: (featureTitle: string) => void;
}

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({
  onOpenStudio,
}) => {
  return (
    <section id="features" className="bg-[#0D0B0A] py-20 sm:py-24">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div>
          <p className="text-[12.5px] font-semibold text-[#E2A06B]">Features</p>
          <h2 className="mt-2.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.18] text-[#F5F3F0] max-w-md text-balance">
            Everything you need for a stronger application
          </h2>
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-[#141211] overflow-hidden grid grid-cols-1 md:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            const isTopRow = index < 3;
            const isRightBorder = index % 3 !== 2;

            return (
              <button
                key={feature.title}
                type="button"
                onClick={() => onOpenStudio(feature.title)}
                className={`text-left p-7 sm:p-8 hover:bg-white/[0.03] transition-colors cursor-pointer group ${
                  isTopRow
                    ? 'border-b border-white/10'
                    : 'border-b md:border-b-0 border-white/10 last:border-b-0'
                } ${isRightBorder ? 'md:border-r md:border-white/10' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] text-[#E2A06B] group-hover:text-[#F5F3F0] transition-colors" />
                <h3 className="mt-4 text-[14.5px] font-semibold text-[#F5F3F0]">
                  {feature.title}
                </h3>
                <p className="mt-2 text-[13px] leading-[1.6] text-[#A8A19A]">
                  {feature.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
