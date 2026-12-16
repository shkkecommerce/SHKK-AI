import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  History,
  Loader2,
  Mail,
  PenLine,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ApplicationRecord,
  GeneratedApplication,
  ToneOption,
  UploadedResumeFile,
  UserAccount,
} from '../types';
import {
  extractPdfText,
  fileToBase64,
  generateApplicationPdf,
  readTextFile,
} from '../utils/pdf';
import { extractN8nCvResponse, sendDirectToN8n } from '../utils/webhook';

const SAMPLE_RESUME = `John Smith
Senior Product Designer · New York, NY

Experience
Lead Product Designer, Northstar Cloud (2022–Present)
- Led end-to-end redesign of B2B workflow automation suite used by 48,000+ monthly active teams, increasing activation rate by 31%.
- Established multi-product design system with 60+ accessible React components, cutting design-to-engineering handoff time by 40%.
- Partnered with PM and engineering leads on user research, prototyping, and quarterly roadmap planning.

Product Designer, LedgerFlow (2019–2022)
- Designed invoicing and reconciliation flows for SMB finance teams, reducing support tickets by 24%.
- Conducted 50+ moderated usability sessions and translated findings into iterative product releases.

Skills
Product Strategy, Design Systems, Interaction Design, Figma, Prototyping, User Research, Accessibility (WCAG AA)`;

const SAMPLE_JOB_DESCRIPTION = `Senior Product Designer — We're looking for a systems-minded product designer to lead our core workspace experience. You will partner closely with product management and engineering to simplify complex B2B workflows, evolve our design system, and ship intuitive, accessible interfaces from discovery through launch.`;

const LANGUAGE_OPTIONS = [
  'English',
  'Bengali',
  'Spanish',
  'French',
  'German',
  'Arabic',
  'Hindi',
  'Portuguese',
];

interface ApplicationStudioProps {
  user: UserAccount | null;
  selectedFeature?: string | null;
  initialEmail: string;
  initialJobDescription: string;
  initialUploadedFile: UploadedResumeFile | null;
  history: ApplicationRecord[];
  onBackToLanding: () => void;
  onSaveRecord: (record: ApplicationRecord) => void;
  onDeleteRecord: (id: string) => void;
  onUpdateRecord: (record: ApplicationRecord) => void;
  onOpenLogin: () => void;
}

export const ApplicationStudio: React.FC<ApplicationStudioProps> = ({
  user,
  selectedFeature,
  initialEmail,
  initialJobDescription,
  initialUploadedFile,
  history,
  onBackToLanding,
  onSaveRecord,
  onDeleteRecord,
  onUpdateRecord,
  onOpenLogin,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || initialEmail || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [language, setLanguage] = useState('English');

  const [resumeMode, setResumeMode] = useState<'file' | 'text'>('file');
  const [uploadedFile, setUploadedFile] = useState<UploadedResumeFile | null>(
    initialUploadedFile
  );
  const [resumeText, setResumeText] = useState(
    initialUploadedFile?.extractedText ||
      (initialUploadedFile?.mimeType === 'text/plain'
        ? initialUploadedFile.data
        : '')
  );
  const [jobDescription, setJobDescription] = useState(
    initialJobDescription || ''
  );
  const [tone, setTone] = useState<ToneOption>('professional');

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeRecord, setActiveRecord] = useState<ApplicationRecord | null>(
    history[0] ?? null
  );
  const [isEditingCoverLetter, setIsEditingCoverLetter] = useState(false);
  const [copiedField, setCopiedField] = useState<
    'summary' | 'letter' | 'ats_cv' | null
  >(null);
  const [emailSentToast, setEmailSentToast] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(
    initialUploadedFile?.extractedText
      ? `Text extracted (${initialUploadedFile.extractedText.length.toLocaleString()} chars)`
      : null
  );

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadStatus(null);

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isTxt =
      file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt');

    if (!isPdf && !isTxt) {
      setErrorMsg('Please upload a PDF or TXT resume file.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Resume file must be 10 MB or smaller.');
      return;
    }

    try {
      setUploadStatus('Extracting text...');
      const data = isPdf ? await fileToBase64(file) : await readTextFile(file);
      let extractedText = isPdf ? '' : data.trim();

      if (isPdf) {
        try {
          extractedText = await extractPdfText(file);
        } catch {
          extractedText = '';
        }
      }

      const uploaded: UploadedResumeFile = {
        fileName: file.name,
        fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
        mimeType: isPdf ? 'application/pdf' : 'text/plain',
        data,
        extractedText,
      };
      setUploadedFile(uploaded);
      if (extractedText) {
        setResumeText(extractedText);
      }
      setResumeMode('file');

      if (extractedText.length >= 20) {
        setUploadStatus(
          `Text extracted (${extractedText.length.toLocaleString()} chars)`
        );
      } else if (isPdf) {
        setUploadStatus('PDF uploaded (scanned/low text — paste text if needed)');
      } else {
        setUploadStatus('Ready');
      }
    } catch {
      setUploadStatus(null);
      setErrorMsg('Unable to read the selected resume file.');
    }
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    setResumeMode('text');
    setResumeText(SAMPLE_RESUME);
    if (!fullName.trim()) setFullName('John Smith');
    if (!email.trim()) setEmail('john@example.com');
    if (!phone.trim()) setPhone('+123456789');
    if (!location.trim()) setLocation('New York');
    if (!linkedin.trim()) setLinkedin('https://linkedin.com/in/john');
    if (!portfolio.trim()) setPortfolio('https://johnportfolio.com');
    if (!jobDescription.trim()) setJobDescription(SAMPLE_JOB_DESCRIPTION);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setEmailSentToast(null);

    if (!jobDescription.trim() || jobDescription.trim().length < 20) {
      setErrorMsg('Please paste a job description (at least 20 characters).');
      return;
    }

    const hasFile = resumeMode === 'file' && uploadedFile !== null;
    const hasText = resumeMode === 'text' && resumeText.trim().length > 0;

    if (!hasFile && !hasText) {
      setErrorMsg(
        'Please upload a PDF/TXT resume or switch to Paste Text.'
      );
      return;
    }

    setIsGenerating(true);

    try {
      const effectiveResumeText = hasFile
        ? uploadedFile?.extractedText?.trim() ||
          (uploadedFile?.mimeType === 'text/plain' ? uploadedFile.data.trim() : '') ||
          resumeText.trim()
        : resumeText.trim();

      const payload: Record<string, unknown> = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location: location.trim(),
        linkedin: linkedin.trim(),
        portfolio: portfolio.trim(),
        language,
        job_description: jobDescription.trim(),
        resume_text: effectiveResumeText,
        tone,
        feature: selectedFeature || 'Generate My Application',
      };

      if (hasFile && uploadedFile && uploadedFile.mimeType === 'application/pdf') {
        payload.resumeFile = {
          fileName: uploadedFile.fileName,
          mimeType: uploadedFile.mimeType,
          data: uploadedFile.data,
        };
      }

      const res = await fetch('/api/generate-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let parsedBody: Record<string, unknown> | null = null;
      try {
        parsedBody = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        parsedBody = null;
      }

      if (res.status === 404 || !parsedBody) {
        if (!effectiveResumeText) {
          throw new Error(
            "Could not extract selectable text from this PDF. Please switch to 'Paste Text' and paste your resume."
          );
        }

        const directResult = await sendDirectToN8n({
          event: 'application_submitted',
          feature: selectedFeature || 'Generate My Application',
          section: 'studio',
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          location: location.trim(),
          linkedin: linkedin.trim(),
          portfolio: portfolio.trim(),
          language,
          jobDescription: jobDescription.trim(),
          resumeText: effectiveResumeText,
          resumeFile: hasFile && uploadedFile ? uploadedFile : undefined,
          tone,
        });

        const parsedN8n = directResult.sent
          ? extractN8nCvResponse(directResult.data)
          : null;

        if (
          parsedN8n &&
          (parsedN8n.atsCvText ||
            parsedN8n.coverLetter ||
            parsedN8n.resumeSummary)
        ) {
          const generatedFromWebhook: ApplicationRecord = {
            candidateName:
              parsedN8n.candidateName ||
              fullName.trim() ||
              user?.name ||
              'Applicant',
            targetRole: parsedN8n.targetRole || 'Target Role',
            companyName: parsedN8n.companyName || '',
            resumeSummary: parsedN8n.resumeSummary || '',
            coverLetter: parsedN8n.coverLetter || '',
            atsCvText: parsedN8n.atsCvText,
            atsAnalysis: parsedN8n.atsAnalysis,
            keyHighlights: parsedN8n.keyHighlights || [],
            webhookResult: directResult,
            id: crypto.randomUUID(),
            fullName: fullName.trim(),
            email: email.trim() || user?.email || '',
            phone: phone.trim(),
            location: location.trim(),
            linkedin: linkedin.trim(),
            portfolio: portfolio.trim(),
            language,
            jobDescription: jobDescription.trim(),
            resumeFileName:
              hasFile && uploadedFile ? uploadedFile.fileName : 'Pasted Resume',
            tone,
            createdAt: new Date().toISOString(),
            ownerEmail: user?.email ?? null,
          };

          onSaveRecord(generatedFromWebhook);
          setActiveRecord(generatedFromWebhook);
          setIsEditingCoverLetter(false);
          return;
        }

        if (directResult.sent) {
          setEmailSentToast(
            'Your CV, profile details, and job description were sent directly to your n8n workflow.'
          );
          return;
        }

        throw new Error(
          directResult.message ||
            'Backend API route was not found and n8n webhook could not be reached.'
        );
      }

      if (!res.ok) {
        const errMsg =
          typeof parsedBody.error === 'string'
            ? parsedBody.error
            : `Failed to generate application (${res.status}).`;
        throw new Error(errMsg);
      }

      const generated = parsedBody as unknown as GeneratedApplication;
      const newRecord: ApplicationRecord = {
        ...generated,
        candidateName: fullName.trim() || generated.candidateName,
        id: crypto.randomUUID(),
        fullName: fullName.trim(),
        email: email.trim() || user?.email || '',
        phone: phone.trim(),
        location: location.trim(),
        linkedin: linkedin.trim(),
        portfolio: portfolio.trim(),
        language,
        jobDescription: jobDescription.trim(),
        resumeFileName:
          hasFile && uploadedFile ? uploadedFile.fileName : 'Pasted Resume',
        tone,
        createdAt: new Date().toISOString(),
        ownerEmail: user?.email ?? null,
      };

      onSaveRecord(newRecord);
      setActiveRecord(newRecord);
      setIsEditingCoverLetter(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not generate application. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (
    text: string,
    field: 'summary' | 'letter' | 'ats_cv'
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadPdf = (record: ApplicationRecord) => {
    generateApplicationPdf({
      candidateName: record.candidateName,
      targetRole: record.targetRole,
      companyName: record.companyName,
      email: record.email,
      phone: record.phone,
      location: record.location,
      linkedin: record.linkedin,
      portfolio: record.portfolio,
      resumeSummary: record.resumeSummary,
      atsCvText: record.atsCvText,
      coverLetter: record.coverLetter,
    });
  };

  const handlePrepareEmail = (record: ApplicationRecord) => {
    const recipient = record.email || email.trim();
    const subject = encodeURIComponent(
      `Application for ${record.targetRole}${record.companyName ? ` — ${record.companyName}` : ''}`
    );
    const body = encodeURIComponent(
      `Professional Resume Summary:\n${record.resumeSummary}\n\n---\n\n${record.coverLetter}`
    );
    window.location.href = `mailto:${encodeURIComponent(recipient)}?subject=${subject}&body=${body}`;
    setEmailSentToast(
      recipient
        ? `Draft opened for ${recipient}. Download the PDF to attach it.`
        : 'Email draft opened in your default mail client.'
    );
  };

  return (
    <main className="obsidian-glow-bg min-h-[calc(100vh-4rem)] py-10 sm:py-12">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {/* Studio Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-white/10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </button>
            <span className="text-white/20" aria-hidden="true">
              /
            </span>
            <h1 className="text-[17px] font-bold text-[#F5F3F0]">
              Application Studio
            </h1>
          </div>

          {!user && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-[12.5px] font-medium text-[#E2A06B] hover:text-[#F5F3F0] transition-colors cursor-pointer"
            >
              Sign in to sync history across sessions
            </button>
          )}
        </div>

        {/* Main 2-Column Workspace */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Panel */}
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-5 bg-[#141211] rounded-2xl border border-white/12 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-semibold text-[#F5F3F0]">
                  New Application
                </h2>
                <p className="text-[12.5px] text-[#A8A19A] mt-0.5">
                  Add your details, resume, and target role.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSample}
                className="text-[12px] font-medium text-[#E2A06B] hover:text-[#F5F3F0] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Use sample
              </button>
            </div>

            {/* Candidate Profile Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="studio-full-name"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="studio-full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Smith"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-email"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="studio-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-phone"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  Phone
                </label>
                <input
                  id="studio-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+123456789"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-location"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  Location
                </label>
                <input
                  id="studio-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="New York"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-linkedin"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  LinkedIn
                </label>
                <input
                  id="studio-linkedin"
                  type="url"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/john"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="studio-portfolio"
                  className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
                >
                  Portfolio
                </label>
                <input
                  id="studio-portfolio"
                  type="url"
                  value={portfolio}
                  onChange={(e) => setPortfolio(e.target.value)}
                  placeholder="https://johnportfolio.com"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors"
                />
              </div>
            </div>

            {/* Output Language */}
            <div>
              <label
                htmlFor="studio-language"
                className="block text-[12px] font-medium text-[#D6D0C9] mb-1.5"
              >
                Language
              </label>
              <select
                id="studio-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3 py-2 text-[13px] text-[#F5F3F0] focus:outline-none focus:border-[#E2A06B] transition-colors"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang} className="bg-[#141211]">
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            {/* Resume Source Toggle + Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12.5px] font-medium text-[#D6D0C9]">
                  Your Resume
                </span>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#0C0B0A] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setResumeMode('file')}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors cursor-pointer ${
                      resumeMode === 'file'
                        ? 'bg-[#26211E] text-[#F5F3F0]'
                        : 'text-[#8C857E] hover:text-[#F5F3F0]'
                    }`}
                  >
                    Upload File
                  </button>
                  <button
                    type="button"
                    onClick={() => setResumeMode('text')}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors cursor-pointer ${
                      resumeMode === 'text'
                        ? 'bg-[#26211E] text-[#F5F3F0]'
                        : 'text-[#8C857E] hover:text-[#F5F3F0]'
                    }`}
                  >
                    Paste Text
                  </button>
                </div>
              </div>

              {resumeMode === 'file' ? (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-white/20 bg-[#0C0B0A] hover:bg-white/[0.04] px-4 py-5 flex items-center justify-center gap-3 transition-colors cursor-pointer"
                  >
                    {uploadedFile ? (
                      <>
                        <FileText className="w-5 h-5 text-[#E2A06B] shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="text-[13px] font-semibold text-[#F5F3F0] truncate max-w-[240px]">
                            {uploadedFile.fileName}
                          </div>
                          <div className="text-[11.5px] text-[#A8A19A] tabular-nums">
                            {uploadedFile.mimeType === 'application/pdf'
                              ? 'PDF'
                              : 'TXT'}{' '}
                            · {uploadedFile.fileSizeKb} KB
                            {uploadStatus ? ` · ${uploadStatus}` : ' · Click to replace'}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#8C857E] shrink-0" />
                        <div className="text-left">
                          <div className="text-[13px] font-medium text-[#F5F3F0]">
                            Choose a PDF or TXT resume
                          </div>
                          <div className="text-[11.5px] text-[#7C756E]">
                            Up to 10 MB
                          </div>
                        </div>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <textarea
                  rows={5}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Candidate full resume text..."
                  className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors leading-relaxed"
                />
              )}
            </div>

            {/* Job Description */}
            <div>
              <label
                htmlFor="studio-job-desc"
                className="block text-[12.5px] font-medium text-[#D6D0C9] mb-1.5"
              >
                Target Job Description
              </label>
              <textarea
                id="studio-job-desc"
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Full job description..."
                className="w-full rounded-lg border border-white/12 bg-[#0C0B0A] px-3.5 py-2.5 text-[13px] text-[#F5F3F0] placeholder:text-[#6E6862] focus:outline-none focus:border-[#E2A06B] transition-colors leading-relaxed"
              />
            </div>

            {/* Tone Selector */}
            <div>
              <span className="block text-[12.5px] font-medium text-[#D6D0C9] mb-1.5">
                Writing Style
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['professional', 'executive', 'concise'] as ToneOption[]).map(
                  (option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setTone(option)}
                      className={`py-2 px-3 rounded-lg border text-[12.5px] font-medium capitalize transition-colors cursor-pointer ${
                        tone === option
                          ? 'bg-[#F5F3F0] text-[#0A0807] border-[#F5F3F0]'
                          : 'bg-[#0C0B0A] text-[#A8A19A] border-white/12 hover:border-white/25 hover:text-[#F5F3F0]'
                      }`}
                    >
                      {option}
                    </button>
                  )
                )}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] text-red-300"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full bg-[#F5F3F0] hover:bg-white disabled:opacity-70 text-[#0A0807] text-[13.5px] font-semibold py-3 px-4 rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Tailoring Application Documents...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate My Application</span>
                </>
              )}
            </button>
          </form>

          {/* Right Output Panel */}
          <div className="lg:col-span-7 space-y-6">
            {!activeRecord && emailSentToast && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/40 px-4 py-3 text-[13px] text-[#4ADE80] flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{emailSentToast}</span>
              </div>
            )}
            {isGenerating ? (
              <div className="bg-[#141211] rounded-2xl border border-white/12 p-7 space-y-6">
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-1/3" />
                  <div className="h-6 bg-white/10 rounded w-2/3" />
                </div>
                <div className="space-y-2.5 pt-4 border-t border-white/10 animate-pulse">
                  <div className="h-3.5 bg-white/10 rounded w-1/4" />
                  <div className="h-3.5 bg-white/10 rounded w-full" />
                  <div className="h-3.5 bg-white/10 rounded w-11/12" />
                  <div className="h-3.5 bg-white/10 rounded w-4/5" />
                </div>
                <div className="space-y-2.5 pt-4 border-t border-white/10 animate-pulse">
                  <div className="h-3.5 bg-white/10 rounded w-1/4" />
                  <div className="h-3.5 bg-white/10 rounded w-full" />
                  <div className="h-3.5 bg-white/10 rounded w-full" />
                  <div className="h-3.5 bg-white/10 rounded w-5/6" />
                  <div className="h-3.5 bg-white/10 rounded w-3/4" />
                </div>
              </div>
            ) : activeRecord ? (
              <div className="bg-[#141211] rounded-2xl border border-white/12 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] overflow-hidden">
                {/* Output Top Header */}
                <div className="px-6 py-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 bg-[#181513]">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#4ADE80]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>Application Ready</span>
                    </div>
                    <h2 className="mt-1 text-[18px] font-bold text-[#F5F3F0]">
                      {activeRecord.targetRole}
                      {activeRecord.companyName
                        ? ` · ${activeRecord.companyName}`
                        : ''}
                    </h2>
                    <p className="text-[12px] text-[#A8A19A] mt-0.5">
                      Prepared for {activeRecord.candidateName}
                      {activeRecord.language ? ` · ${activeRecord.language}` : ''} ·{' '}
                      <span className="tabular-nums">
                        {new Date(activeRecord.createdAt).toLocaleDateString(
                          undefined,
                          { month: 'short', day: 'numeric', year: 'numeric' }
                        )}
                      </span>
                      {activeRecord.webhookResult && (
                        <span>
                          {' '}· Workflow:{' '}
                          <span
                            className={
                              activeRecord.webhookResult.sent
                                ? 'text-[#4ADE80]'
                                : 'text-[#E2A06B]'
                            }
                          >
                            {activeRecord.webhookResult.message}
                          </span>
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handlePrepareEmail(activeRecord)}
                      className="bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F5F3F0] text-[12.5px] font-medium px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#E2A06B]" />
                      <span>Email Draft</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(activeRecord)}
                      className="bg-[#F5F3F0] hover:bg-white text-[#0A0807] text-[12.5px] font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

                {emailSentToast && (
                  <div className="px-6 py-2.5 bg-emerald-950/50 border-b border-emerald-500/20 text-[12.5px] text-[#4ADE80]">
                    {emailSentToast}
                  </div>
                )}

                <div className="p-6 space-y-6">
                  {/* Resume Summary */}
                  {activeRecord.resumeSummary && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-[12.5px] font-semibold text-[#E2A06B]">
                          Professional Resume Summary
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(activeRecord.resumeSummary, 'summary')
                          }
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors cursor-pointer"
                        >
                          {copiedField === 'summary' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                              <span className="text-[#4ADE80]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#0C0B0A] p-4 text-[13.5px] leading-[1.65] text-[#E6E1DB]">
                        {activeRecord.resumeSummary}
                      </div>
                    </div>
                  )}

                  {/* ATS-Optimized CV (from n8n workflow) */}
                  {activeRecord.atsCvText && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-[12.5px] font-semibold text-[#E2A06B]">
                          ATS-Optimized CV
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(activeRecord.atsCvText || '', 'ats_cv')
                          }
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors cursor-pointer"
                        >
                          {copiedField === 'ats_cv' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                              <span className="text-[#4ADE80]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#0C0B0A] p-5 text-[13px] leading-[1.7] text-[#E6E1DB] whitespace-pre-line">
                        {activeRecord.atsCvText}
                      </div>
                    </div>
                  )}

                  {/* Cover Letter */}
                  {activeRecord.coverLetter && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-[12.5px] font-semibold text-[#E2A06B]">
                          Personalized Cover Letter
                        </h3>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setIsEditingCoverLetter((prev) => !prev)
                            }
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors cursor-pointer"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            <span>{isEditingCoverLetter ? 'Done' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(activeRecord.coverLetter, 'letter')
                            }
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#A8A19A] hover:text-[#F5F3F0] transition-colors cursor-pointer"
                          >
                            {copiedField === 'letter' ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                                <span className="text-[#4ADE80]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {isEditingCoverLetter ? (
                        <textarea
                          rows={11}
                          value={activeRecord.coverLetter}
                          onChange={(e) => {
                            const updated = {
                              ...activeRecord,
                              coverLetter: e.target.value,
                            };
                            setActiveRecord(updated);
                            onUpdateRecord(updated);
                          }}
                          className="w-full rounded-xl border border-[#E2A06B]/60 bg-[#0C0B0A] p-4 text-[13.5px] leading-[1.7] text-[#F5F3F0] focus:outline-none focus:border-[#E2A06B]"
                        />
                      ) : (
                        <div className="rounded-xl border border-white/10 bg-[#0C0B0A] p-5 text-[13.5px] leading-[1.7] text-[#E6E1DB] whitespace-pre-line">
                          {activeRecord.coverLetter}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ATS Analysis (from n8n workflow) */}
                  {activeRecord.atsAnalysis !== undefined &&
                    activeRecord.atsAnalysis !== null && (
                      <div className="pt-4 border-t border-white/10">
                        <h3 className="text-[12.5px] font-semibold text-[#E2A06B] mb-2.5">
                          ATS Analysis
                        </h3>
                        {typeof activeRecord.atsAnalysis === 'string' ? (
                          <div className="rounded-xl border border-white/10 bg-[#0C0B0A] p-4 text-[13px] leading-[1.65] text-[#D6D0C9] whitespace-pre-line">
                            {activeRecord.atsAnalysis}
                          </div>
                        ) : Array.isArray(activeRecord.atsAnalysis) ? (
                          <ul className="space-y-2">
                            {activeRecord.atsAnalysis.map((item, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2.5 text-[13px] text-[#A8A19A] leading-relaxed"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#E2A06B] shrink-0 mt-0.5" />
                                <span>{String(item)}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="rounded-xl border border-white/10 bg-[#0C0B0A] p-4 space-y-2.5 text-[13px] text-[#D6D0C9]">
                            {Object.entries(
                              activeRecord.atsAnalysis as Record<string, unknown>
                            ).map(([key, val]) => (
                              <div key={key}>
                                <span className="font-semibold text-[#F5F3F0] capitalize">
                                  {key.replace(/_/g, ' ')}:{' '}
                                </span>
                                <span className="text-[#A8A19A]">
                                  {Array.isArray(val)
                                    ? val.join(', ')
                                    : typeof val === 'object' && val !== null
                                      ? JSON.stringify(val)
                                      : String(val)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                  {/* Key Alignment Highlights */}
                  {activeRecord.keyHighlights.length > 0 && (
                    <div className="pt-4 border-t border-white/10">
                      <h3 className="text-[12.5px] font-semibold text-[#E2A06B] mb-2.5">
                        Role Alignment Highlights
                      </h3>
                      <ul className="space-y-2">
                        {activeRecord.keyHighlights.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-[13px] text-[#A8A19A] leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#E2A06B] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[#141211] rounded-2xl border border-white/12 p-8 sm:p-10 text-center">
                <div className="w-11 h-11 rounded-xl bg-[#241811] border border-[#E2A06B]/20 text-[#E2A06B] flex items-center justify-center mx-auto">
                  <FileText className="w-5 h-5" />
                </div>
                <h2 className="mt-4 text-[17px] font-semibold text-[#F5F3F0]">
                  Your tailored documents will appear here
                </h2>
                <p className="mt-2 text-[13.5px] text-[#A8A19A] max-w-md mx-auto leading-relaxed">
                  Fill in your contact details, upload or paste your resume, and
                  add the job description on the left—or click{' '}
                  <strong className="font-semibold text-[#F5F3F0]">
                    Use sample
                  </strong>{' '}
                  to test shkk ai in seconds.
                </p>
              </div>
            )}

            {/* Saved Application History */}
            <div className="bg-[#141211] rounded-2xl border border-white/12 p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#E2A06B]" />
                  <h2 className="text-[14.5px] font-semibold text-[#F5F3F0]">
                    Application History
                  </h2>
                </div>
                <span className="text-[12px] text-[#7C756E] tabular-nums">
                  {history.length} saved
                </span>
              </div>

              {history.length === 0 ? (
                <p className="pt-4 text-[13px] text-[#A8A19A]">
                  No applications generated yet. Completed packages are saved
                  automatically for quick PDF download.
                </p>
              ) : (
                <div className="divide-y divide-white/10 mt-1">
                  {history.map((item) => {
                    const isSelected = activeRecord?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`py-3.5 px-3 -mx-3 rounded-xl flex items-center justify-between gap-4 transition-colors ${
                          isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveRecord(item);
                            setIsEditingCoverLetter(false);
                          }}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="text-[13.5px] font-semibold text-[#F5F3F0] truncate">
                            {item.targetRole}
                            {item.companyName ? ` · ${item.companyName}` : ''}
                          </div>
                          <div className="text-[12px] text-[#A8A19A] mt-0.5 tabular-nums truncate">
                            {item.resumeFileName} ·{' '}
                            {new Date(item.createdAt).toLocaleDateString(
                              undefined,
                              { month: 'short', day: 'numeric' }
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(item)}
                            title="Download PDF"
                            className="p-2 rounded-lg text-[#E2A06B] hover:bg-white/10 hover:text-[#F5F3F0] transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRecord(item.id);
                              if (activeRecord?.id === item.id) {
                                const next = history.find((r) => r.id !== item.id) ?? null;
                                setActiveRecord(next);
                              }
                            }}
                            title="Delete application"
                            className="p-2 rounded-lg text-[#7C756E] hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
