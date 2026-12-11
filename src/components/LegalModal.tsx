import React from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  const isPrivacy = type === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="bg-[#141211] rounded-2xl border border-white/15 shadow-2xl w-full max-w-lg p-6 sm:p-7 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal dialog"
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#8C857E] hover:text-[#F5F3F0] hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2
          id="legal-modal-title"
          className="text-[19px] font-bold text-[#F5F3F0]"
        >
          {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
        </h2>

        <div className="mt-4 space-y-3 text-[13.5px] leading-[1.65] text-[#A8A19A]">
          {isPrivacy ? (
            <>
              <p>
                shkk ai processes the resume and job description you submit
                strictly to generate your tailored resume summary and cover
                letter.
              </p>
              <p>
                Your generated application history is stored privately in your
                browser session so you can preview, edit, and export PDFs at any
                time without exposing your documents publicly.
              </p>
              <p>
                You may delete individual application records from your history
                whenever you choose.
              </p>
            </>
          ) : (
            <>
              <p>
                shkk ai assists job seekers by drafting tailored resume
                summaries and cover letters grounded in the resume and job
                description you provide.
              </p>
              <p>
                You retain full ownership of your uploaded resumes, generated
                cover letters, and exported PDF files. Always review generated
                materials before submitting them to an employer.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[13px] font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
