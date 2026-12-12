import { UploadedResumeFile, WebhookForwardResult } from '../types';

export const N8N_WEBHOOK_URL =
  'https://n8n.hablu-programmer.com/webhook-test/cv';

export interface WebhookTriggerParams {
  event: 'cv_uploaded' | 'feature_clicked' | 'application_submitted';
  feature?: string;
  section?: string;
  email?: string;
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

function buildWebhookFormData(params: WebhookTriggerParams): FormData {
  const formData = new FormData();
  formData.append('event', params.event);
  formData.append('timestamp', new Date().toISOString());
  if (params.feature) formData.append('feature', params.feature);
  if (params.section) formData.append('section', params.section);
  if (params.email) formData.append('email', params.email);
  if (params.jobDescription) formData.append('jobDescription', params.jobDescription);
  if (params.resumeText) formData.append('resumeText', params.resumeText);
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

export async function sendDirectToN8n(
  params: WebhookTriggerParams
): Promise<WebhookForwardResult> {
  const formData = buildWebhookFormData(params);

  try {
    const res = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      body: formData,
    });

    const rawText = await res.text();
    let parsed: unknown = rawText;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = rawText;
    }

    const rawMessage =
      typeof parsed === 'object' &&
      parsed !== null &&
      'message' in parsed &&
      typeof (parsed as { message: unknown }).message === 'string'
        ? (parsed as { message: string }).message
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
    // CORS prevented reading response — send via no-cors simple FormData POST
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
        email: params.email,
        jobDescription: params.jobDescription,
        resumeText: params.resumeText,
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

    // If /api/webhook/event is 404 or returned non-JSON (static host), fall back directly to n8n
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
