import { UploadedResumeFile, WebhookForwardResult } from '../types';

export async function triggerWebhookEvent(params: {
  event: 'cv_uploaded' | 'feature_clicked' | 'application_submitted';
  feature?: string;
  section?: string;
  email?: string;
  jobDescription?: string;
  resumeText?: string;
  resumeFile?: UploadedResumeFile;
  tone?: string;
}): Promise<WebhookForwardResult> {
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

    if (!res.ok) {
      return {
        sent: false,
        status: res.status,
        url: '',
        message: `Webhook request failed (${res.status})`,
      };
    }

    return (await res.json()) as WebhookForwardResult;
  } catch {
    return {
      sent: false,
      status: 0,
      url: '',
      message: 'Could not reach webhook service.',
    };
  }
}
