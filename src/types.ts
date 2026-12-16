export type ToneOption = 'professional' | 'executive' | 'concise';

export interface UploadedResumeFile {
  fileName: string;
  fileSizeKb: number;
  mimeType: string;
  data: string; // base64 for PDF, or utf-8 text
  extractedText?: string;
}

export interface CandidateProfileFields {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  language: string;
}

export interface WebhookForwardResult {
  sent: boolean;
  status: number;
  url: string;
  message: string;
  data?: unknown;
}

export interface GeneratedApplication {
  candidateName: string;
  targetRole: string;
  companyName: string;
  resumeSummary: string;
  coverLetter: string;
  keyHighlights: string[];
  atsCvText?: string;
  atsAnalysis?: unknown;
  webhookResult?: WebhookForwardResult;
}

export interface ApplicationRecord extends GeneratedApplication {
  id: string;
  fullName?: string;
  email: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  language?: string;
  jobDescription: string;
  resumeFileName: string;
  tone: ToneOption;
  createdAt: string;
  ownerEmail: string | null;
}

export interface UserAccount {
  email: string;
  name: string;
}
