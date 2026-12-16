import { UploadedResumeFile, WebhookForwardResult } from '../types';

export const N8N_WEBHOOK_URL =
  'https://n8n.hablu-programmer.com/webhook-test/shkk-cv-generator';

export interface WebhookTriggerParams {
  event: 'cv_uploaded' | 'feature_clicked' | 'application_submitted';
  feature?: string;
  section?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  language?: string;
  jobDescription?: string;
  resumeText?: string;
  resumeFile?: UploadedResumeFile;
  tone?: string;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array<number>(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
}

function buildJsonPayload(params: WebhookTriggerParams): Record<string, unknown> {
  return {
    resume_text: params.resumeText ?? '',
    job_description: params.jobDescription ?? '',
    full_name: params.fullName ?? '',
    email: params.email ?? '',
    phone: params.phone ?? '',
    location: params.location ?? '',
    linkedin: params.linkedin ?? '',
    portfolio: params.portfolio ?? '',
    language: params.language ?? 'English',
    event: params.event,
    feature: params.feature ?? '',
    section: params.section ?? '',
    tone: params.tone ?? 'professional',
    timestamp: new Date().toISOString(),
  };
}

function buildWebhookFormData(params: WebhookTriggerParams): FormData {
  const formData = new FormData();
  formData.append('resume_text', params.resumeText ?? '');
  formData.append('job_description', params.jobDescription ?? '');
  formData.append('full_name', params.fullName ?? '');
  formData.append('email', params.email ?? '');
  formData.append('phone', params.phone ?? '');
  formData.append('location', params.location ?? '');
  formData.append('linkedin', params.linkedin ?? '');
  formData.append('portfolio', params.portfolio ?? '');
  formData.append('language', params.language ?? 'English');
  formData.append('event', params.event);
  formData.append('timestamp', new Date().toISOString());
  if (params.feature) formData.append('feature', params.feature);
  if (params.section) formData.append('section', params.section);
  if (params.tone) formData.append('tone', params.tone);

  if (params.resumeFile?.data) {
    const isPdf = params.resumeFile.mimeType === 'application/pdf';
    const blob = isPdf
      ? base64ToBlob(params.resumeFile.data, 'application/pdf')
      : new Blob([params.resumeFile.data], { type: 'text/plain' });
    formData.append('data', blob, params.resumeFile.fileName);
    formData.append('cv', blob, params.resumeFile.fileName);
    formData.append('fileName', params.resumeFile.fileName);
  }

  return formData;
}

export interface ParsedN8nResult {
  candidateName?: string;
  targetRole?: string;
  companyName?: string;
  resumeSummary?: string;
  coverLetter?: string;
  atsCvText?: string;
  atsAnalysis?: unknown;
  keyHighlights?: string[];
}

export function extractN8nCvResponse(data: unknown): ParsedN8nResult | null {
  const root = Array.isArray(data) ? data[0] : data;
  if (typeof root !== 'object' || root === null) return null;
  const obj = root as Record<string, unknown>;

  // Support { success: true, data: { ats_cv_text, cover_letter, ats_analysis } }
  const payload =
    obj.success === true && typeof obj.data === 'object' && obj.data !== null
      ? (obj.data as Record<string, unknown>)
      : typeof obj.output === 'object' && obj.output !== null
        ? (obj.output as Record<string, unknown>)
        : obj;

  const atsCvText =
    typeof payload.ats_cv_text === 'string' ? payload.ats_cv_text : undefined;
  const coverLetter =
    typeof payload.cover_letter === 'string'
      ? payload.cover_letter
      : typeof payload.coverLetter === 'string'
        ? payload.coverLetter
        : undefined;
  const resumeSummary =
    typeof payload.resume_summary === 'string'
      ? payload.resume_summary
      : typeof payload.resumeSummary === 'string'
        ? payload.resumeSummary
        : undefined;
  const atsAnalysis =
    payload.ats_analysis !== undefined
      ? payload.ats_analysis
      : payload.atsAnalysis;

  if (!atsCvText && !coverLetter && !resumeSummary) {
    return null;
  }

  return {
    candidateName:
      typeof payload.full_name === 'string'
        ? payload.full_name
        : typeof payload.candidateName === 'string'
          ? payload.candidateName
          : undefined,
    targetRole:
      typeof payload.target_role === 'string'
        ? payload.target_role
        : typeof payload.targetRole === 'string'
          ? payload.targetRole
          : undefined,
    companyName:
      typeof payload.company_name === 'string'
        ? payload.company_name
        : typeof payload.companyName === 'string'
          ? payload.companyName
          : undefined,
    resumeSummary,
    coverLetter,
    atsCvText,
    atsAnalysis,
    keyHighlights: Array.isArray(payload.keyHighlights)
      ? payload.keyHighlights.filter((x): x is string => typeof x === 'string')
      : undefined,
  };
}

export async function sendDirectToN8n(
  params: WebhookTriggerParams
): Promise<WebhookForwardResult> {
  const useJson = !params.resumeFile?.data || Boolean(params.resumeText?.trim());

  try {
    const res = await fetch(
      N8N_WEBHOOK_URL,
      useJson
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(buildJsonPayload(params)),
          }
        : {
            method: 'POST',
            body: buildWebhookFormData(params),
          }
    );

    const rawText = await res.text();
    let parsed: unknown = rawText;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = rawText;
    }

    const parsedObj =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : null;

    const rawMessage =
      parsedObj && typeof parsedObj.error === 'string' && parsedObj.error
        ? parsedObj.error
        : parsedObj && typeof parsedObj.message === 'string' && parsedObj.message
          ? parsedObj.message
          : parsedObj && typeof parsedObj.detail === 'string' && parsedObj.detail
            ? parsedObj.detail
            : typeof parsed === 'string' && parsed.trim()
              ? parsed.trim().slice(0, 220)
              : res.ok
                ? 'Delivered to n8n webhook'
                : `n8n returned HTTP ${res.status}`;

    return {
      sent: res.ok,
      status: res.status,
      url: N8N_WEBHOOK_URL,
      message: rawMessage.includes('No Respond to Webhook node found')
        ? 'Triggered n8n (set Webhook Respond to "Immediately" or add a Respond to Webhook node)'
        : rawMessage,
      data: parsed,
    };
  } catch {
    try {
      await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: buildWebhookFormData(params),
      });
      return {
        sent: true,
        status: 200,
        url: N8N_WEBHOOK_URL,
        message: 'Sent to n8n workflow',
      };
    } catch {
      return {
        sent: false,
        status: 0,
        url: N8N_WEBHOOK_URL,
        message: 'Could not reach n8n webhook.',
      };
    }
  }
}

export async function triggerWebhookEvent(
  params: WebhookTriggerParams
): Promise<WebhookForwardResult> {
  try {
    const res = await fetch('/api/webhook/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: params.event,
        feature: params.feature,
        section: params.section,
        resume_text: params.resumeText ?? '',
        job_description: params.jobDescription ?? '',
        full_name: params.fullName ?? '',
        email: params.email ?? '',
        phone: params.phone ?? '',
        location: params.location ?? '',
        linkedin: params.linkedin ?? '',
        portfolio: params.portfolio ?? '',
        language: params.language ?? 'English',
        tone: params.tone,
        resumeFile: params.resumeFile
          ? {
              fileName: params.resumeFile.fileName,
              mimeType: params.resumeFile.mimeType,
              data: params.resumeFile.data,
            }
          : undefined,
      }),
    });

    const rawText = await res.text();
    let parsed: WebhookForwardResult | null = null;
    try {
      parsed = rawText ? (JSON.parse(rawText) as WebhookForwardResult) : null;
    } catch {
      parsed = null;
    }

    if (res.status === 404 || !parsed) {
      return await sendDirectToN8n(params);
    }

    if (!res.ok) {
      return {
        sent: false,
        status: res.status,
        url: N8N_WEBHOOK_URL,
        message: `Webhook request failed (${res.status})`,
      };
    }

    return parsed;
  } catch {
    return await sendDirectToN8n(params);
  }
}
