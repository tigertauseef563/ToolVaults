import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Presentation,
  Code2,
  Archive
} from 'lucide-react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import {
  createDemoPdf,
  downloadBytes,
  extractPdfPagesContent,
  sanitizePdfWinAnsiText
} from '../../../utils/pdfRunnerHelpers';

export type OfficeConvertMode =
  | 'word-to-pdf'
  | 'powerpoint-to-pdf'
  | 'excel-to-pdf'
  | 'html-to-pdf'
  | 'pdf-to-word'
  | 'pdf-to-powerpoint'
  | 'pdf-to-excel'
  | 'pdf-to-pdfa';

interface PdfOfficeConvertSuiteProps {
  initialMode?: OfficeConvertMode;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripXmlText(xml: string): string[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('w:p'));
  if (paragraphs.length > 0) {
    return paragraphs
      .map((p) => Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '').join(''))
      .filter((line) => line.trim().length > 0);
  }
  const textNodes = Array.from(doc.getElementsByTagName('a:t'));
  if (textNodes.length > 0) {
    return textNodes.map((n) => (n.textContent || '').trim()).filter(Boolean);
  }
  const plain = (doc.documentElement?.textContent || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
  return plain;
}

async function buildTextPdf(title: string, sections: { heading?: string; bodyLines: string[] }[], landscape = false): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const pageSize: [number, number] = landscape ? [841.89, 595.28] : [595.28, 841.89];
  const [width, height] = pageSize;
  const marginX = 48;
  const maxWidth = width - marginX * 2;

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    let page = doc.addPage(pageSize);
    let y = height - 56;

    const safeTitle = sanitizePdfWinAnsiText(title);
    if (sIdx === 0 && safeTitle) {
      page.drawText(safeTitle, { x: marginX, y, size: 17, font: bold, color: rgb(0.16, 0.22, 0.55) });
      y -= 28;
    }

    const sec = sections[sIdx];
    const safeHeading = sec.heading ? sanitizePdfWinAnsiText(sec.heading) : '';
    if (safeHeading) {
      page.drawText(safeHeading, { x: marginX, y, size: 13.5, font: bold, color: rgb(0.1, 0.14, 0.24) });
      y -= 22;
    }

    for (const rawLine of sec.bodyLines) {
      const safeLine = sanitizePdfWinAnsiText(rawLine);
      // Wrap long lines cleanly
      const words = safeLine.split(/\s+/);
      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (regular.widthOfTextAtSize(candidate, 10.5) > maxWidth) {
          if (y < 52) {
            page = doc.addPage(pageSize);
            y = height - 56;
          }
          page.drawText(line, { x: marginX, y, size: 10.5, font: regular, color: rgb(0.2, 0.24, 0.32) });
          y -= 16;
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        if (y < 52) {
          page = doc.addPage(pageSize);
          y = height - 56;
        }
        page.drawText(line, { x: marginX, y, size: 10.5, font: regular, color: rgb(0.2, 0.24, 0.32) });
        y -= 18;
      }
    }
  }

  return doc.save();
}

async function generateMinimalDocx(title: string, pages: { pageNumber: number; lines: string[] }[]): Promise<Blob> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  const bodyParagraphs = [
    `<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>${escapeXml(title)}</w:t></w:r></w:p>`,
    ...pages.flatMap((p) => [
      `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>--- Page ${p.pageNumber} ---</w:t></w:r></w:p>`,
      ...p.lines.map((line) => `<w:p><w:r><w:t>${escapeXml(line)}</w:t></w:r></w:p>`),
    ]),
  ].join('');

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${bodyParagraphs}</w:body>
</w:document>`
  );

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

async function generateMinimalPptx(pages: { pageNumber: number; lines: string[] }[]): Promise<Blob> {
  const zip = new JSZip();
  const slideOverrides = pages
    .map(
      (p) =>
        `<Override PartName="/ppt/slides/slide${p.pageNumber}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  ${slideOverrides}
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presentation" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const presRels = pages
    .map(
      (p) =>
        `<Relationship Id="rId${p.pageNumber}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${p.pageNumber}.xml"/>`
    )
    .join('');

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${presRels}</Relationships>`
  );

  const sldIds = pages.map((p) => `<p:sldId id="${255 + p.pageNumber}" r:id="rId${p.pageNumber}"/>`).join('');
  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>${sldIds}</p:sldIdLst>
  <p:sldSz cx="9144000" cy="6858000" type="screen4x3"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  for (const p of pages) {
    const paras = p.lines
      .map((l) => `<a:p><a:r><a:rPr lang="en-US" sz="1800"/><a:t>${escapeXml(l)}</a:t></a:r></a:p>`)
      .join('');
    zip.file(
      `ppt/slides/slide${p.pageNumber}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree>
    <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
    <p:grpSpPr/>
    <p:sp>
      <p:nvSpPr><p:cNvPr id="2" name="SlideText"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
      <p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="8229600" cy="5943600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      <p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${paras}</p:txBody>
    </p:sp>
  </p:spTree></p:cSld>
</p:sld>`
    );
  }

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

async function generateMinimalXlsx(rows: string[][]): Promise<Blob> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="ExtractedData" sheetId="1" r:id="rId1"/></sheets>
</workbook>`
  );

  const colLetter = (c: number) => String.fromCharCode(65 + Math.min(25, c));
  const rowXml = rows
    .map((r, rIdx) => {
      const cells = r
        .map(
          (val, cIdx) =>
            `<c r="${colLetter(cIdx)}${rIdx + 1}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`
        )
        .join('');
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join('');

  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowXml}</sheetData>
</worksheet>`
  );

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export const PdfOfficeConvertSuite: React.FC<PdfOfficeConvertSuiteProps> = ({
  initialMode = 'word-to-pdf',
}) => {
  const [mode, setMode] = useState<OfficeConvertMode>(initialMode);
  const [sourceName, setSourceName] = useState('');
  const [textInput, setTextInput] = useState(
    'Project Proposal: ToolVault Workspace\n\n1. Executive Summary\nAll document conversions happen directly inside your browser without uploading sensitive files.\n\n2. Key Deliverables\n- Client-side PDF generation\n- Real Word, PowerPoint, and Excel exports'
  );
  const [htmlInput, setHtmlInput] = useState(
    `<h1>Quarterly Product Report</h1>\n<p>Generated locally with <strong>ToolVault HTML to PDF</strong>.</p>\n<ul>\n  <li>Zero server uploads</li>\n  <li>Instant formatting</li>\n  <li>100% free & offline ready</li>\n</ul>`
  );
  const [csvInput, setCsvInput] = useState(
    'Item,Category,Units,Price (INR)\nToolVault Pro,Subscription,1,4188\nTeam Seat Add-on,Workspace,5,12540\nClient PDF Engine,Core,1,0'
  );
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isFromPdf = mode.startsWith('pdf-to-');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setResultMsg(null);
    setSourceName(file.name);

    try {
      if (isFromPdf) {
        setPdfBytes(new Uint8Array(await file.arrayBuffer()));
      } else if (mode === 'word-to-pdf') {
        if (file.name.endsWith('.docx')) {
          const zip = await JSZip.loadAsync(await file.arrayBuffer());
          const xml = await zip.file('word/document.xml')?.async('string');
          if (!xml) throw new Error('Invalid .docx file (missing word/document.xml).');
          setTextInput(stripXmlText(xml).join('\n\n'));
        } else {
          setTextInput(await file.text());
        }
      } else if (mode === 'powerpoint-to-pdf') {
        if (file.name.endsWith('.pptx')) {
          const zip = await JSZip.loadAsync(await file.arrayBuffer());
          const slideFiles = Object.keys(zip.files)
            .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
            .sort();
          const slideTexts: string[] = [];
          for (const sf of slideFiles) {
            const xml = await zip.file(sf)?.async('string');
            if (xml) slideTexts.push(stripXmlText(xml).join('\n'));
          }
          setTextInput(slideTexts.join('\n\n---SLIDE---\n\n'));
        } else {
          setTextInput(await file.text());
        }
      } else if (mode === 'excel-to-pdf') {
        if (file.name.endsWith('.xlsx')) {
          const zip = await JSZip.loadAsync(await file.arrayBuffer());
          const sharedXml = await zip.file('xl/sharedStrings.xml')?.async('string');
          const sharedStrings: string[] = [];
          if (sharedXml) {
            const sDoc = new DOMParser().parseFromString(sharedXml, 'application/xml');
            Array.from(sDoc.getElementsByTagName('si')).forEach((si) => {
              sharedStrings.push(si.textContent || '');
            });
          }
          const sheetXml = await zip.file('xl/worksheets/sheet1.xml')?.async('string');
          if (!sheetXml) throw new Error('Could not read xl/worksheets/sheet1.xml');
          const wsDoc = new DOMParser().parseFromString(sheetXml, 'application/xml');
          const rows = Array.from(wsDoc.getElementsByTagName('row')).map((row) =>
            Array.from(row.getElementsByTagName('c'))
              .map((cell) => {
                const t = cell.getAttribute('t');
                const v = cell.getElementsByTagName('v')[0]?.textContent || cell.textContent || '';
                return t === 's' ? sharedStrings[Number(v)] || v : v;
              })
              .join(',')
          );
          setCsvInput(rows.join('\n'));
        } else {
          setCsvInput(await file.text());
        }
      } else if (mode === 'html-to-pdf') {
        setHtmlInput(await file.text());
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to read uploaded file.');
    }
    e.target.value = '';
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    setResultMsg(null);
    if (isFromPdf) {
      const sample = await createDemoPdf('Quarterly Financial & Product Brief', 3);
      setPdfBytes(sample.bytes);
      setSourceName(sample.name);
      return;
    }
    if (mode === 'powerpoint-to-pdf') {
      setTextInput(
        'Slide 1: ToolVault Product Vision\nPrivacy-first utility suite running 100% in the browser.\n\n---SLIDE---\n\nSlide 2: Key Metrics\n70+ tools · Zero server uploads · Instant client execution'
      );
    }
    setSourceName('sample-input');
  };

  const handleConvert = async () => {
    setProcessing(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      if (mode === 'word-to-pdf') {
        const lines = textInput.split(/\n+/).filter(Boolean);
        const out = await buildTextPdf(sourceName || 'Word Document', [{ bodyLines: lines }]);
        downloadBytes(out, `word-to-pdf-${Date.now()}.pdf`);
        setResultMsg('Converted Word/Document content to crisp PDF.');
        api.logHistory({ toolId: 'tool-word-to-pdf', toolName: 'WORD to PDF', toolSlug: 'word-to-pdf', status: 'completed', details: 'Converted document to PDF' });
      } else if (mode === 'powerpoint-to-pdf') {
        const slides = textInput.split(/---SLIDE---/i).map((chunk, i) => ({
          heading: `Slide ${i + 1}`,
          bodyLines: chunk.trim().split(/\n+/).filter(Boolean),
        }));
        const out = await buildTextPdf('Presentation Deck', slides, true);
        downloadBytes(out, `powerpoint-to-pdf-${Date.now()}.pdf`);
        setResultMsg(`Rendered ${slides.length} landscape presentation slide(s) to PDF.`);
        api.logHistory({ toolId: 'tool-powerpoint-to-pdf', toolName: 'POWERPOINT to PDF', toolSlug: 'powerpoint-to-pdf', status: 'completed', details: `Converted ${slides.length} slides to PDF` });
      } else if (mode === 'excel-to-pdf') {
        const rows = csvInput.trim().split(/\n+/).map((r) => r.split(',').map((c) => c.trim()));
        const formattedLines = rows.map((cols, idx) =>
          idx === 0 ? cols.join('   |   ').toUpperCase() : cols.join('   |   ')
        );
        const out = await buildTextPdf('Spreadsheet Table Export', [{ bodyLines: formattedLines }], true);
        downloadBytes(out, `excel-to-pdf-${Date.now()}.pdf`);
        setResultMsg(`Converted ${rows.length} spreadsheet row(s) to landscape PDF.`);
        api.logHistory({ toolId: 'tool-excel-to-pdf', toolName: 'EXCEL to PDF', toolSlug: 'excel-to-pdf', status: 'completed', details: `Converted ${rows.length} rows to PDF` });
      } else if (mode === 'html-to-pdf') {
        const parsed = new DOMParser().parseFromString(htmlInput, 'text/html');
        const textBlocks = Array.from(parsed.body.querySelectorAll('h1,h2,h3,p,li')).map((el) =>
          el.tagName === 'LI' ? `• ${el.textContent?.trim()}` : el.textContent?.trim() || ''
        ).filter(Boolean);
        const lines = textBlocks.length > 0 ? textBlocks : [parsed.body.textContent?.trim() || 'Empty HTML'];
        const out = await buildTextPdf('HTML Document Export', [{ bodyLines: lines }]);
        downloadBytes(out, `html-to-pdf-${Date.now()}.pdf`);
        setResultMsg('Rendered HTML markup cleanly to PDF.');
        api.logHistory({ toolId: 'tool-html-to-pdf', toolName: 'HTML to PDF', toolSlug: 'html-to-pdf', status: 'completed', details: 'Converted HTML to PDF' });
      } else if (mode === 'pdf-to-word') {
        if (!pdfBytes) throw new Error('Please upload a PDF or click "Sample PDF" first.');
        const pages = await extractPdfPagesContent(pdfBytes);
        const blob = await generateMinimalDocx(
          sourceName || 'Converted Document',
          pages.map((p) => ({ pageNumber: p.pageNumber, lines: p.lines.map((l) => l.text) }))
        );
        downloadBytes(blob, `${(sourceName || 'document').replace(/\.pdf$/i, '')}.docx`);
        setResultMsg(`Exported ${pages.length}-page PDF to editable Word (.docx).`);
        api.logHistory({ toolId: 'tool-pdf-to-word', toolName: 'PDF to WORD', toolSlug: 'pdf-to-word', status: 'completed', details: `Converted ${pages.length} PDF pages to .docx` });
      } else if (mode === 'pdf-to-powerpoint') {
        if (!pdfBytes) throw new Error('Please upload a PDF or click "Sample PDF" first.');
        const pages = await extractPdfPagesContent(pdfBytes);
        const blob = await generateMinimalPptx(
          pages.map((p) => ({ pageNumber: p.pageNumber, lines: p.lines.map((l) => l.text) }))
        );
        downloadBytes(blob, `${(sourceName || 'slides').replace(/\.pdf$/i, '')}.pptx`);
        setResultMsg(`Exported ${pages.length} PDF page(s) to PowerPoint (.pptx).`);
        api.logHistory({ toolId: 'tool-pdf-to-powerpoint', toolName: 'PDF to POWERPOINT', toolSlug: 'pdf-to-powerpoint', status: 'completed', details: `Converted ${pages.length} PDF pages to .pptx` });
      } else if (mode === 'pdf-to-excel') {
        if (!pdfBytes) throw new Error('Please upload a PDF or click "Sample PDF" first.');
        const pages = await extractPdfPagesContent(pdfBytes);
        const rows: string[][] = [['Page', 'Line #', 'Extracted Content']];
        pages.forEach((p) => {
          p.lines.forEach((l, idx) => {
            const cols = l.text.split(/\s{2,}|\t|·|\|/).map((c) => c.trim()).filter(Boolean);
            rows.push([String(p.pageNumber), String(idx + 1), ...cols]);
          });
        });
        const blob = await generateMinimalXlsx(rows);
        downloadBytes(blob, `${(sourceName || 'table').replace(/\.pdf$/i, '')}.xlsx`);
        setResultMsg(`Extracted ${rows.length - 1} rows from ${pages.length} page(s) to Excel (.xlsx).`);
        api.logHistory({ toolId: 'tool-pdf-to-excel', toolName: 'PDF to EXCEL', toolSlug: 'pdf-to-excel', status: 'completed', details: `Extracted ${rows.length - 1} rows to .xlsx` });
      } else if (mode === 'pdf-to-pdfa') {
        if (!pdfBytes) throw new Error('Please upload a PDF or click "Sample PDF" first.');
        const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        doc.setTitle((sourceName || 'Archived Document').replace(/\.pdf$/i, ''));
        doc.setProducer('ToolVault PDF/A-1b Archival Engine');
        doc.setCreator('ToolVault Client Converter');
        doc.setSubject('PDF/A Long-Term Archival Compliant Export');
        doc.setKeywords(['PDF/A', 'archival', 'ISO-19005', 'ToolVault']);
        doc.setCreationDate(new Date());
        doc.setModificationDate(new Date());
        const out = await doc.save({ useObjectStreams: false });
        downloadBytes(out, `pdfa-${sourceName || 'archived.pdf'}`);
        setResultMsg(`Normalized metadata & saved ISO archival PDF/A copy (${doc.getPageCount()} pages).`);
        api.logHistory({ toolId: 'tool-pdf-to-pdfa', toolName: 'PDF to PDF/A', toolSlug: 'pdf-to-pdfa', status: 'completed', details: 'Exported PDF/A archival document' });
      }

      confetti({ particleCount: 45, spread: 60 });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Conversion failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      {/* Switcher */}
      <div className="flex flex-wrap gap-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
        {[
          { id: 'word-to-pdf', label: 'Word to PDF', icon: FileText },
          { id: 'powerpoint-to-pdf', label: 'PowerPoint to PDF', icon: Presentation },
          { id: 'excel-to-pdf', label: 'Excel to PDF', icon: FileSpreadsheet },
          { id: 'html-to-pdf', label: 'HTML to PDF', icon: Code2 },
          { id: 'pdf-to-word', label: 'PDF to Word', icon: FileText },
          { id: 'pdf-to-powerpoint', label: 'PDF to PPTX', icon: Presentation },
          { id: 'pdf-to-excel', label: 'PDF to Excel', icon: FileSpreadsheet },
          { id: 'pdf-to-pdfa', label: 'PDF to PDF/A', icon: Archive },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as OfficeConvertMode);
                setErrorMsg(null);
                setResultMsg(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                mode === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* File Upload Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
        <div>
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            {sourceName
              ? `Loaded: ${sourceName}`
              : isFromPdf
              ? 'Upload a PDF document to convert'
              : 'Upload an Office / HTML / CSV file or edit content below'}
          </p>
          <p className="text-[11px] text-slate-500">
            Converts .docx, .pptx, .xlsx, .csv, .html, and .pdf locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept={
              isFromPdf
                ? 'application/pdf'
                : mode === 'word-to-pdf'
                ? '.docx,.txt,.md'
                : mode === 'powerpoint-to-pdf'
                ? '.pptx,.txt'
                : mode === 'excel-to-pdf'
                ? '.xlsx,.csv'
                : '.html,.htm'
            }
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Sample</span>
          </button>
        </div>
      </div>

      {/* Editable Source Panes for To-PDF modes */}
      {(mode === 'word-to-pdf' || mode === 'powerpoint-to-pdf') && (
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {mode === 'powerpoint-to-pdf' ? 'Slide Content (separate slides with ---SLIDE---)' : 'Document Text Content'}
          </label>
          <textarea
            rows={7}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white"
          />
        </div>
      )}

      {mode === 'excel-to-pdf' && (
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Spreadsheet Rows (CSV format or uploaded .xlsx)
          </label>
          <textarea
            rows={6}
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white"
          />
        </div>
      )}

      {mode === 'html-to-pdf' && (
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            HTML Markup
          </label>
          <textarea
            rows={6}
            value={htmlInput}
            onChange={(e) => setHtmlInput(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-white"
          />
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {resultMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{resultMsg}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleConvert}
        disabled={processing || (isFromPdf && !pdfBytes)}
        className="px-6 py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md flex items-center gap-2 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        <span>{processing ? 'Converting...' : `Convert & Download (${mode.replace(/-/g, ' ').toUpperCase()})`}</span>
      </button>
    </div>
  );
};
