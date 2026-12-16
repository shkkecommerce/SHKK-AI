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
  'https://n8n.hablu-programmer.com/webhook-test/shkk-cv-generator';

interface ResumeFilePayload {
  fileName: string;
  mimeType: string;
  data: string;
}

interface GenerateRequestBody {
  full_name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  language?: string;
  job_description?: string;
  jobDescription?: string;
  resume_text?: string;
  resumeText?: string;
  resumeFile?: ResumeFilePayload;
  tone?: 'professional' | 'executive' | 'concise';
  feature?: string;
}

interface WebhookEventBody {
  event: 'cv_uploaded' | 'feature_clicked' | 'application_submitted';
  feature?: string;
  section?: string;
  full_name?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  language?: string;
  job_description?: string;
  jobDescription?: string;
  resume_text?: string;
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

function getGeminiClientOrNull(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getGeminiClient(): GoogleGenAI {
  const client = getGeminiClientOrNull();
  if (!client) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return client;
}

async function extractTextFromPdfIfNeeded(
  existingText: string,
  resumeFile?: ResumeFilePayload
): Promise<string> {
  if (existingText.trim()) return existingText.trim();
  if (!resumeFile?.data) return '';

  if (resumeFile.mimeType === 'text/plain') {
    return resumeFile.data.trim();
  }

  if (resumeFile.mimeType === 'application/pdf') {
    const ai = getGeminiClientOrNull();
    if (!ai) return '';
    try {
      const result = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: resumeFile.data,
              },
            },
            {
              text: 'Extract the complete plain text from this resume PDF verbatim. Return only the extracted resume text with no commentary.',
            },
          ],
        },
      });
      return (result.text ?? '').trim();
    } catch (err) {
      console.warn('Could not extract PDF text for webhook:', err);
      return '';
    }
  }

  return '';
}

async function forwardToN8nWebhook(
  payload: WebhookEventBody
): Promise<WebhookForwardResult> {
  try {
    const timestamp = new Date().toISOString();
    const resumeText = (payload.resume_text ?? payload.resumeText ?? '').trim();
    const jobDescription = (
      payload.job_description ??
      payload.jobDescription ??
      ''
    ).trim();
    const fullName = (payload.full_name ?? payload.fullName ?? '').trim();
    const email = (payload.email ?? '').trim();
    const phone = (payload.phone ?? '').trim();
    const location = (payload.location ?? '').trim();
    const linkedin = (payload.linkedin ?? '').trim();
    const portfolio = (payload.portfolio ?? '').trim();
    const language = (payload.language ?? 'English').trim() || 'English';

    let response: Response;

    if (payload.resumeFile?.data && !resumeText) {
      const formData = new FormData();
      const isPdf = payload.resumeFile.mimeType === 'application/pdf';
      const buffer = isPdf
        ? Buffer.from(payload.resumeFile.data, 'base64')
        : Buffer.from(payload.resumeFile.data, 'utf-8');
      const blob = new Blob([buffer], { type: payload.resumeFile.mimeType });

      formData.append('data', blob, payload.resumeFile.fileName);
      formData.append('cv', blob, payload.resumeFile.fileName);
      formData.append('fileName', payload.resumeFile.fileName);

      formData.append('resume_text', resumeText);
      formData.append('job_description', jobDescription);
      formData.append('full_name', fullName);
      formData.append('email', email);
      formData.append('phone', phone);
      formData.append('location', location);
      formData.append('linkedin', linkedin);
      formData.append('portfolio', portfolio);
      formData.append('language', language);

      formData.append('event', payload.event);
      formData.append('timestamp', timestamp);
      if (payload.feature) formData.append('feature', payload.feature);
      if (payload.section) formData.append('section', payload.section);
      if (payload.tone) formData.append('tone', payload.tone);

      response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(60000),
      });
    } else {
      response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resume_text: resumeText,
          job_description: jobDescription,
          full_name: fullName,
          email,
          phone,
          location,
          linkedin,
          portfolio,
          language,
          event: payload.event,
          feature: payload.feature ?? '',
          section: payload.section ?? '',
          tone: payload.tone ?? 'professional',
          timestamp,
        }),
        signal: AbortSignal.timeout(60000),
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
  atsCvText?: string;
  atsAnalysis?: unknown;
  keyHighlights?: string[];
} | null {
  const candidate = Array.isArray(data) ? data[0] : data;
  if (typeof candidate !== 'object' || candidate === null) return null;
  const obj = candidate as Record<string, unknown>;

  const inner =
    obj.success === true && typeof obj.data === 'object' && obj.data !== null
      ? (obj.data as Record<string, unknown>)
      : typeof obj.output === 'object' && obj.output !== null
        ? (obj.output as Record<string, unknown>)
        : obj;

  const atsCvText =
    typeof inner.ats_cv_text === 'string' ? inner.ats_cv_text : undefined;
  const coverLetter =
    typeof inner.cover_letter === 'string'
      ? inner.cover_letter
      : typeof inner.coverLetter === 'string'
        ? inner.coverLetter
        : undefined;
  const resumeSummary =
    typeof inner.resume_summary === 'string'
      ? inner.resume_summary
      : typeof inner.resumeSummary === 'string'
        ? inner.resumeSummary
        : undefined;
  const atsAnalysis =
    inner.ats_analysis !== undefined
      ? inner.ats_analysis
      : inner.atsAnalysis;

  if (!atsCvText && !coverLetter && !resumeSummary) {
    return null;
  }

  return {
    candidateName:
      typeof inner.full_name === 'string'
        ? inner.full_name
        : typeof inner.candidateName === 'string'
          ? inner.candidateName
          : undefined,
    targetRole:
      typeof inner.target_role === 'string'
        ? inner.target_role
        : typeof inner.targetRole === 'string'
          ? inner.targetRole
          : undefined,
    companyName:
      typeof inner.company_name === 'string'
        ? inner.company_name
        : typeof inner.companyName === 'string'
          ? inner.companyName
          : undefined,
    resumeSummary,
    coverLetter,
    atsCvText,
    atsAnalysis,
    keyHighlights: Array.isArray(inner.keyHighlights)
      ? inner.keyHighlights.filter((x): x is string => typeof x === 'string')
      : undefined,
  };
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

    const extractedResumeText = await extractTextFromPdfIfNeeded(
      body.resume_text ?? body.resumeText ?? '',
      body.resumeFile
    );

    const result = await forwardToN8nWebhook({
      ...body,
      resume_text: extractedResumeText,
    });

    res.status(200).json(result);
  });

  app.post('/api/generate-application', async (req, res) => {
    try {
      const body = req.body as GenerateRequestBody;
      const jobDescription = (
        body.job_description ??
        body.jobDescription ??
        ''
      ).trim();
      const rawResumeText = (body.resume_text ?? body.resumeText ?? '').trim();
      const resumeFile = body.resumeFile;
      const tone = body.tone ?? 'professional';

      const fullName = (body.full_name ?? body.fullName ?? '').trim();
      const email = (body.email ?? '').trim();
      const phone = (body.phone ?? '').trim();
      const location = (body.location ?? '').trim();
      const linkedin = (body.linkedin ?? '').trim();
      const portfolio = (body.portfolio ?? '').trim();
      const language = (body.language ?? 'English').trim() || 'English';

      if (!jobDescription || jobDescription.length < 20) {
        res.status(400).json({
          error: 'Please provide a job description with at least 20 characters.',
        });
        return;
      }

      if (!rawResumeText && !resumeFile?.data) {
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

      // Ensure resume_text is populated even when a PDF file was uploaded
      const resolvedResumeText = await extractTextFromPdfIfNeeded(
        rawResumeText,
        resumeFile
      );

      // Forward application submission + exact snake_case profile fields to n8n webhook
      const webhookResult = await forwardToN8nWebhook({
        event: 'application_submitted',
        feature: body.feature ?? 'Generate My Application',
        full_name: fullName,
        email,
        phone,
        location,
        linkedin,
        portfolio,
        language,
        job_description: jobDescription,
        resume_text: resolvedResumeText,
        resumeFile,
        tone,
      });

      const n8nGenerated = webhookResult.sent
        ? extractApplicationFromWebhook(webhookResult.data)
        : null;

      if (
        n8nGenerated &&
        (n8nGenerated.atsCvText ||
          n8nGenerated.coverLetter ||
          n8nGenerated.resumeSummary)
      ) {
        res.json({
          candidateName: n8nGenerated.candidateName ?? (fullName || 'Applicant'),
          targetRole: n8nGenerated.targetRole ?? 'Target Role',
          companyName: n8nGenerated.companyName ?? '',
          resumeSummary: n8nGenerated.resumeSummary ?? '',
          coverLetter: n8nGenerated.coverLetter ?? '',
          atsCvText: n8nGenerated.atsCvText,
          atsAnalysis: n8nGenerated.atsAnalysis,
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
Write the entire output (resumeSummary, coverLetter, keyHighlights) in ${language}.
${toneInstruction}
Produce:
1. A concise, role-specific resume summary (3-4 impactful sentences) ready to drop directly at the top of their resume.
2. A tailored, ready-to-send cover letter (3-4 well-structured paragraphs with proper greeting and sign-off using the candidate's full name if provided) connecting the candidate's real achievements to the target role's exact needs.
3. 3-4 concrete alignment highlights showing how the candidate's background fits the job requirements.`;

      const candidateDetails = [
        fullName ? `Full Name: ${fullName}` : null,
        email ? `Email: ${email}` : null,
        phone ? `Phone: ${phone}` : null,
        location ? `Location: ${location}` : null,
        linkedin ? `LinkedIn: ${linkedin}` : null,
        portfolio ? `Portfolio: ${portfolio}` : null,
        `Output Language: ${language}`,
      ]
        .filter(Boolean)
        .join('\n');

      const promptText = `${candidateDetails ? `Candidate Details:\n${candidateDetails}\n\n` : ''}Target Job Description:
${jobDescription}

${resolvedResumeText ? `Candidate Resume Text:\n${resolvedResumeText}` : 'See attached candidate resume file.'}`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (resumeFile?.data && !resolvedResumeText) {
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
                  'The candidate full name found in Candidate Details or the resume, or "Applicant" if not listed.',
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
