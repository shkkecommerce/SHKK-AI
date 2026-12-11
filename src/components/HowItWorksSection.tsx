import React from 'react';
import { CloudUpload, ClipboardList, Sparkles, Download } from 'lucide-react';

interface StepItem {
  step: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

const STEPS: StepItem[] = [
  {
    step: 'Step 1',
    icon: CloudUpload,
    title: 'Upload Your Resume',
    description: 'Upload an existing PDF or TXT resume.',
  },
  {
    step: 'Step 2',
    icon: ClipboardList,
    title: 'Paste the Job Description',
    description: 'Provide the job description for the position you want to apply for.',
  },
  {
    step: 'Step 3',
    icon: Sparkles,
    title: 'Generate Your Application',
    description:
      'The automation analyzes your resume and creates personalized application documents.',
  },
  {
    step: 'Step 4',
    icon: Download,
    title: 'Download and Receive',
    description:
      'Preview, copy, download, and receive your professional PDF through email.',
  },
];

interface HowItWorksSectionProps {
  onOpenStudio: (stepTitle: string) => void;
}

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({
  onOpenStudio,
}) => {
  return (
    <section
      id="how-it-works"
      className="bg-[#0A0807] py-20 sm:py-24 border-y border-white/10"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div>
          <p className="text-[12.5px] font-semibold text-[#E2A06B]">How It Works</p>
          <h2 className="mt-2.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.02em] leading-[1.18] text-[#F5F3F0]">
            Four steps to a tailored application
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onOpenStudio(item.title)}
                className="text-left bg-[#141211] rounded-2xl border border-white/10 hover:border-white/20 hover:-translate-y-0.5 transition-all duration-200 p-6 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-lg bg-[#241811] border border-[#E2A06B]/20 text-[#E2A06B] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[12px] font-medium text-[#7C756E] tabular-nums">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="mt-6 text-[14.5px] font-semibold text-[#F5F3F0]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-[1.6] text-[#A8A19A]">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
