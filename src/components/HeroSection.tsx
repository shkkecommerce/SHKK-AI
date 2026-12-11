import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Lock } from 'lucide-react';
import { UploadedResumeFile } from '../types';
import { fileToBase64, readTextFile } from '../utils/pdf';
import { triggerWebhookEvent } from '../utils/webhook';

interface HeroSectionProps {
  previewEmail: string;
  previewJobDesc: string;
  previewFileName: string;
  previewFileSizeKb: number;
  onChangePreviewEmail: (val: string) => void;
  onChangePreviewJobDesc: (val: string) => void;
  onSelectPreviewFile: (file: UploadedResumeFile) => void;
  onLaunchStudio: (feature?: string) => void;
  onScrollToHowItWorks: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  previewEmail,
  previewJobDesc,
  previewFileName,
  previewFileSizeKb,
  onChangePreviewEmail,
  onChangePreviewJobDesc,
  onSelectPreviewFile,
  onLaunchStudio,
  onScrollToHowItWorks,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');
    if (!isPdf && !isTxt) return;

    const data = isPdf ? await fileToBase64(file) : await readTextFile(file);
    const uploaded: UploadedResumeFile = {
      fileName: file.name,
      fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
      mimeType: isPdf ? 'application/pdf' : 'text/plain',
      data,
    };
    onSelectPreviewFile(uploaded);
    setUploadNotice('Sending CV...');

    const result = await triggerWebhookEvent({
      event: 'cv_uploaded',
      feature: 'Hero CV Upload',
      section: 'hero',
      email: previewEmail,
      jobDescription: previewJobDesc,
      resumeFile: uploaded,
    });

    setUploadNotice(
      result.sent ? 'CV synced to workflow' : result.message
    );
  };

  return (
    <section
      id="home"
      className="obsidian-glow-bg pt-14 pb-20 sm:pt-20 sm:pb-28 border-b border-white/10"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-lg px-3 py-1 text-[11.5px] font-medium text-[#E2A06B]">
            <span>Smarter Applications. Better Opportunities.</span>
          </div>

          <h1 className="mt-6 text-[38px] sm:text-[48px] lg:text-[52px] font-bold tracking-[-0.025em] leading-[1.1] text-[#F5F3F0] text-balance">
            Your Next Career
            <br />
            Starts Here.
          </h1>

          <p className="mt-5 text-[15.5px] sm:text-[16.5px] leading-[1.65] text-[#A8A19A] max-w-[460px]">
            Create personalized cover letters and professional resume summaries
            tailored to your target job. Upload your resume, paste the job
            description, and let shkk ai handle the rest.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onLaunchStudio('Hero Get Started')}
              className="bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13.5px] font-semibold px-5 py-3 rounded-lg inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onScrollToHowItWorks}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-[#F5F3F0] text-[13.5px] font-medium px-5 py-3 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How It Works
            </button>
          </div>
        </div>

        {/* Right Interactive Preview Mockup Column */}
        <div className="lg:col-span-6 relative pb-10 sm:pb-8 lg:pl-4">
          <div className="bg-[#141211] rounded-2xl border border-white/12 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] p-5 sm:p-6">
            {/* Window Header */}
            <div className="flex items-center gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              </div>
              <span className="text-[11.5px] font-medium text-[#8C857E]">
                New Application
              </span>
            </div>

            {/* Interactive Fields */}
            <div className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="hero-email" className="sr-only">
                  Delivery Email
                </label>
                <input
                  id="hero-email"
                  type="email"
                  value={previewEmail}
                  onChange={(e) => onChangePreviewEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="hero-job" className="sr-only">
                  Job Description
                </label>
                <textarea
                  id="hero-job"
                  rows={3}
                  value={previewJobDesc}
                  onChange={(e) => onChangePreviewJobDesc(e.target.value)}
                  placeholder="Senior Product Designer — we're looking for someone to lead..."
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors resize-none leading-relaxed"
                />
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-lg border border-dashed border-white/20 bg-[#0E0C0B] hover:bg-white/[0.04] px-4 py-4 flex items-center justify-center gap-3 transition-colors cursor-pointer"
                >
                  <FileText className="w-5 h-5 text-[#E2A06B] shrink-0" />
                  <div className="text-left">
                    <div className="text-[12.5px] font-semibold text-[#F5F3F0] truncate max-w-[220px]">
                      {previewFileName}
                    </div>
                    <div className="text-[11px] text-[#8C857E] tabular-nums">
                      {previewFileName.toLowerCase().endsWith('.txt') ? 'TXT' : 'PDF'} · {previewFileSizeKb} KB
                      {uploadNotice ? ` · ${uploadNotice}` : ''}
                    </div>
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onLaunchStudio('Hero Generate Application')}
                className="w-full bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13px] font-semibold py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
              >
                Generate My Application
              </button>
            </div>
          </div>

          {/* Overlapping Ready Preview Card */}
          <div className="sm:absolute sm:-bottom-2 sm:-left-6 mt-4 sm:mt-0 w-full sm:w-[270px] bg-[#191614] rounded-xl border border-white/15 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.85)] p-4">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#4ADE80]">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span>Your Application Is Ready!</span>
            </div>

            <div className="mt-3 space-y-2" aria-hidden="true">
              <div className="h-2 rounded-full bg-white/10 w-full" />
              <div className="h-2 rounded-full bg-white/10 w-11/12" />
              <div className="h-2 rounded-full bg-white/10 w-4/5" />
            </div>

            <div className="mt-3.5 pt-2.5 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-[#9E9790]">
              <Lock className="w-3 h-3 text-[#8C857E] shrink-0" />
              <span>Stored privately · PDF ready</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
