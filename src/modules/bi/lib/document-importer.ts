/**
 * MK Admin ERP — Document & Slip Template Importer
 * Supports high-resolution raster images (PNG, JPG, WEBP, SVG)
 * and multi-page vector PDF documents converted client-side into canvas backdrops.
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';

// Configure local Vite worker bundle for offline/on-premise enterprise environments
if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

export interface ImportedDocumentResult {
  type: 'image' | 'pdf';
  fileName: string;
  dataUrl: string;
  width: number;
  height: number;
  numPages?: number;
  currentPage?: number;
}

/**
 * Read any image file (PNG, JPG, WEBP, SVG) and return dataUrl with natural dimensions
 */
export function readImageFile(file: File): Promise<ImportedDocumentResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        resolve({
          type: 'image',
          fileName: file.name,
          dataUrl,
          width: img.naturalWidth || 794,
          height: img.naturalHeight || 1123,
        });
      };
      img.onerror = () => reject(new Error('Failed to decode image dimensions'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Render a page of a PDF file onto an off-screen canvas and export as high-res PNG
 */
export async function readPdfFile(
  file: File,
  pageNumber: number = 1,
  targetDpiScale: number = 2.0
): Promise<ImportedDocumentResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/cmaps/',
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const targetPage = Math.min(Math.max(1, pageNumber), numPages);

  const page = await pdfDoc.getPage(targetPage);
  const unscaledViewport = page.getViewport({ scale: 1.0 });

  // Render at scale for crisp readability when zoomed or printed
  const viewport = page.getViewport({ scale: targetDpiScale });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D rendering canvas context');

  // Paint white page background before rendering vector contents
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
    canvas: canvas,
  };

  await page.render(renderContext).promise;

  const dataUrl = canvas.toDataURL('image/png', 0.95);

  return {
    type: 'pdf',
    fileName: file.name,
    dataUrl,
    width: Math.round(unscaledViewport.width),
    height: Math.round(unscaledViewport.height),
    numPages,
    currentPage: targetPage,
  };
}

/**
 * Universal document loader: automatically branches based on mime-type / file extension
 */
export async function importDocumentFile(
  file: File,
  pageNumber: number = 1
): Promise<ImportedDocumentResult> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    return await readPdfFile(file, pageNumber);
  }
  return await readImageFile(file);
}

/**
 * Extracts exact vector text lines with real coordinates directly from a PDF page
 * without any lossy OCR approximations when vector text is available.
 */
export async function extractPdfTextElements(
  file: File,
  pageNumber: number = 1,
  targetCanvasWidth: number = 794,
  targetCanvasHeight: number = 1123
): Promise<{ fullText: string; elements: any[]; rawItemsCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/cmaps/',
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const targetPage = Math.min(Math.max(1, pageNumber), pdfDoc.numPages);
  const page = await pdfDoc.getPage(targetPage);
  const unscaledViewport = page.getViewport({ scale: 1.0 });
  const textContent = await page.getTextContent();

  const scaleX = targetCanvasWidth / unscaledViewport.width;
  const scaleY = targetCanvasHeight / unscaledViewport.height;

  const rawItems = (textContent.items || []).filter(
    (item: any) => item.str && item.str.trim().length > 0
  );

  if (rawItems.length === 0) {
    return { fullText: '', elements: [], rawItemsCount: 0 };
  }

  // Group items that belong to the same visual line (similar Y coordinate within 5px)
  interface LineGroup {
    y: number;
    fontSize: number;
    items: { str: string; x: number; width: number }[];
  }

  const lineGroups: LineGroup[] = [];

  for (const item of rawItems as any[]) {
    const tx = item.transform[4];
    const ty = item.transform[5];
    const itemFontSize = Math.max(
      9,
      Math.round(Math.abs(item.transform[0] || item.height || 12) * scaleY)
    );
    const topY = Math.round((unscaledViewport.height - ty) * scaleY - itemFontSize);
    const itemX = Math.round(tx * scaleX);
    const itemWidth = Math.max(10, Math.round((item.width || 20) * scaleX));

    const existing = lineGroups.find((g) => Math.abs(g.y - topY) <= 5);
    if (existing) {
      existing.items.push({ str: item.str, x: itemX, width: itemWidth });
      existing.fontSize = Math.max(existing.fontSize, itemFontSize);
    } else {
      lineGroups.push({
        y: topY,
        fontSize: itemFontSize,
        items: [{ str: item.str, x: itemX, width: itemWidth }],
      });
    }
  }

  lineGroups.sort((a, b) => a.y - b.y);

  const elements: any[] = [];
  let zIndex = 10;

  for (let idx = 0; idx < lineGroups.length; idx++) {
    const grp = lineGroups[idx];
    grp.items.sort((a, b) => a.x - b.x);

    let combinedText = '';
    let minX = grp.items[0].x;
    let maxX = grp.items[0].x + grp.items[0].width;

    for (let i = 0; i < grp.items.length; i++) {
      const it = grp.items[i];
      if (i > 0) {
        const prev = grp.items[i - 1];
        if (it.x - (prev.x + prev.width) > 3) {
          combinedText += ' ';
        }
      }
      combinedText += it.str;
      if (it.x < minX) minX = it.x;
      if (it.x + it.width > maxX) maxX = it.x + it.width;
    }

    const cleanStr = combinedText.trim();
    if (!cleanStr) continue;

    const blockWidth = Math.min(targetCanvasWidth - minX - 10, Math.max(40, maxX - minX));
    const blockHeight = Math.max(18, Math.round(grp.fontSize * 1.4));
    const isHeading = grp.fontSize >= 14 || (cleanStr.toUpperCase() === cleanStr && cleanStr.length > 5);

    let textAlign: 'left' | 'center' | 'right' = 'left';
    const centerDist = Math.abs(minX + blockWidth / 2 - targetCanvasWidth / 2);
    if (centerDist < 40) {
      textAlign = 'center';
    } else if (minX > targetCanvasWidth * 0.6) {
      textAlign = 'right';
    }

    elements.push({
      id: `el_pdf_${Date.now()}_${idx}`,
      type: 'text',
      staticText: cleanStr,
      x: Math.max(15, minX),
      y: Math.max(15, grp.y),
      width: blockWidth,
      height: blockHeight,
      fontSize: grp.fontSize,
      fontFamily: 'Inter, sans-serif',
      fontWeight: isHeading ? 'bold' : 'normal',
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign,
      textTransform: 'none',
      color: '#111827',
      backgroundColor: 'transparent',
      zIndex: zIndex++,
      format: 'text',
    });
  }

  const fullText = elements.map((e) => e.staticText).filter(Boolean).join('\n\n');

  return {
    fullText,
    elements,
    rawItemsCount: rawItems.length,
  };
}

