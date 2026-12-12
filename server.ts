import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const N8N_WEBHOOK_URL =
  'https://n8n.hablu-programmer.com/webhook-test/cv';

interface ResumeFilePayload {
  fileName: string;
  mimeType: string;
  data: string;
}

interface GenerateRequestBody {
  email?: string;
  jobDescription?: string;
  resumeText?: string;
  resumeFile?: ResumeFilePayload;
  tone?: 'professional' | 'executive' | 'concise';
  feature?: string;
}

interface WebhookEventBody {
  event: 'cv_uploaded' | 'feature_clicked' | 'application_submitted';
  feature?: string;
  section?: string;
  email?: string;
  jobDescription?: string;
  resumeText?: string;
  resumeFile?: ResumeFilePayload;
  tone?: string;
}

export interface WebhookForwardResult {
  sent: boolean;
  status: number;
  url: string;
  message: string;
  data?: unknown;
}

async function forwardToN8nWebhook(
  payload: WebhookEventBody
): Promise<WebhookForwardResult> {
  try {
    const timestamp = new Date().toISOString();
    let response: Response;

    if (payload.resumeFile?.data) {
      const formData = new FormData();
      const isPdf = payload.resumeFile.mimeType === 'application/pdf';
      const buffer = isPdf
        ? Buffer.from(payload.resumeFile.data, 'base64')
        : Buffer.from(payload.resumeFile.data, 'utf-8');
      const blob = new Blob([buffer], { type: payload.resumeFile.mimeType });

      formData.append('data', blob, payload.resumeFile.fileName);
      formData.append('cv', blob, payload.resumeFile.fileName);
      formData.append('event', payload.event);
      formData.append('timestamp', timestamp);
      if (payload.feature) formData.append('feature', payload.feature);
      if (payload.section) formData.append('section', payload.section);
      if (payload.email) formData.append('email', payload.email);
      if (payload.jobDescription) {
        formData.append('jobDescription', payload.jobDescription);
      }
      if (payload.resumeText) formData.append('resumeText', payload.resumeText);
      if (payload.tone) formData.append('tone', payload.tone);
      formData.append('fileName', payload.resumeFile.fileName);

      response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(15000),
      });
    } else {
      response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          event: payload.event,
          feature: payload.feature ?? '',
          section: payload.section ?? '',
          email: payload.email ?? '',
          jobDescription: payload.jobDescription ?? '',
          resumeText: payload.resumeText ?? '',
          tone: payload.tone ?? 'professional',
          timestamp,
        }),
        signal: AbortSignal.timeout(15000),
      });
    }

    const rawText = await response.text();
    let parsedData: unknown = rawText;
    try {
      parsedData = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsedData = rawText;
    }

    const rawMessage =
      typeof parsedData === 'object' &&
      parsedData !== null &&
      'message' in parsedData &&
      typeof (parsedData as { message: unknown }).message === 'string'
        ? (parsedData as { message: string }).message
        : response.ok
          ? 'Delivered to n8n webhook'
          : `Webhook returned HTTP ${response.status}`;

    const isMissingRespondNode = rawMessage.includes(
      'No Respond to Webhook node found'
    );
    const extractedMessage = isMissingRespondNode
      ? 'Triggered n8n (set Webhook Respond to "Immediately" or add a Respond to Webhook node)'
      : rawMessage;

    return {
      sent: response.ok,
      status: response.status,
      url: N8N_WEBHOOK_URL,
      message: extractedMessage,
      data: parsedData,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to reach n8n webhook.';
    return {
      sent: false,
      status: 0,
      url: N8N_WEBHOOK_URL,
      message,
    };
  }
}

function extractApplicationFromWebhook(data: unknown): {
  candidateName?: string;
  targetRole?: string;
  companyName?: string;
  resumeSummary?: string;
  coverLetter?: string;
  keyHighlights?: string[];
} | null {
  const candidate = Array.isArray(data) ? data[0] : data;
  if (typeof candidate !== 'object' || candidate === null) return null;
  const obj = candidate as Record<string, unknown>;
  const inner =
    typeof obj.output === 'object' && obj.output !== null
      ? (obj.output as Record<string, unknown>)
      : obj;

  if (
    typeof inner.resumeSummary === 'string' &&
    typeof inner.coverLetter === 'string'
  ) {
    return {
      candidateName:
        typeof inner.candidateName === 'string' ? inner.candidateName : undefined,
      targetRole:
        typeof inner.targetRole === 'string' ? inner.targetRole : undefined,
      companyName:
        typeof inner.companyName === 'string' ? inner.companyName : undefined,
      resumeSummary: inner.resumeSummary,
      coverLetter: inner.coverLetter,
      keyHighlights: Array.isArray(inner.keyHighlights)
        ? inner.keyHighlights.filter((x): x is string => typeof x === 'string')
        : undefined,
    };
  }
  return null;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, webhookUrl: N8N_WEBHOOK_URL });
  });

  app.post('/api/webhook/event', async (req, res) => {
    const body = req.body as WebhookEventBody;
    if (!body?.event) {
      res.status(400).json({ error: 'Missing webhook event type.' });
      return;
    }

    const result = await forwardToN8nWebhook({
      event: body.event,
      feature: body.feature,
      section: body.section,
      email: body.email,
      jobDescription: body.jobDescription,
      resumeText: body.resumeText,
      resumeFile: body.resumeFile,
      tone: body.tone,
    });

    res.status(200).json(result);
  });

  app.post('/api/generate-application', async (req, res) => {
    try {
      const body = req.body as GenerateRequestBody;
      const jobDescription = body.jobDescription?.trim() ?? '';
      const resumeText = body.resumeText?.trim() ?? '';
      const resumeFile = body.resumeFile;
      const tone = body.tone ?? 'professional';

      if (!jobDescription || jobDescription.length < 20) {
        res.status(400).json({
          error: 'Please provide a job description with at least 20 characters.',
        });
        return;
      }

      if (!resumeText && !resumeFile?.data) {
        res.status(400).json({
          error: 'Please upload a PDF or TXT resume, or paste your resume content.',
        });
        return;
      }

      if (resumeFile?.data) {
        const allowedMimeTypes = ['application/pdf', 'text/plain'];
        if (!allowedMimeTypes.includes(resumeFile.mimeType)) {
          res.status(400).json({
            error: 'Unsupported file type. Please upload a PDF or TXT resume.',
          });
          return;
        }
      }

      // Forward application submission + uploaded CV directly to the n8n webhook
      const webhookResult = await forwardToN8nWebhook({
        event: 'application_submitted',
        feature: body.feature ?? 'Generate My Application',
        email: body.email?.trim() ?? '',
        jobDescription,
        resumeText,
        resumeFile,
        tone,
      });

      // If n8n responded directly with tailored application fields, use them
      const n8nGenerated = webhookResult.sent
        ? extractApplicationFromWebhook(webhookResult.data)
        : null;

      if (n8nGenerated?.resumeSummary && n8nGenerated?.coverLetter) {
        res.json({
          candidateName: n8nGenerated.candidateName ?? 'Applicant',
          targetRole: n8nGenerated.targetRole ?? 'Target Role',
          companyName: n8nGenerated.companyName ?? '',
          resumeSummary: n8nGenerated.resumeSummary,
          coverLetter: n8nGenerated.coverLetter,
          keyHighlights: n8nGenerated.keyHighlights ?? [],
          webhookResult,
        });
        return;
      }

      const ai = getGeminiClient();

      const toneInstruction =
        tone === 'executive'
          ? 'Use an authoritative, strategic executive tone emphasizing leadership and measurable business impact.'
          : tone === 'concise'
            ? 'Use a crisp, direct, high-signal tone keeping sentences tight and scannable.'
            : 'Use a warm, polished, confident professional tone suited for modern hiring teams.';

      const systemInstruction = `You are shkk ai, an expert career strategist and executive resume writer.
Analyze the candidate's actual resume and the target job description carefully.
Never fabricate roles, degrees, metrics, or employers that are not present in the candidate's resume.
${toneInstruction}
Produce:
1. A concise, role-specific resume summary (3-4 impactful sentences) ready to drop directly at the top of their resume.
2. A tailored, ready-to-send cover letter (3-4 well-structured paragraphs with proper greeting and sign-off) connecting the candidate's real achievements to the target role's exact needs.
3. 3-4 concrete alignment highlights showing how the candidate's background fits the job requirements.`;

      const promptText = `Target Job Description:
${jobDescription}

${resumeText ? `Candidate Resume Text:\n${resumeText}` : 'See attached candidate resume file.'}`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (resumeFile?.data) {
        parts.push({
          inlineData: {
            mimeType: resumeFile.mimeType,
            data: resumeFile.data,
          },
        });
      }

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              candidateName: {
                type: Type.STRING,
                description:
                  'The candidate full name found in the resume, or "Applicant" if not listed.',
              },
              targetRole: {
                type: Type.STRING,
                description: 'The job title extracted from the job description.',
              },
              companyName: {
                type: Type.STRING,
                description:
                  'The hiring company name if mentioned in the job description, or empty string.',
              },
              resumeSummary: {
                type: Type.STRING,
                description:
                  'A 3-4 sentence tailored professional summary for the top of the resume.',
              },
              coverLetter: {
                type: Type.STRING,
                description:
                  'Complete tailored cover letter with greeting, body paragraphs, and sign-off.',
              },
              keyHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '3-4 concise alignment highlights linking resume experience to the role.',
              },
            },
            required: [
              'candidateName',
              'targetRole',
              'companyName',
              'resumeSummary',
              'coverLetter',
              'keyHighlights',
            ],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res
          .status(502)
          .json({ error: 'The model returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        ...parsed,
        webhookResult,
      });
    } catch (err) {
      console.error('Error generating application:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected server error while generating application.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`shkk ai server listening on http://localhost:${PORT}`);
  });
}

startServer();
