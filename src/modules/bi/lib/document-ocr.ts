/**
 * MK Admin ERP — Universal Document OCR, Layout & CSS Style Detection Engine
 * Uses client-side WebAssembly OCR (Tesseract.js) combined with Canvas 2D pixel sampling
 * to automatically detect:
 * 1. Background CSS colors (e.g. Royal Blue #2563eb banners, footer cards, header ribbons)
 * 2. Text contrast colors (e.g. White text on colored banners, dark text on white)
 * 3. Border radius (rounded card/banner corners vs rectangular tables)
 * 4. Text alignment (centered banners vs left-aligned key-value fields)
 * 5. Vertical side border accent lines and divider strips
 * 6. Changeable fields (Insurance certificates, policy numbers, member names, start/end dates, HR letters, vouchers)
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { createWorker } from 'tesseract.js';
import type { BoundingBoxElement } from '../components/document-template-designer';

export interface ExtractedStyledBlock {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  textAlign: 'left' | 'center' | 'right';
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  padding: number;
  isBanner: boolean;
  isTable: boolean;
}

export interface OcrExtractionResult {
  fullText: string;
  elements: BoundingBoxElement[];
  detectedFields: {
    original: string;
    fieldKey: string;
    tag: string;
    label: string;
  }[];
}

/**
 * Convert RGB values to 6-character Hex string
 */
function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Sample pixels inside and around a bounding box to detect true background color,
 * text color, and border radius
 */
export function sampleRegionStyles(
  ctx: CanvasRenderingContext2D,
  bbox: { x0: number; y0: number; x1: number; y1: number },
  scaleX: number,
  _scaleY: number
): {
  backgroundColor: string;
  color: string;
  borderRadius: number;
  isBanner: boolean;
  fontWeight: 'normal' | 'bold';
} {
  const canvasW = ctx.canvas.width;
  const canvasH = ctx.canvas.height;

  const x0 = Math.max(0, Math.min(canvasW - 2, Math.round(bbox.x0)));
  const y0 = Math.max(0, Math.min(canvasH - 2, Math.round(bbox.y0)));
  const x1 = Math.max(x0 + 1, Math.min(canvasW - 1, Math.round(bbox.x1)));
  const y1 = Math.max(y0 + 1, Math.min(canvasH - 1, Math.round(bbox.y1)));
  const w = x1 - x0;
  const h = y1 - y0;

  try {
    const imgData = ctx.getImageData(x0, y0, w, h).data;

    // 1. Sample outer perimeter pixels to determine background
    let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;
    const stepX = Math.max(1, Math.floor(w / 16));
    const stepY = Math.max(1, Math.floor(h / 8));

    // Top & bottom perimeter
    for (let px = 0; px < w; px += stepX) {
      const topIdx = (0 * w + px) * 4;
      bgR += imgData[topIdx];
      bgG += imgData[topIdx + 1];
      bgB += imgData[topIdx + 2];
      bgCount++;

      const botIdx = ((h - 1) * w + px) * 4;
      bgR += imgData[botIdx];
      bgG += imgData[botIdx + 1];
      bgB += imgData[botIdx + 2];
      bgCount++;
    }

    // Left & right perimeter
    for (let py = 0; py < h; py += stepY) {
      const leftIdx = (py * w + 0) * 4;
      bgR += imgData[leftIdx];
      bgG += imgData[leftIdx + 1];
      bgB += imgData[leftIdx + 2];
      bgCount++;

      const rightIdx = (py * w + (w - 1)) * 4;
      bgR += imgData[rightIdx];
      bgG += imgData[rightIdx + 1];
      bgB += imgData[rightIdx + 2];
      bgCount++;
    }

    const avgBgR = Math.round(bgR / Math.max(1, bgCount));
    const avgBgG = Math.round(bgG / Math.max(1, bgCount));
    const avgBgB = Math.round(bgB / Math.max(1, bgCount));

    // Determine if background is colored (not white/near-white)
    const isLightWhiteBg = avgBgR > 230 && avgBgG > 230 && avgBgB > 230;
    const hasColorHue =
      Math.abs(avgBgR - avgBgG) > 18 ||
      Math.abs(avgBgR - avgBgB) > 18 ||
      Math.abs(avgBgG - avgBgB) > 18;
    const isColoredBg = !isLightWhiteBg && (hasColorHue || avgBgR < 210 || avgBgG < 210 || avgBgB < 210);

    // 2. Sample text glyph pixels (pixels with high contrast to background)
    let textR = 0, textG = 0, textB = 0, textCount = 0;
    for (let py = Math.floor(h * 0.2); py < Math.floor(h * 0.8); py += Math.max(1, Math.floor(h / 12))) {
      for (let px = Math.floor(w * 0.1); px < Math.floor(w * 0.9); px += Math.max(1, Math.floor(w / 24))) {
        const idx = (py * w + px) * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];

        const diff = Math.abs(r - avgBgR) + Math.abs(g - avgBgG) + Math.abs(b - avgBgB);
        if (diff > 75) {
          textR += r;
          textG += g;
          textB += b;
          textCount++;
        }
      }
    }

    let finalBg = 'transparent';
    let finalColor = '#111827';
    let borderRadius = 0;
    const isBanner = isColoredBg && w * scaleX > 320;

    if (isColoredBg) {
      finalBg = rgbToHex(avgBgR, avgBgG, avgBgB);
      // Brightness calculation for text contrast
      const bgBrightness = (avgBgR * 299 + avgBgG * 587 + avgBgB * 114) / 1000;
      finalColor = bgBrightness < 165 ? '#ffffff' : '#0f172a';
      borderRadius = isBanner ? 12 : 6;
    } else if (textCount > 0) {
      const avgTextR = Math.round(textR / textCount);
      const avgTextG = Math.round(textG / textCount);
      const avgTextB = Math.round(textB / textCount);

      // If text has a distinctive brand color (e.g. blue or green headers on white background)
      const textHue = Math.abs(avgTextR - avgTextB) > 35 || Math.abs(avgTextG - avgTextB) > 35;
      if (textHue && (avgTextR < 180 || avgTextG < 180 || avgTextB < 180)) {
        finalColor = rgbToHex(avgTextR, avgTextG, avgTextB);
      }
    }

    return {
      backgroundColor: finalBg,
      color: finalColor,
      borderRadius,
      isBanner,
      fontWeight: isBanner ? 'bold' : 'normal',
    };
  } catch {
    return {
      backgroundColor: 'transparent',
      color: '#111827',
      borderRadius: 0,
      isBanner: false,
      fontWeight: 'normal',
    };
  }
}

/**
 * Detect vertical accent border lines (e.g. Nyala blue border bars down the sides)
 */
function detectVerticalAccentLines(
  ctx: CanvasRenderingContext2D,
  targetCanvasWidth: number,
  _targetCanvasHeight: number,
  scaleX: number,
  scaleY: number
): BoundingBoxElement[] {
  const lines: BoundingBoxElement[] = [];
  const canvasW = ctx.canvas.width;
  const canvasH = ctx.canvas.height;

  try {
    // Check left vertical strip (x around 3% to 8% of image)
    const leftX = Math.round(canvasW * 0.05);
    const rightX = Math.round(canvasW * 0.95);

    // Sample along left vertical line
    let leftColoredCount = 0;
    let leftR = 0, leftG = 0, leftB = 0;
    const testPoints = 25;

    for (let i = 0; i < testPoints; i++) {
      const y = Math.round((canvasH * 0.15) + (canvasH * 0.7 * (i / testPoints)));
      const pixel = ctx.getImageData(leftX, y, 1, 1).data;
      const isWhite = pixel[0] > 230 && pixel[1] > 230 && pixel[2] > 230;
      if (!isWhite && (pixel[0] < 200 || pixel[1] < 200 || pixel[2] < 200)) {
        leftColoredCount++;
        leftR += pixel[0];
        leftG += pixel[1];
        leftB += pixel[2];
      }
    }

    // If more than 60% of vertical test points have solid colored accent line
    if (leftColoredCount >= testPoints * 0.6) {
      const lineColor = rgbToHex(
        leftR / leftColoredCount,
        leftG / leftColoredCount,
        leftB / leftColoredCount
      );

      // Left Accent Line
      lines.push({
        id: `el_line_left_${Date.now()}`,
        type: 'line',
        staticText: '',
        x: Math.max(30, Math.round(leftX * scaleX)),
        y: Math.round(canvasH * 0.12 * scaleY),
        width: 3,
        height: Math.round(canvasH * 0.76 * scaleY),
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: lineColor,
        backgroundColor: lineColor,
        borderWidth: 0,
        borderRadius: 2,
        padding: 0,
        zIndex: 5,
        format: 'text',
      });

      // Right Accent Line
      lines.push({
        id: `el_line_right_${Date.now()}`,
        type: 'line',
        staticText: '',
        x: Math.min(targetCanvasWidth - 35, Math.round(rightX * scaleX)),
        y: Math.round(canvasH * 0.12 * scaleY),
        width: 3,
        height: Math.round(canvasH * 0.76 * scaleY),
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: lineColor,
        backgroundColor: lineColor,
        borderWidth: 0,
        borderRadius: 2,
        padding: 0,
        zIndex: 5,
        format: 'text',
      });
    }
  } catch {
    // Graceful fallback
  }

  return lines;
}

export interface DetectedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  backgroundColor: string;
  textColor: string;
  borderRadius: number;
  isDark: boolean;
  type: 'banner' | 'card' | 'footer' | 'table';
}

/**
 * Text normalizer for common OCR scanning artifacts and Amharic headers
 */
export function cleanOcrText(text: string): string {
  if (!text) return '';
  return text
    .replace(/^[‘'"`|•\s-]+/, '')
    .replace(/[\r\f]+/g, '\n')
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Computer Vision Color Segmentation:
 * Scans canvas pixels to detect horizontal colored banners, rounded cards, and footer bands.
 */
function detectColoredRegions(
  ctx: CanvasRenderingContext2D,
  imgW: number,
  imgH: number
): DetectedRegion[] {
  const regions: DetectedRegion[] = [];
  const imgData = ctx.getImageData(0, 0, imgW, imgH).data;

  // 1. Determine base page background color by sampling top/margin pixels
  let pageR = 255, pageG = 255, pageB = 255;
  let marginR = 0, marginG = 0, marginB = 0, marginCount = 0;
  for (let x = Math.floor(imgW * 0.1); x < Math.floor(imgW * 0.9); x += Math.max(1, Math.floor(imgW / 20))) {
    const idx = (Math.floor(imgH * 0.02) * imgW + x) * 4;
    marginR += imgData[idx];
    marginG += imgData[idx + 1];
    marginB += imgData[idx + 2];
    marginCount++;
  }
  if (marginCount > 0) {
    pageR = Math.round(marginR / marginCount);
    pageG = Math.round(marginG / marginCount);
    pageB = Math.round(marginB / marginCount);
  }

  // 2. Scan rows from y=10 to y=imgH-10
  const rowStep = 4;
  const isRowColored: { isColored: boolean; r: number; g: number; b: number; x0: number; x1: number }[] = [];

  for (let y = 0; y < imgH; y += rowStep) {
    let coloredPixels = 0;
    let minX = imgW, maxX = 0;
    let rSum = 0, gSum = 0, bSum = 0;
    const xStep = Math.max(2, Math.floor(imgW / 60));

    // Sample across the row (leaving 5% side margins)
    for (let x = Math.floor(imgW * 0.05); x < Math.floor(imgW * 0.95); x += xStep) {
      const idx = (y * imgW + x) * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];

      const diff = Math.abs(r - pageR) + Math.abs(g - pageG) + Math.abs(b - pageB);
      // If significantly different from page background (e.g. blue banner, brown footer)
      if (diff > 75) {
        coloredPixels++;
        rSum += r;
        gSum += g;
        bSum += b;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }

    const totalSamples = Math.floor((imgW * 0.9) / xStep);
    // If more than 38% of the row width has continuous color fill
    if (coloredPixels > totalSamples * 0.38) {
      isRowColored.push({
        isColored: true,
        r: Math.round(rSum / coloredPixels),
        g: Math.round(gSum / coloredPixels),
        b: Math.round(bSum / coloredPixels),
        x0: minX,
        x1: maxX,
      });
    } else {
      isRowColored.push({ isColored: false, r: 0, g: 0, b: 0, x0: 0, x1: 0 });
    }
  }

  // 3. Cluster continuous colored rows into distinct boxes/banners
  let inBlock = false;
  let startIdx = 0;
  let blockR = 0, blockG = 0, blockB = 0, blockRows = 0;
  let blockX0 = imgW, blockX1 = 0;

  for (let i = 0; i < isRowColored.length; i++) {
    const row = isRowColored[i];
    if (row.isColored) {
      if (!inBlock) {
        inBlock = true;
        startIdx = i;
        blockR = 0; blockG = 0; blockB = 0; blockRows = 0;
        blockX0 = imgW; blockX1 = 0;
      }
      blockR += row.r;
      blockG += row.g;
      blockB += row.b;
      blockRows++;
      if (row.x0 < blockX0) blockX0 = row.x0;
      if (row.x1 > blockX1) blockX1 = row.x1;
    } else if (inBlock) {
      const nextRowColored = i + 1 < isRowColored.length && isRowColored[i + 1].isColored;
      if (!nextRowColored) {
        inBlock = false;
        const y0 = startIdx * rowStep;
        const y1 = (i - 1) * rowStep;
        const h = y1 - y0;

        if (h >= 24) {
          const avgR = Math.round(blockR / blockRows);
          const avgG = Math.round(blockG / blockRows);
          const avgB = Math.round(blockB / blockRows);
          const hex = rgbToHex(avgR, avgG, avgB);
          const lum = (avgR * 299 + avgG * 587 + avgB * 114) / 1000;
          const isDark = lum < 165;
          const w = Math.max(100, blockX1 - blockX0);

          let borderRadius = 0;
          if (w > 200 && h > 28) {
            borderRadius = h > 80 ? 18 : 12;
          }

          regions.push({
            x: Math.max(30, blockX0 - 4),
            y: y0,
            width: Math.min(imgW - 60, w + 8),
            height: h,
            backgroundColor: hex,
            textColor: isDark ? '#ffffff' : '#0f172a',
            borderRadius,
            isDark,
            type: h > 90 ? 'card' : y0 > imgH * 0.85 ? 'footer' : 'banner',
          });
        }
      }
    }
  }

  // Handle block reaching the bottom
  if (inBlock) {
    const y0 = startIdx * rowStep;
    const y1 = (isRowColored.length - 1) * rowStep;
    const h = y1 - y0;
    if (h >= 24) {
      const avgR = Math.round(blockR / Math.max(1, blockRows));
      const avgG = Math.round(blockG / Math.max(1, blockRows));
      const avgB = Math.round(blockB / Math.max(1, blockRows));
      const hex = rgbToHex(avgR, avgG, avgB);
      const lum = (avgR * 299 + avgG * 587 + avgB * 114) / 1000;
      regions.push({
        x: Math.max(30, blockX0 - 4),
        y: y0,
        width: Math.min(imgW - 60, (blockX1 - blockX0) + 8),
        height: h,
        backgroundColor: hex,
        textColor: lum < 165 ? '#ffffff' : '#0f172a',
        borderRadius: 8,
        isDark: lum < 165,
        type: 'footer',
      });
    }
  }

  return regions;
}

/**
 * Universal Multi-Stage Document OCR, Layout & CSS Style Detection Engine
 * Uses Color Region Segmentation + Inverted-Dark-Crop OCR + Masked White-Body OCR
 */
export async function performDocumentOcr(
  imageSource: File | Blob | string,
  targetCanvasWidth: number = 794,
  targetCanvasHeight: number = 1123,
  onProgress?: (percent: number, status: string) => void
): Promise<OcrExtractionResult> {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.min(95, Math.round(m.progress * 100)), m.status);
      } else if (onProgress) {
        onProgress(10, m.status || 'Analyzing document layout & styles...');
      }
    },
  });

  try {
    let imgWidth = targetCanvasWidth;
    let imgHeight = targetCanvasHeight;
    let samplingCanvas: HTMLCanvasElement | null = null;
    let ctx: CanvasRenderingContext2D | null = null;

    if (typeof window !== 'undefined') {
      try {
        const tempImg = new Image();
        const srcUrl =
          typeof imageSource === 'string'
            ? imageSource
            : URL.createObjectURL(imageSource as Blob);

        await new Promise<void>((res) => {
          tempImg.onload = () => {
            imgWidth = tempImg.naturalWidth || targetCanvasWidth;
            imgHeight = tempImg.naturalHeight || targetCanvasHeight;

            samplingCanvas = document.createElement('canvas');
            samplingCanvas.width = imgWidth;
            samplingCanvas.height = imgHeight;
            ctx = samplingCanvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(tempImg, 0, 0);
            }
            res();
          };
          tempImg.onerror = () => res();
          tempImg.src = srcUrl;
        });

        if (typeof imageSource !== 'string') {
          URL.revokeObjectURL(srcUrl);
        }
      } catch {
        // Fallback
      }
    }

    const scaleX = targetCanvasWidth / imgWidth;
    const scaleY = targetCanvasHeight / imgHeight;
    const elements: BoundingBoxElement[] = [];
    let zIndexCounter = 10;

    // 1. Detect genuine horizontal colored banners / header cards and vertical accent lines
    const coloredRegions = ctx ? detectColoredRegions(ctx, imgWidth, imgHeight) : [];
    if (ctx) {
      elements.push(...detectVerticalAccentLines(ctx, targetCanvasWidth, targetCanvasHeight, scaleX, scaleY));
    }

    // 2. Perform OCR on the full document image directly
    if (onProgress) onProgress(35, 'Reading document typography, lines & layout...');
    const ocrData = await worker.recognize(
      samplingCanvas
        ? (samplingCanvas as HTMLCanvasElement).toDataURL('image/png')
        : typeof imageSource === 'string'
        ? imageSource
        : URL.createObjectURL(imageSource as Blob)
    );

    const fullRawText = ocrData.data.text || '';
    const ocrLines: any[] = (ocrData.data as any).lines || [];

    // If lines array is not directly on data, flatten from blocks
    if (ocrLines.length === 0 && (ocrData.data as any).blocks) {
      for (const blk of (ocrData.data as any).blocks) {
        if (blk.paragraphs) {
          for (const p of blk.paragraphs) {
            if (p.lines) ocrLines.push(...p.lines);
          }
        }
      }
    }

    const coveredBannerIdxs = new Set<number>();

    // 3. Convert recognized OCR lines into styled BoundingBoxElements
    for (const line of ocrLines) {
      const clean = cleanOcrText(line.text || '');
      if (!clean || clean.length < 2) continue;

      const bbox = line.bbox || { x0: 40, y0: 60, x1: imgWidth - 40, y1: 85 };
      const x = Math.max(15, Math.round(bbox.x0 * scaleX));
      const y = Math.max(15, Math.round(bbox.y0 * scaleY));
      const width = Math.min(targetCanvasWidth - x - 10, Math.max(40, Math.round((bbox.x1 - bbox.x0) * scaleX)));
      const height = Math.max(16, Math.round((bbox.y1 - bbox.y0) * scaleY));
      const fontSize = Math.max(9, Math.min(36, Math.round(height * 0.75)));

      // Check if this line is situated inside a detected colored banner/card
      let textColor = '#111827';
      coloredRegions.forEach((reg, regIdx) => {
        if (
          bbox.y0 >= reg.y - 12 &&
          bbox.y1 <= reg.y + reg.height + 12 &&
          bbox.x0 >= reg.x - 20 &&
          bbox.x1 <= reg.x + reg.width + 20
        ) {
          coveredBannerIdxs.add(regIdx);
          textColor = reg.textColor;
        }
      });

      const isAllCaps = clean.toUpperCase() === clean && clean.length > 4;
      const isHeader = fontSize >= 14 || isAllCaps;

      // Determine horizontal alignment
      let textAlign: 'left' | 'center' | 'right' = 'left';
      const centerDist = Math.abs(x + width / 2 - targetCanvasWidth / 2);
      if (centerDist < 40) {
        textAlign = 'center';
      } else if (x > targetCanvasWidth * 0.55) {
        textAlign = 'right';
      }

      elements.push({
        id: `el_ocr_line_${Date.now()}_${zIndexCounter++}`,
        type: 'text',
        staticText: clean,
        x,
        y,
        width,
        height,
        fontSize,
        fontFamily: 'Inter, sans-serif',
        fontWeight: isHeader ? 'bold' : 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        textAlign,
        textTransform: 'none',
        color: textColor,
        backgroundColor: 'transparent',
        padding: 3,
        zIndex: zIndexCounter,
        format: 'text',
      });
    }

    // 4. Add colored banner regions as visual container elements
    coloredRegions.forEach((reg, regIdx) => {
      const regW = Math.min(targetCanvasWidth - 40, Math.round(reg.width * scaleX));
      const regX = Math.round(reg.x * scaleX);
      const regY = Math.round(reg.y * scaleY);
      const regH = Math.round(reg.height * scaleY);

      elements.push({
        id: `el_bg_banner_${Date.now()}_${regIdx}`,
        type: 'text',
        staticText: '',
        x: regX,
        y: regY,
        width: regW,
        height: regH,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: reg.textColor,
        backgroundColor: reg.backgroundColor,
        borderRadius: reg.borderRadius,
        zIndex: 2, // Background layer
        format: 'text',
      });
    });

    // 5. Fallback parser if lines array was sparse but text was recognized
    if (elements.length === 0 && fullRawText.trim()) {
      const parsedElements = buildCanvasElementsFromParsedText(
        fullRawText,
        targetCanvasWidth
      );
      elements.push(...parsedElements);
    }

    // Sort elements by Y position
    elements.sort((a, b) => (a.zIndex && b.zIndex && a.zIndex !== b.zIndex ? a.zIndex - b.zIndex : a.y - b.y));

    const fullText = elements
      .map((el) => el.staticText)
      .filter(Boolean)
      .join('\n\n');

    // 6. Detect universal changeable fields
    const detected = detectChangeableFields(fullText || fullRawText);

    if (onProgress) onProgress(100, 'Document template layout ready!');

    return {
      fullText,
      elements,
      detectedFields: detected,
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Standard insurance sample text helper
 */
export function getInsuranceCertificateSampleText(): string {
  return `CERTIFICATE OF INSURANCE
Silver Africa Emergency Hospitalization with Outpatient Medical Insurance

Corporate Health Plan
POLICY NO. HGI-311-0542-2022

Member Certificate No : HGI-311-0542-2022-1256
Cover Start Date : 20-Apr-26
Cover End Date : 27-Jan-27
Area of Cover : Continent of Africa Only
Benefit : 24hr Emergency Hospitalization

List of Insured Members
Full Name : Makite Desta Giza
Relationship : Main Member
Date of Birth : 18-Jan-99

Subject otherwise to the terms, conditions and exceptions of the policy.

For and on behalf of
INSURANCE COMPANY (S.C)
Signed on this 16_day of July 2026.

OFFICE NUMBERS : Tel: (+251) 116 639065 / 684500
EMERGENCY NUMBERS : 24-hour Toll-Free Line: (+251) 080 086 1936 | Amharic Line: (+251) 973 070 809
ONLINE ASSISTANCE : Telegram: (+251) 97 307 0809 | WhatsApp: (+27) 79 141 2682 | auth@oraclemed.com`;
}

/**
 * Universal Enterprise Changeable Field Detector
 * Supports insurance policies, member certificates, HR letters, bank vouchers, dates, and amounts
 */
export function detectChangeableFields(text: string): {
  original: string;
  fieldKey: string;
  tag: string;
  label: string;
}[] {
  const detected: { original: string; fieldKey: string; tag: string; label: string }[] = [];
  const added = new Set<string>();

  const register = (orig: string, fieldKey: string, label: string) => {
    const trimmed = orig.trim();
    if (trimmed.length > 1 && !added.has(trimmed.toLowerCase())) {
      added.add(trimmed.toLowerCase());
      detected.push({
        original: trimmed,
        fieldKey,
        tag: `{{${fieldKey}}}`,
        label,
      });
    }
  };

  // 1. Certificate & Policy Numbers (e.g. "Member Certificate No : HGI-311-0542-2022-1256", "POLICY NO. HGI-311-0542-2022")
  const certMatch = text.match(/(?:Member\s*Certificate\s*No|Certificate\s*No)[:\s]+([A-Z0-9_\-\/]{4,25})/i);
  if (certMatch && certMatch[1]) {
    register(certMatch[1], 'memberCertificateNo', 'Certificate Number');
  }

  const policyMatch = text.match(/POLICY\s*(?:NO\.?|NUMBER)[:\s]+([A-Z0-9_\-\/]{4,25})/i);
  if (policyMatch && policyMatch[1]) {
    register(policyMatch[1], 'policyNo', 'Policy Number');
  }

  // 2. Dates (Cover Start, Cover End, Date of Birth, Issue Date, Signed Date)
  const coverStartMatch = text.match(/(?:Cover\s*Start\s*Date|Start\s*Date)[:\s]+(\d{1,2}[-\s/][A-Za-z]{3,9}[-\s/]\d{2,4}|\d{1,2}[-\s/]\d{1,2}[-\s/]\d{2,4})/i);
  if (coverStartMatch && coverStartMatch[1]) {
    register(coverStartMatch[1], 'coverStartDate', 'Cover Start Date');
  }

  const coverEndMatch = text.match(/(?:Cover\s*End\s*Date|End\s*Date)[:\s]+(\d{1,2}[-\s/][A-Za-z]{3,9}[-\s/]\d{2,4}|\d{1,2}[-\s/]\d{1,2}[-\s/]\d{2,4})/i);
  if (coverEndMatch && coverEndMatch[1]) {
    register(coverEndMatch[1], 'coverEndDate', 'Cover End Date');
  }

  const dobMatch = text.match(/(?:Date\s*of\s*Birth|DOB)[:\s]+(\d{1,2}[-\s/][A-Za-z]{3,9}[-\s/]\d{2,4}|\d{1,2}[-\s/]\d{1,2}[-\s/]\d{2,4})/i);
  if (dobMatch && dobMatch[1]) {
    register(dobMatch[1], 'dateOfBirth', 'Date of Birth');
  }

  const signedDateMatch = text.match(/Signed\s*on\s*this\s*([0-9]{1,2}(?:_day)?\s*of\s*[A-Za-z]+\s*\d{2,4})/i);
  if (signedDateMatch && signedDateMatch[1]) {
    register(signedDateMatch[1], 'signedDate', 'Signing Date');
  }

  const dateMatch = text.match(/Date[:\s]+(\d{1,2}[-\s/][A-Za-z]{3,9}[-\s/]\d{2,4}|\d{1,2}[-\s/]\d{1,2}[-\s/]\d{2,4})/i);
  if (dateMatch && dateMatch[1]) {
    register(dateMatch[1], 'date', 'Issue Date');
  }

  // 3. Full Name (from "Makite Desta Giza" under Full Name header, or "Dear ...", or "I, ...")
  const tableMemberMatch = text.match(/(?:Full\s*Name|Member\s*Name)[\s\S]{1,40}?\n\s*([A-Za-z\s]{4,35})\s+(?:Main Member|Spouse|Child|[0-9])/i);
  if (tableMemberMatch && tableMemberMatch[1]) {
    register(tableMemberMatch[1].trim(), 'fullName', 'Insured Full Name');
  }

  const dearMatch = text.match(/Dear\s+([A-Za-z\s]{3,35})(?:\n|,|$)/i);
  if (dearMatch && dearMatch[1]) {
    register(dearMatch[1].trim(), 'fullName', 'Salutation Name');
  }

  const iMatch = text.match(/I,\s*([A-Za-z\s]{3,35}),\s*have read/i);
  if (iMatch && iMatch[1]) {
    register(iMatch[1].trim(), 'fullName', 'Acknowledging Name');
  }

  // 4. Staff ID / Employee / Customer Code
  const idMatch = text.match(/(?:Staff\s*ID|Ref\s*No|Employee\s*ID|Customer\s*ID)[:\s]+([A-Z0-9_\-\/]{3,15})/i);
  if (idMatch && idMatch[1]) {
    register(idMatch[1], 'employeeCode', 'Staff ID / Code');
  }

  // 5. Job Title / Benefit / Area of Cover
  const benefitMatch = text.match(/(?:Benefit)[:\s]+([A-Za-z0-9\s,&]{4,45})(?:\n|$)/i);
  if (benefitMatch && benefitMatch[1]) {
    register(benefitMatch[1].trim(), 'benefit', 'Benefit / Coverage');
  }

  const areaMatch = text.match(/(?:Area\s*of\s*Cover)[:\s]+([A-Za-z0-9\s,&]{4,45})(?:\n|$)/i);
  if (areaMatch && areaMatch[1]) {
    register(areaMatch[1].trim(), 'areaOfCover', 'Area of Coverage');
  }

  const jobMatch = text.match(/(?:Job\s*Title|Position)[:\s|]+([A-Za-z0-9\s,&]{4,55})(?:\n|\||$)/i);
  if (jobMatch && jobMatch[1]) {
    register(jobMatch[1].trim(), 'jobTitle', 'Job Title');
  }

  // 6. Salary / Financial Amount
  const salaryMatch = text.match(/(?:Salary|Gross|Basic|Amount|Premium)[:\s]+(?:ETB\s*)?([\d,]+(?:\.\d{2})?)/i);
  if (salaryMatch && salaryMatch[1]) {
    register(salaryMatch[1], 'salary', 'Salary / Amount');
  }

  return detected;
}

/**
 * Fallback parser from plain text blocks with intelligent CSS style heuristics
 */
export function buildCanvasElementsFromParsedText(
  parsedText: string,
  canvasWidth: number = 794
): BoundingBoxElement[] {
  const elements: BoundingBoxElement[] = [];
  const lines = parsedText.split(/\n\s*\n/).filter((block) => block.trim().length > 0);

  let curY = 50;

  for (let idx = 0; idx < lines.length; idx++) {
    const block = lines[idx].trim();
    const upper = block.toUpperCase();

    const isMainHeader = idx === 0 && block.length < 120;
    const isSubHeader =
      !isMainHeader &&
      block.length < 80 &&
      (upper === block || (!block.includes('.') && !block.includes(':')));

    const isTable =
      block.includes('|') ||
      block.includes('--------') ||
      (upper.includes('NO.') && upper.includes('DESCRIPTION')) ||
      (upper.includes('QTY') && upper.includes('AMOUNT'));

    const isDetailsList = block.includes(':') && block.split('\n').length <= 8;

    let fontSize = 12;
    let fontWeight: 'normal' | 'bold' = 'normal';
    let textAlign: 'left' | 'center' | 'right' = 'left';
    let height = Math.max(30, block.split('\n').length * 20 + 12);
    let width = canvasWidth - 120;
    let x = 60;
    let borderWidth = 0;
    let borderColor = 'transparent';
    let backgroundColor = 'transparent';
    let color = '#0f172a';
    let borderRadius = 0;
    let padding = 4;

    if (isMainHeader) {
      fontSize = 16;
      fontWeight = 'bold';
      textAlign = 'center';
      color = '#0f172a';
      width = canvasWidth - 100;
      x = 50;
      height = Math.max(44, block.split('\n').length * 24 + 14);
    } else if (isSubHeader) {
      fontSize = 13;
      fontWeight = 'bold';
      color = '#1e293b';
      width = canvasWidth - 100;
      x = 50;
      height = Math.max(34, block.split('\n').length * 20 + 10);
    } else if (isTable) {
      fontSize = 11;
      borderWidth = 1;
      borderColor = '#cbd5e1';
      backgroundColor = '#f8fafc';
      padding = 8;
      borderRadius = 4;
      width = canvasWidth - 100;
      x = 50;
    } else if (isDetailsList) {
      fontSize = 12;
      padding = 6;
      width = canvasWidth - 120;
    }

    elements.push({
      id: `el_ext_${Date.now()}_${idx}`,
      type: 'text',
      staticText: block,
      x,
      y: curY,
      width,
      height,
      fontSize,
      fontFamily: 'Inter, sans-serif',
      fontWeight,
      fontStyle: 'normal',
      textDecoration: 'none',
      textAlign,
      textTransform: 'none',
      color,
      backgroundColor,
      borderColor,
      borderWidth,
      borderStyle: 'solid',
      borderRadius,
      padding,
      zIndex: 10 + idx,
      format: 'text',
    });

    curY += height + 14;
  }

  return elements;
}

/**
 * Enterprise Insurance Certificate Sample (modeled from Nyala Insurance Certificate format)
 * Returns full parsed text and styled canvas elements with Royal Blue banners, table, footer card, and accent lines.
 */
export function getInsuranceCertificateSample(
  _canvasWidth: number = 794,
  _canvasHeight: number = 1123
): {
  fullText: string;
  elements: BoundingBoxElement[];
  detectedFields: { original: string; fieldKey: string; tag: string; label: string }[];
} {
  const fullText = `CERTIFICATE OF INSURANCE
Silver Africa Emergency Hospitalization with Outpatient Medical Insurance

Corporate Health Plan
POLICY NO. HGI-311-0542-2022

Member Certificate No : HGI-311-0542-2022-1256
Cover Start Date : 20-Apr-26
Cover End Date : 27-Jan-27
Area of Cover : Continent of Africa Only
Benefit : 24hr Emergency Hospitalization

List of Insured Members
Full Name : Makite Desta Giza
Relationship : Main Member
Date of Birth : 18-Jan-99

Subject otherwise to the terms, conditions and exceptions of the policy.

For and on behalf of
INSURANCE COMPANY (S.C)
Signed on this 16_day of July 2026.

OFFICE NUMBERS : Tel: (+251) 116 639065 / (+251) 116 684500
EMERGENCY NUMBERS : 24-hour Toll-Free Line: (+251) 080 086 1936 | Amharic Line: (+251) 973 070 809
ONLINE ASSISTANCE : Telegram: (+251) 97 307 0809 | WhatsApp: (+27) 79 141 2682 | auth@oraclemed.com`;

  const detectedFields = detectChangeableFields(fullText);

  const elements: BoundingBoxElement[] = [
    // 1. Top Logo Emblem
    {
      id: `sample_ins_logo`,
      type: 'image',
      staticText: '/mk_logo.png',
      x: 55,
      y: 35,
      width: 75,
      height: 75,
      fontSize: 10,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#000000',
      zIndex: 10,
    },
    // 2. Header Title / Address Right
    {
      id: `sample_ins_header_right`,
      type: 'text',
      staticText: 'ኢንሹራንስ አ.ማ\nNational Insurance S.C\nTel: 251-116-626667, Fax: 251-116-626706\nProtection House, Addis Ababa, Ethiopia',
      x: 440,
      y: 35,
      width: 295,
      height: 75,
      fontSize: 11,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'right',
      color: '#1e293b',
      zIndex: 11,
    },
    // 3. Top Blue Banner 1
    {
      id: `sample_ins_banner1`,
      type: 'text',
      staticText: 'CERTIFICATE OF INSURANCE\nSilver Africa Emergency Hospitalization with Outpatient Medical Insurance',
      x: 65,
      y: 118,
      width: 664,
      height: 56,
      fontSize: 14,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#ffffff',
      backgroundColor: '#2563eb',
      borderRadius: 12,
      padding: 10,
      zIndex: 12,
    },
    // 4. Blue Banner 2 - Policy Info
    {
      id: `sample_ins_banner2`,
      type: 'text',
      staticText: 'Corporate Health Plan\nPOLICY NO. {{policyNo}}',
      x: 65,
      y: 184,
      width: 664,
      height: 54,
      fontSize: 14,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#ffffff',
      backgroundColor: '#2563eb',
      borderRadius: 12,
      padding: 8,
      zIndex: 13,
    },
    // 5. Left Vertical Accent Line
    {
      id: `sample_ins_accent_left`,
      type: 'line',
      staticText: '',
      x: 45,
      y: 145,
      width: 3,
      height: 770,
      fontSize: 12,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#2563eb',
      backgroundColor: '#2563eb',
      borderRadius: 2,
      padding: 0,
      zIndex: 5,
    },
    // 6. Right Vertical Accent Line
    {
      id: `sample_ins_accent_right`,
      type: 'line',
      staticText: '',
      x: 746,
      y: 145,
      width: 3,
      height: 770,
      fontSize: 12,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#2563eb',
      backgroundColor: '#2563eb',
      borderRadius: 2,
      padding: 0,
      zIndex: 5,
    },
    // 7. Policy Key-Value Details
    {
      id: `sample_ins_details`,
      type: 'text',
      staticText: 'Member Certificate No : {{memberCertificateNo}}\nCover Start Date          : {{coverStartDate}}\nCover End Date            : {{coverEndDate}}\nArea of Cover              : {{areaOfCover}}\nBenefit                         : {{benefit}}',
      x: 95,
      y: 252,
      width: 604,
      height: 125,
      fontSize: 12,
      fontFamily: 'Inter, sans-serif',
      fontWeight: '600',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#0f172a',
      padding: 6,
      zIndex: 14,
    },
    // 8. Insured Members Table Box
    {
      id: `sample_ins_table`,
      type: 'text',
      staticText: 'List of Insured Members:\nFull Name                      Relationship         Date of Birth\n{{fullName}}           Main Member         {{dateOfBirth}}',
      x: 95,
      y: 390,
      width: 604,
      height: 85,
      fontSize: 12,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#0f172a',
      backgroundColor: '#f8fafc',
      borderColor: '#cbd5e1',
      borderWidth: 1,
      borderRadius: 6,
      padding: 10,
      zIndex: 15,
    },
    // 9. Disclaimer
    {
      id: `sample_ins_disclaimer`,
      type: 'text',
      staticText: 'Subject otherwise to the terms, conditions and exceptions of the policy.',
      x: 95,
      y: 530,
      width: 604,
      height: 25,
      fontSize: 11,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'italic',
      textAlign: 'left',
      color: '#475569',
      zIndex: 16,
    },
    // 10. Stamp Seal
    {
      id: `sample_ins_stamp`,
      type: 'text',
      staticText: 'INSURANCE S.CO.\n★ OFFICIAL SEAL ★\nAPPROVED & ISSUED',
      x: 485,
      y: 505,
      width: 145,
      height: 100,
      fontSize: 10,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#4338ca',
      borderColor: '#4338ca',
      borderWidth: 2,
      borderRadius: 50,
      padding: 12,
      zIndex: 17,
    },
    // 11. Signature Block
    {
      id: `sample_ins_sig`,
      type: 'text',
      staticText: 'For and on behalf of\nENTERPRISE INSURANCE COMPANY (S.C)\nSigned on this {{signedDate}}',
      x: 95,
      y: 635,
      width: 604,
      height: 60,
      fontSize: 12,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#0f172a',
      zIndex: 18,
    },
    // 12. Footer Emergency & Contact Card
    {
      id: `sample_ins_footer_card`,
      type: 'text',
      staticText: 'OFFICE NUMBERS                                              EMERGENCY NUMBERS\nTel : (+251) 116 639065 / 684500               24-hour Toll-Free Line: (+251) 080 086 1936\n                                                                          Amharic Line: (+251) 973 070 809\nONLINE ASSISTANCE                                       EMAIL\nTelegram: (+251) 97 307 0809                    auth@oraclemed.com\nWhatsApp: (+27) 79 141 2682',
      x: 65,
      y: 710,
      width: 664,
      height: 175,
      fontSize: 11,
      fontFamily: 'Inter, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#ffffff',
      backgroundColor: '#2563eb',
      borderRadius: 18,
      padding: 16,
      zIndex: 19,
    },
    // 13. Bottom Brand Strip
    {
      id: `sample_ins_bottom_strip`,
      type: 'text',
      staticText: 'www.insurance-partner.com',
      x: 65,
      y: 915,
      width: 664,
      height: 38,
      fontSize: 11,
      fontFamily: 'Inter, sans-serif',
      fontWeight: '600',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#ffffff',
      backgroundColor: '#5c2c16',
      borderRadius: 8,
      padding: 10,
      zIndex: 20,
    },
  ];

  return { fullText, elements, detectedFields };
}

/**
 * Corporate Confirmation of Appointment Letter Sample (Universal HR)
 */
export function getAppointmentConfirmationSample(
  canvasWidth: number = 794,
  _canvasHeight: number = 1123
): {
  fullText: string;
  elements: BoundingBoxElement[];
  detectedFields: { original: string; fieldKey: string; tag: string; label: string }[];
} {
  const fullText = `Ref No: EE1238
Date: 03 SEP 26

Staff ID: EE1238
Dear Makite Desta Giza

REF: Confirmation of Appointment

We are pleased to inform you that you have completed your probation period, and you are hereby confirmed permanent as per the details below.

Job Title: Specialist Digital Channels Development and Operations
Effective Date: 2-Jul-26
Monthly Salary: ETB 35,000.00

All other terms and conditions of your employment will remain the same, in line with company policies and company staff manual.

I look forward to your continued contribution to the business.

Yours Sincerely,

Tsedale Tesfaye
Chief Human Resource Officer
For Enterprise PLC

I, Makite Desta, have read and understood and hereby confirm acceptance of the details of this letter as set out above.

Signed: Makite.Desta@enterprise.et      Date: 9/3/2026`;

  const detectedFields = detectChangeableFields(fullText);
  const elements = buildCanvasElementsFromParsedText(fullText, canvasWidth);
  return { fullText, elements, detectedFields };
}

/**
 * Enterprise Financial Payment Voucher Sample
 */
export function getPaymentVoucherSample(
  canvasWidth: number = 794,
  _canvasHeight: number = 1123
): {
  fullText: string;
  elements: BoundingBoxElement[];
  detectedFields: { original: string; fieldKey: string; tag: string; label: string }[];
} {
  const fullText = `ENTERPRISE PAYMENT VOUCHER
Voucher No: PV-2026-0891
Date: 15-Oct-26

Pay To: {{fullName}}
Amount: ETB 45,500.00
Amount in words: Forty Five Thousand Five Hundred Ethiopian Birr Only

Description: Project Milestone Payment & Reimbursement
Account Debit: 6100-Operational Expenses
Payment Mode: Bank Transfer (Commercial Bank of Ethiopia)

Prepared By: Finance Officer
Checked By: Internal Auditor
Approved By: Managing Director`;

  const detectedFields = detectChangeableFields(fullText);
  const elements = buildCanvasElementsFromParsedText(fullText, canvasWidth);
  return { fullText, elements, detectedFields };
}
