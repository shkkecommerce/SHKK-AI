import { jsPDF } from 'jspdf';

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
  resumeSummary: string;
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
  doc.setFontSize(10);
  const subtitleParts = [
    params.targetRole,
    params.companyName ? params.companyName : null,
    params.email ? params.email : null,
  ].filter(Boolean);
  doc.text(subtitleParts.join('  ·  '), marginX + 38, cursorY + 23);

  cursorY += 42;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 26;

  // Section 1: Tailored Resume Summary
  doc.setTextColor(140, 82, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PROFESSIONAL RESUME SUMMARY', marginX, cursorY);
  cursorY += 16;

  doc.setTextColor(24, 22, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const summaryLines = doc.splitTextToSize(params.resumeSummary.trim(), maxLineWidth) as string[];
  for (const line of summaryLines) {
    ensureSpace(16);
    doc.text(line, marginX, cursorY);
    cursorY += 15;
  }

  cursorY += 18;
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 26;

  // Section 2: Personalized Cover Letter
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

  const safeRole = (params.targetRole || 'Tailored')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  doc.save(`shkk-ai-${safeRole || 'application'}.pdf`);
}
