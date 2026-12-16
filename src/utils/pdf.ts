import { jsPDF } from 'jspdf';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pageTexts.push(strings.join(' '));
  }

  return pageTexts.join('\n\n').trim();
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the text file.'));
    reader.readAsText(file);
  });
}

export function generateApplicationPdf(params: {
  candidateName: string;
  targetRole: string;
  companyName?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  portfolio?: string;
  resumeSummary?: string;
  atsCvText?: string;
  coverLetter: string;
}): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const maxLineWidth = pageWidth - marginX * 2;
  let cursorY = 58;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > pageHeight - 56) {
      doc.addPage();
      cursorY = 58;
    }
  };

  // Header bar
  doc.setFillColor(18, 14, 12);
  doc.rect(marginX, cursorY - 6, 26, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('S', marginX + 8.5, cursorY + 12);

  doc.setTextColor(18, 16, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(params.candidateName || 'Application Package', marginX + 38, cursorY + 8);

  doc.setTextColor(100, 95, 90);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const subtitleParts = [
    params.targetRole,
    params.companyName ? params.companyName : null,
    params.location ? params.location : null,
    params.email ? params.email : null,
    params.phone ? params.phone : null,
  ].filter(Boolean);
  const subtitleLines = doc.splitTextToSize(
    subtitleParts.join('  ·  '),
    maxLineWidth - 38
  ) as string[];
  doc.text(subtitleLines, marginX + 38, cursorY + 23);

  const linkParts = [params.linkedin, params.portfolio].filter(Boolean);
  if (linkParts.length > 0) {
    doc.setFontSize(8.5);
    doc.text(
      linkParts.join('  ·  '),
      marginX + 38,
      cursorY + 23 + subtitleLines.length * 12
    );
    cursorY += 12;
  }

  cursorY += 34 + Math.max(0, subtitleLines.length - 1) * 12;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 26;

  // Optional Section 1: Tailored Resume Summary
  if (params.resumeSummary?.trim()) {
    doc.setTextColor(140, 82, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('PROFESSIONAL RESUME SUMMARY', marginX, cursorY);
    cursorY += 16;

    doc.setTextColor(24, 22, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    const summaryLines = doc.splitTextToSize(
      params.resumeSummary.trim(),
      maxLineWidth
    ) as string[];
    for (const line of summaryLines) {
      ensureSpace(16);
      doc.text(line, marginX, cursorY);
      cursorY += 15;
    }

    cursorY += 18;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 26;
  }

  // Optional Section 2: ATS CV Text
  if (params.atsCvText?.trim()) {
    ensureSpace(36);
    doc.setTextColor(140, 82, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('ATS-OPTIMIZED CV', marginX, cursorY);
    cursorY += 18;

    doc.setTextColor(24, 22, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);

    const cvParagraphs = params.atsCvText.trim().split(/\n\s*\n/);
    for (const paragraph of cvParagraphs) {
      const lines = doc.splitTextToSize(paragraph.trim(), maxLineWidth) as string[];
      for (const line of lines) {
        ensureSpace(15);
        doc.text(line, marginX, cursorY);
        cursorY += 14;
      }
      cursorY += 8;
    }

    cursorY += 12;
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 26;
  }

  // Cover Letter
  if (params.coverLetter?.trim()) {
    ensureSpace(36);
    doc.setTextColor(140, 82, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('PERSONALIZED COVER LETTER', marginX, cursorY);
    cursorY += 18;

    doc.setTextColor(24, 22, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);

    const paragraphs = params.coverLetter.trim().split(/\n\s*\n/);
    for (const paragraph of paragraphs) {
      const lines = doc.splitTextToSize(paragraph.trim(), maxLineWidth) as string[];
      for (const line of lines) {
        ensureSpace(16);
        doc.text(line, marginX, cursorY);
        cursorY += 15;
      }
      cursorY += 9;
    }
  }

  const safeRole = (params.targetRole || 'Tailored')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  doc.save(`shkk-ai-${safeRole || 'application'}.pdf`);
}
