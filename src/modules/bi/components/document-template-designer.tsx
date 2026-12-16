/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Visual Document & Letter Template Designer
 * Interactive drag-and-drop studio, 8-point boundary resize handles, schema palette drag,
 * Corporate letter templates with dynamic merge fields ({{fullName}}, {{jobTitle}}, {{salary}}, etc.),
 * and Ethiopian letterhead & maker-checker stamp presets
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  FileText,
  Upload,
  Type,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  Save,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Database,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  Settings2,
  Building2,
  Grid,
  Move,
  ArrowUp,
  ArrowDown,
  FileCheck,
  Heading1,
  Minus,
  Sparkles,
  BadgePlus,
  CheckSquare,
  Layers,
  SlidersHorizontal,
  Scissors,
  FileDown,
  Wand2,
  CheckCheck,
  RefreshCw,
  ScanText,
  Palette,
  PanelLeft,
  PanelRight,
  FolderOpen,
  Search,
  X,
  Group,
  Ungroup,
  Lock,
  Unlock,
  BoxSelect,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Undo,
  Redo,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { useCompanyBranding } from '@/services/company-branding';
import { biService, type LiveModule, type LiveEntity, type LiveField, type BiReport } from '../services/bi-service';
import { importDocumentFile, readPdfFile, extractPdfTextElements, type ImportedDocumentResult } from '../lib/document-importer';
import {
  performDocumentOcr,
  buildCanvasElementsFromParsedText,
  getInsuranceCertificateSample,
  getAppointmentConfirmationSample,
  getPaymentVoucherSample,
  cleanOcrText,
  detectChangeableFields,
} from '../lib/document-ocr';
import {
  PRECONFIGURED_TEMPLATES,
  getTemplateById,
  type PreconfiguredTemplate,
} from '../lib/preconfigured-templates';

export interface BoundingBoxElement {
  id: string;
  type: 'text' | 'image' | 'field' | 'line' | 'barcode' | 'stamp' | 'signature' | 'table';
  fieldKey?: string;
  staticText?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold' | '600' | '700';
  fontStyle: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  textAlign: 'left' | 'center' | 'right' | 'justify';
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  color: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: 'solid' | 'dashed' | 'dotted';
  borderRadius?: number;
  padding?: number;
  lineHeight?: number;
  zIndex?: number;
  format?: 'text' | 'currency' | 'date' | 'dateEth' | 'number';
  prefixText?: string;
  suffixText?: string;
  groupId?: string;
  section?: 'reportHeader' | 'pageHeader' | 'details' | 'reportFooter' | 'pageFooter';
  locked?: boolean;
}

interface DocumentTemplateDesignerProps {
  initialReport?: BiReport | null;
  initialTemplateId?: string | null;
  onSaved?: (report: BiReport) => void;
  onClose?: () => void;
}

const PAGE_SIZES: Record<string, { width: number; height: number; name: string }> = {
  A4_PORTRAIT: { width: 794, height: 1123, name: 'A4 Portrait (210 x 297 mm) — Standard Letter / Contract' },
  A4_LANDSCAPE: { width: 1123, height: 794, name: 'A4 Landscape (297 x 210 mm) — Wide Report / Matrix' },
  A5_PORTRAIT: { width: 560, height: 794, name: 'A5 Portrait (148 x 210 mm) — Half-A4 Memo / Clearance' },
  A5_LANDSCAPE: { width: 794, height: 560, name: 'A5 Landscape (210 x 148 mm) — Payment Slip / Advice' },
  PAYSLIP_HALF: { width: 794, height: 420, name: 'Payslip (Half-A4 Slip) — 210 x 110 mm' },
  PAYSLIP_STRIP: { width: 794, height: 280, name: 'Payslip Strip (1/3 A4) — Compact Salary Slip' },
  RECEIPT_VOUCHER: { width: 600, height: 450, name: 'Voucher / Clearance / Petty Cash Slip' },
  LETTER_PORTRAIT: { width: 816, height: 1056, name: 'US Letter Portrait (8.5 x 11 in)' },
  CUSTOM: { width: 794, height: 1123, name: 'Custom Dimensions (Matched to Image / PDF)' },
};

const FONT_FAMILIES = [
  { label: 'Inter (Modern Sans)', value: 'Inter, sans-serif' },
  { label: 'Amharic (Nyala / Ethiopic)', value: '"Noto Sans Ethiopic", Nyala, "Abyssinica SIL", sans-serif' },
  { label: 'Roboto', value: 'Roboto, sans-serif' },
  { label: 'Arial (Clean)', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman (Formal)', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia (Editorial)', value: 'Georgia, serif' },
  { label: 'Courier New (Monospace)', value: '"Courier New", Courier, monospace' },
];

export function DocumentTemplateDesigner({
  initialReport,
  initialTemplateId,
  onSaved,
  onClose,
}: DocumentTemplateDesignerProps) {
  const branding = useCompanyBranding();

  // Template configuration
  const [pageSizeKey, setPageSizeKey] = useState<string>(
    initialReport?.layoutConfig?.pageSizeKey || 'A4_PORTRAIT'
  );
  const [customWidth, setCustomWidth] = useState<number>(
    initialReport?.layoutConfig?.customWidth || initialReport?.layoutConfig?.width || 794
  );
  const [customHeight, setCustomHeight] = useState<number>(
    initialReport?.layoutConfig?.customHeight || initialReport?.layoutConfig?.height || 1123
  );
  const [bgFit, setBgFit] = useState<'contain' | 'cover' | 'fill'>(
    (initialReport?.layoutConfig?.bgFit as any) || 'contain'
  );
  const [printBackground, setPrintBackground] = useState<boolean>(
    initialReport?.layoutConfig?.printBackground ?? true
  );
  const [importedFileName, setImportedFileName] = useState<string | null>(null);

  // Multi-page PDF import modal state
  const [pdfModalOpen, setPdfModalOpen] = useState<boolean>(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfTotalPages, setPdfTotalPages] = useState<number>(1);
  const [pdfSelectedPage, setPdfSelectedPage] = useState<number>(1);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [autoResizeCanvas, setAutoResizeCanvas] = useState<boolean>(true);

  // Document to Template Converter State (OCR & Changeable Part Extraction)
  const [ocrModalOpen, setOcrModalOpen] = useState<boolean>(false);
  const [ocrLoading, setOcrLoading] = useState<boolean>(false);
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [ocrStatus, setOcrStatus] = useState<string>('');
  const [ocrPreviewImage, setOcrPreviewImage] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [extractedElements, setExtractedElements] = useState<BoundingBoxElement[]>([]);
  const [ocrViewMode, setOcrViewMode] = useState<'blocks' | 'text'>('blocks');
  const [detectedFields, setDetectedFields] = useState<
    { original: string; fieldKey: string; tag: string; label: string }[]
  >([]);
  const ocrFileInputRef = useRef<HTMLInputElement>(null);
  const ocrTextAreaRef = useRef<HTMLTextAreaElement>(null);

  const [zoom, setZoom] = useState<number>(100);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(
    initialReport?.layoutConfig?.backgroundImage || null
  );
  const [bgOpacity, setBgOpacity] = useState<number>(
    initialReport?.layoutConfig?.bgOpacity ?? 90
  );
  const [elements, setElements] = useState<BoundingBoxElement[]>(
    initialReport?.layoutConfig?.elements || []
  );
  // Undo & Redo History Stacks (Ctrl+Z / Ctrl+Y)
  const [undoStack, setUndoStack] = useState<BoundingBoxElement[][]>([]);
  const [redoStack, setRedoStack] = useState<BoundingBoxElement[][]>([]);
  const dragSnapshotRef = useRef<BoundingBoxElement[] | null>(null);
  const elementsRef = useRef<BoundingBoxElement[]>(elements);
  useEffect(() => {
    elementsRef.current = elements;
  }, [elements]);

  const pushHistorySnapshot = useCallback((prevSnapshot: BoundingBoxElement[]) => {
    setUndoStack((prev) => {
      const next = [...prev, prevSnapshot];
      if (next.length > 50) return next.slice(next.length - 50);
      return next;
    });
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const lastSnapshot = prevUndo[prevUndo.length - 1];
      setRedoStack((prevRedo) => [...prevRedo, elementsRef.current]);
      setElements(lastSnapshot);
      const remainingIds = new Set(lastSnapshot.map((el) => el.id));
      setSelectedElementIds((prev) => prev.filter((id) => remainingIds.has(id)));
      toast.info('Undo (Ctrl+Z)');
      return prevUndo.slice(0, prevUndo.length - 1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const nextSnapshot = prevRedo[prevRedo.length - 1];
      setUndoStack((prevUndo) => {
        const next = [...prevUndo, elementsRef.current];
        if (next.length > 50) return next.slice(next.length - 50);
        return next;
      });
      setElements(nextSnapshot);
      const remainingIds = new Set(nextSnapshot.map((el) => el.id));
      setSelectedElementIds((prev) => prev.filter((id) => remainingIds.has(id)));
      toast.info('Redo (Ctrl+Y)');
      return prevRedo.slice(0, prevRedo.length - 1);
    });
  }, []);

  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const selectedElementId = selectedElementIds[0] || null;
  const setSelectedElementId = useCallback((id: string | null) => {
    setSelectedElementIds(id ? [id] : []);
  }, []);

  // Multi-element synchronized movement drag states
  const [dragStartPositions, setDragStartPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [dragStartMouse, setDragStartMouse] = useState<{ x: number; y: number } | null>(null);

  // Rubber-band marquee selection state
  const [marquee, setMarquee] = useState<{
    active: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  // Crystal Reports Section Bands toggle & heights
  const [showSections, setShowSections] = useState<boolean>(true);
  const [sectionBands] = useState<{
    reportHeader: number;
    pageHeader: number;
    details: number;
    reportFooter: number;
    pageFooter: number;
  }>({
    reportHeader: 120,
    pageHeader: 90,
    details: 600,
    reportFooter: 160,
    pageFooter: 153,
  });

  // Snapping & Grid
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const gridSize = 10;

  // Live Schema Discovery
  const [modules, setModules] = useState<LiveModule[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>(initialReport?.module || 'all');
  const [entities, setEntities] = useState<LiveEntity[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<string>(initialReport?.primaryEntity || '');
  const [fields, setFields] = useState<LiveField[]>([]);
  const [fieldsSearch, setFieldsSearch] = useState<string>('');

  // Real data preview
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [sampleRecords, setSampleRecords] = useState<any[]>([]);
  const [selectedRecordIndex, setSelectedRecordIndex] = useState<number>(0);

  // Dragging & Resizing state on Canvas
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [resizeStart, setResizeStart] = useState<{
    clientX: number;
    clientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState<boolean>(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Responsive Panels & Modals
  const [leftDrawerOpen, setLeftDrawerOpen] = useState<boolean>(true);
  const [rightInspectorOpen, setRightInspectorOpen] = useState<boolean>(true);
  const [templatesModalOpen, setTemplatesModalOpen] = useState<boolean>(false);
  const [selectedTemplateModuleFilter, setSelectedTemplateModuleFilter] = useState<string>('all');
  const [templateSearchQuery, setTemplateSearchQuery] = useState<string>('');

  // Save Modal
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState(initialReport?.title || '');
  const [reportCode, setReportCode] = useState(initialReport?.code || '');
  const [reportDescription, setReportDescription] = useState(initialReport?.description || '');
  const [targetModule, setTargetModule] = useState(initialReport?.module || 'hr');
  const [isPublic, setIsPublic] = useState(initialReport?.isPublic ?? true);
  const [saving, setSaving] = useState(false);

  const currentPage =
    pageSizeKey === 'CUSTOM'
      ? { width: customWidth, height: customHeight, name: 'Custom Dimensions' }
      : PAGE_SIZES[pageSizeKey] || PAGE_SIZES.A4_PORTRAIT;

  // Auto-load template if initialTemplateId prop is passed
  useEffect(() => {
    if (initialTemplateId) {
      const tpl = getTemplateById(initialTemplateId);
      if (tpl) {
        setElements([...tpl.elements]);
        setPageSizeKey(tpl.pageSizeKey);
        setReportTitle(tpl.title);
        setReportCode(tpl.code);
        setReportDescription(tpl.description);
        setTargetModule(tpl.module);
        setSelectedElementId(null);
        toast.success(`Loaded "${tpl.title}" template`);
      }
    }
  }, [initialTemplateId]);

  // Fit canvas zoom to current viewport width
  const handleFitToScreen = () => {
    if (!canvasContainerRef.current) return;
    const containerWidth = canvasContainerRef.current.clientWidth - 48;
    const calculatedZoom = Math.min(130, Math.max(30, Math.floor((containerWidth / currentPage.width) * 100)));
    setZoom(calculatedZoom);
    toast.info(`Fitted to viewport (${calculatedZoom}%)`);
  };

  // Load a template from the Templates Library Modal
  const handleLoadPreconfiguredTemplate = (tpl: PreconfiguredTemplate) => {
    setElements([...tpl.elements]);
    setPageSizeKey(tpl.pageSizeKey);
    setReportTitle(tpl.title);
    setReportCode(tpl.code);
    setReportDescription(tpl.description);
    setTargetModule(tpl.module);
    setSelectedElementId(null);
    setTemplatesModalOpen(false);
    toast.success(`Loaded "${tpl.title}" (${tpl.elements.length} elements)`);
  };

  // 1. Initial Load: Modules
  useEffect(() => {
    async function init() {
      try {
        const liveMods = await biService.fetchLiveModules();
        setModules(liveMods);
      } catch (err) {
        console.error('Failed to load modules', err);
      }
    }
    init();
  }, []);

  // 2. Load Entities
  useEffect(() => {
    async function loadEntities() {
      try {
        const liveEntities = await biService.fetchLiveEntities(
          selectedModule === 'all' ? undefined : selectedModule
        );
        setEntities(liveEntities);
        if (!selectedEntity && liveEntities.length > 0) {
          const defaultEntity =
            liveEntities.find((e) => e.key.toLowerCase().includes('employee')) || liveEntities[0];
          setSelectedEntity(defaultEntity.key);
        }
      } catch (err) {
        console.error('Failed to load entities', err);
      }
    }
    loadEntities();
  }, [selectedModule]);

  // 3. Load Fields & Sample Data
  useEffect(() => {
    if (!selectedEntity) return;
    async function loadFieldsAndSamples() {
      try {
        const liveFields = await biService.fetchLiveFields(selectedEntity);
        setFields(liveFields);

        const result = await biService.executeLiveQuery({
          entity: selectedEntity,
          pageSize: 10,
        });
        setSampleRecords(result.records || []);
      } catch (err) {
        console.error('Failed to load fields or sample records', err);
      }
    }
    loadFieldsAndSamples();
  }, [selectedEntity]);

  // Apply imported document result (image or converted PDF page)
  const applyImportedDocument = useCallback((doc: ImportedDocumentResult) => {
    setBackgroundImage(doc.dataUrl);
    setImportedFileName(doc.fileName);

    if (autoResizeCanvas) {
      const aspect = doc.width / doc.height;
      if (Math.abs(aspect - (794 / 1123)) < 0.05) {
        setPageSizeKey('A4_PORTRAIT');
      } else if (Math.abs(aspect - (1123 / 794)) < 0.05) {
        setPageSizeKey('A4_LANDSCAPE');
      } else if (Math.abs(aspect - (794 / 420)) < 0.08) {
        setPageSizeKey('PAYSLIP_HALF');
      } else if (Math.abs(aspect - (794 / 280)) < 0.08) {
        setPageSizeKey('PAYSLIP_STRIP');
      } else if (Math.abs(aspect - (560 / 794)) < 0.05) {
        setPageSizeKey('A5_PORTRAIT');
      } else if (Math.abs(aspect - (794 / 560)) < 0.05) {
        setPageSizeKey('A5_LANDSCAPE');
      } else {
        setPageSizeKey('CUSTOM');
        setCustomWidth(doc.width);
        setCustomHeight(doc.height);
      }
    }
  }, [autoResizeCanvas]);

  // Universal Document Import Handler (Images: PNG, JPG, SVG, WEBP; Documents: PDF)
  const handleUniversalImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = ''; // Reset input to allow re-upload of same file

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      setPdfLoading(true);
      setPdfFile(file);
      setPdfSelectedPage(1);
      setPdfModalOpen(true);
      try {
        const previewRes = await readPdfFile(file, 1, 1.5);
        setPdfTotalPages(previewRes.numPages || 1);
        setPdfPreviewUrl(previewRes.dataUrl);
      } catch (err: any) {
        toast.error(`Failed to parse PDF document: ${err?.message || 'Invalid format'}`);
        setPdfModalOpen(false);
      } finally {
        setPdfLoading(false);
      }
    } else {
      try {
        toast.loading(`Importing and analyzing ${file.name}...`, { id: 'import-doc-toast' });
        const res = await importDocumentFile(file);
        applyImportedDocument(res);

        // Run multi-stage computer vision OCR to extract exact editable elements matching this image
        try {
          const ocrRes = await performDocumentOcr(file, currentPage.width, currentPage.height);
          if (ocrRes.elements.length > 0) {
            pushHistorySnapshot(elementsRef.current);
            setElements(ocrRes.elements);
            setSelectedElementId(ocrRes.elements[0]?.id || null);
            setBgOpacity(20); // Keep original image as subtle guide
            toast.success(
              `Imported "${file.name}" with ${ocrRes.elements.length} editable elements on canvas!`,
              { id: 'import-doc-toast' }
            );
          } else {
            toast.success(`Loaded "${file.name}" as backdrop! You can place fields or re-extract anytime.`, {
              id: 'import-doc-toast',
            });
          }
        } catch {
          toast.success(`Loaded "${file.name}" as template base!`, {
            id: 'import-doc-toast',
          });
        }
      } catch (err: any) {
        toast.error(`Failed to import document: ${err?.message || 'Unsupported format'}`, {
          id: 'import-doc-toast',
        });
      }
    }
  };

  // Change selected page in multi-page PDF modal
  const handlePdfPageChange = async (newPage: number) => {
    if (!pdfFile || newPage < 1 || newPage > pdfTotalPages) return;
    setPdfSelectedPage(newPage);
    setPdfLoading(true);
    try {
      const pageRes = await readPdfFile(pdfFile, newPage, 1.5);
      setPdfPreviewUrl(pageRes.dataUrl);
    } catch (err: any) {
      toast.error(`Failed to render PDF page ${newPage}: ${err?.message || 'Error'}`);
    } finally {
      setPdfLoading(false);
    }
  };

  // Confirm PDF page selection
  const confirmPdfPageSelection = async (extractElements: boolean = true) => {
    if (!pdfFile) return;
    setPdfLoading(true);
    try {
      // High-res render for crisp print quality
      const res = await readPdfFile(pdfFile, pdfSelectedPage, 2.0);
      applyImportedDocument(res);

      if (extractElements) {
        toast.loading(`Extracting editable text & layout from Page ${pdfSelectedPage}...`, { id: 'import-doc-toast' });
        // 1. Try vector text extraction directly from PDF (100% precision)
        const pdfText = await extractPdfTextElements(
          pdfFile,
          pdfSelectedPage,
          currentPage.width,
          currentPage.height
        );

        if (pdfText.rawItemsCount > 0 && pdfText.elements.length > 0) {
          pushHistorySnapshot(elementsRef.current);
          setElements(pdfText.elements);
          setSelectedElementId(pdfText.elements[0]?.id || null);
          setBgOpacity(20); // Subtle guide
          toast.success(
            `Extracted ${pdfText.elements.length} editable text elements from Page ${pdfSelectedPage}! Every element can now be modified.`,
            { id: 'import-doc-toast' }
          );
        } else {
          // 2. Fallback to image OCR for scanned PDFs
          const ocrRes = await performDocumentOcr(res.dataUrl, currentPage.width, currentPage.height);
          if (ocrRes.elements.length > 0) {
            pushHistorySnapshot(elementsRef.current);
            setElements(ocrRes.elements);
            setSelectedElementId(ocrRes.elements[0]?.id || null);
            setBgOpacity(20);
            toast.success(
              `OCR extracted ${ocrRes.elements.length} editable elements from scanned PDF page!`,
              { id: 'import-doc-toast' }
            );
          } else {
            toast.success(
              `Loaded Page ${pdfSelectedPage} of "${pdfFile.name}" as template base!`,
              { id: 'import-doc-toast' }
            );
          }
        }
      } else {
        toast.success(
          `Loaded Page ${pdfSelectedPage} of "${pdfFile.name}" as template base!`,
          { id: 'import-doc-toast' }
        );
      }
      setPdfModalOpen(false);
    } catch (err: any) {
      toast.error(`Failed to render page: ${err?.message || 'Error'}`);
    } finally {
      setPdfLoading(false);
    }
  };

  // Extract and convert current backdrop image into editable canvas elements
  const handleExtractElementsFromBackdrop = async () => {
    if (!backgroundImage) {
      toast.info('No template backdrop image loaded');
      return;
    }
    toast.loading('Analyzing document backdrop and extracting editable elements...', { id: 'backdrop-ocr-toast' });
    try {
      const ocrRes = await performDocumentOcr(backgroundImage, currentPage.width, currentPage.height);
      if (ocrRes.elements.length > 0) {
        pushHistorySnapshot(elementsRef.current);
        setElements(ocrRes.elements);
        setSelectedElementId(ocrRes.elements[0]?.id || null);
        setBgOpacity(20);
        toast.success(`Extracted ${ocrRes.elements.length} editable elements from backdrop!`, { id: 'backdrop-ocr-toast' });
      } else {
        toast.error('Could not detect distinct text blocks in this backdrop.', { id: 'backdrop-ocr-toast' });
      }
    } catch (err: any) {
      toast.error(`Extraction failed: ${err?.message || 'Error'}`, { id: 'backdrop-ocr-toast' });
    }
  };

  // Handle OCR File Upload (Image or PDF)
  const handleOcrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      setOcrLoading(true);
      setOcrStatus('Extracting text and layout from PDF document...');
      try {
        const docRes = await importDocumentFile(file, 1);
        setOcrPreviewImage(docRes.dataUrl);

        // 1. Try vector text extraction directly from PDF (100% precision)
        const pdfText = await extractPdfTextElements(file, 1, currentPage.width, currentPage.height);
        if (pdfText.rawItemsCount > 0 && pdfText.elements.length > 0) {
          setExtractedText(pdfText.fullText);
          setExtractedElements(pdfText.elements);
          setDetectedFields(detectChangeableFields(pdfText.fullText));
          toast.success(`Extracted ${pdfText.elements.length} editable text parts from "${file.name}"!`);
        } else {
          // 2. Fallback to image OCR for scanned PDFs
          const ocrRes = await performDocumentOcr(docRes.dataUrl, currentPage.width, currentPage.height);
          setExtractedText(ocrRes.fullText);
          setExtractedElements(ocrRes.elements);
          setDetectedFields(ocrRes.detectedFields);
          toast.success(`Scanned PDF OCR complete! Detected ${ocrRes.elements.length} parts from "${file.name}".`);
        }
      } catch (err: any) {
        toast.error(`Failed to parse PDF text: ${err?.message || 'Error'}`);
      } finally {
        setOcrLoading(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const dataUrl = ev.target?.result as string;
        setOcrPreviewImage(dataUrl);
        setOcrLoading(true);
        setOcrProgress(0);
        try {
          const res = await performDocumentOcr(
            file,
            currentPage.width,
            currentPage.height,
            (pct, status) => {
              setOcrProgress(pct);
              setOcrStatus(status);
            }
          );
          setExtractedText(res.fullText);
          setExtractedElements(res.elements);
          setDetectedFields(res.detectedFields);
          toast.success(`OCR complete! Detected ${res.elements.length} styled parts with CSS styles in "${file.name}".`);
        } catch (err: any) {
          toast.error(`OCR failed: ${err?.message || 'Could not process image'}`);
        } finally {
          setOcrLoading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Replace a detected field in both extracted text and extracted styled elements
  const applySingleFieldReplacement = (orig: string, tag: string) => {
    const escaped = orig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'g');
    setExtractedText((prev) => prev.replace(regex, tag));
    setExtractedElements((prev) =>
      prev.map((el) => ({
        ...el,
        staticText: el.staticText ? el.staticText.replace(regex, tag) : el.staticText,
      }))
    );
    setDetectedFields((prev) => prev.filter((d) => d.original !== orig));
    toast.success(`Swapped "${orig}" with ${tag}`);
  };

  // Apply all detected field replacements in batch across text and styled elements
  const applyAllFieldReplacements = () => {
    let updatedText = extractedText;
    let updatedElements = [...extractedElements];
    for (const item of detectedFields) {
      const escaped = item.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'g');
      updatedText = updatedText.replace(regex, item.tag);
      updatedElements = updatedElements.map((el) => ({
        ...el,
        staticText: el.staticText ? el.staticText.replace(regex, item.tag) : el.staticText,
      }));
    }
    setExtractedText(updatedText);
    setExtractedElements(updatedElements);
    toast.success(`Swapped all ${detectedFields.length} detected fields with ERP variables!`);
    setDetectedFields([]);
  };

  // Update a specific extracted element's property in the converter modal
  const updateExtractedElement = (id: string, updates: Partial<BoundingBoxElement>) => {
    setExtractedElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, ...updates } : el))
    );
  };

  // Remove an unwanted extracted element
  const deleteExtractedElement = (id: string) => {
    setExtractedElements((prev) => prev.filter((el) => el.id !== id));
    toast.info('Removed part from template');
  };

  // Insert or swap highlighted text with variable tag in the OCR editor
  const insertTagIntoOcrText = (tag: string) => {
    const el = ocrTextAreaRef.current;
    if (!el) {
      setExtractedText((prev) => prev + ` {{${tag}}}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const current = extractedText;
    const replacement = `{{${tag}}}`;

    const next = current.substring(0, start) + replacement + current.substring(end);
    setExtractedText(next);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + replacement.length, start + replacement.length);
    }, 0);
  };

  // Generate editable canvas elements from parsed styled blocks / text and populate canvas
  const buildTemplateFromOcrText = () => {
    let elementsToUse = extractedElements;

    if (elementsToUse.length === 0 && extractedText.trim()) {
      elementsToUse = buildCanvasElementsFromParsedText(extractedText, currentPage.width);
    }

    if (elementsToUse.length === 0) {
      toast.error('No elements or text content to build template elements from');
      return;
    }

    pushHistorySnapshot(elementsRef.current);
    setElements(elementsToUse);
    if (ocrPreviewImage) {
      setBackgroundImage(ocrPreviewImage);
      setBgOpacity(20);
    } else {
      setBackgroundImage(null);
    }
    setOcrModalOpen(false);
    setSelectedElementId(elementsToUse[0]?.id || null);
    toast.success(
      `Template created! Generated ${elementsToUse.length} editable canvas elements from your document. Every part can be moved, resized, or edited.`
    );
  };

  // Auto-clean OCR scan artifacts, align colons, and extract universal ERP variables
  const handleAutoCleanAndFormat = () => {
    if (extractedElements.length > 0) {
      const cleaned = extractedElements.map((el) => ({
        ...el,
        staticText: cleanOcrText(el.staticText || ''),
      }));
      setExtractedElements(cleaned);
      const combinedText = cleaned.map((e) => e.staticText).filter(Boolean).join('\n\n');
      setExtractedText(combinedText);
      setDetectedFields(detectChangeableFields(combinedText));
      toast.success('Auto-cleaned and formatted all document parts!');
    } else if (extractedText.trim()) {
      const cleanedText = cleanOcrText(extractedText);
      setExtractedText(cleanedText);
      const built = buildCanvasElementsFromParsedText(cleanedText, currentPage.width);
      setExtractedElements(built);
      setDetectedFields(detectChangeableFields(cleanedText));
      toast.success('Generated structured parts from document text!');
    } else {
      toast.info('No parts or text to format yet');
    }
  };

  // Load sample Insurance Certificate (Nyala style with Blue Banners & Tables)
  const loadInsuranceCertificateSampleIntoOcr = () => {
    const sample = getInsuranceCertificateSample(currentPage.width, currentPage.height);
    setExtractedText(sample.fullText);
    setExtractedElements(sample.elements);
    setDetectedFields(sample.detectedFields);
    setOcrViewMode('blocks');
    toast.info('Loaded Insurance Certificate sample (with Royal Blue banners, table & emergency card)');
  };

  // Load sample Corporate Appointment Confirmation Letter
  const loadAppointmentLetterSampleIntoOcr = () => {
    const sample = getAppointmentConfirmationSample(currentPage.width, currentPage.height);
    setExtractedText(sample.fullText);
    setExtractedElements(sample.elements);
    setDetectedFields(sample.detectedFields);
    setOcrViewMode('blocks');
    toast.info('Loaded Corporate Confirmation of Appointment sample');
  };

  // Load sample Enterprise Financial Payment Voucher
  const loadPaymentVoucherSampleIntoOcr = () => {
    const sample = getPaymentVoucherSample(currentPage.width, currentPage.height);
    setExtractedText(sample.fullText);
    setExtractedElements(sample.elements);
    setDetectedFields(sample.detectedFields);
    setOcrViewMode('blocks');
    toast.info('Loaded Financial Payment Voucher sample');
  };
  const addElement = useCallback((elementDef: Partial<BoundingBoxElement>) => {
    pushHistorySnapshot(elementsRef.current);
    const newEl: BoundingBoxElement = {
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: elementDef.type || 'text',
      fieldKey: elementDef.fieldKey,
      staticText: elementDef.staticText || '',
      x: elementDef.x ?? 60,
      y: elementDef.y ?? 120 + elementsRef.current.length * 30,
      width: elementDef.width ?? (elementDef.type === 'text' ? 500 : 240),
      height: elementDef.height ?? (elementDef.type === 'text' ? 60 : 34),
      fontSize: elementDef.fontSize ?? 12,
      fontFamily: elementDef.fontFamily ?? 'Inter, sans-serif',
      fontWeight: elementDef.fontWeight ?? 'normal',
      fontStyle: elementDef.fontStyle ?? 'normal',
      textDecoration: elementDef.textDecoration ?? 'none',
      textAlign: elementDef.textAlign ?? 'left',
      textTransform: elementDef.textTransform ?? 'none',
      color: elementDef.color ?? '#111827',
      backgroundColor: elementDef.backgroundColor ?? 'transparent',
      borderColor: elementDef.borderColor ?? '#cbd5e1',
      borderWidth: elementDef.borderWidth ?? 0,
      borderStyle: elementDef.borderStyle ?? 'solid',
      borderRadius: elementDef.borderRadius ?? 0,
      padding: elementDef.padding ?? 4,
      zIndex: elementDef.zIndex ?? 10,
      format: elementDef.format ?? 'text',
      prefixText: elementDef.prefixText,
      suffixText: elementDef.suffixText,
    };

    setElements((prev) => [...prev, newEl]);
    setSelectedElementId(newEl.id);
    return newEl;
  }, [setSelectedElementId, pushHistorySnapshot]);

  const selectedElements = elements.filter((el) => selectedElementIds.includes(el.id));
  const selectedElement = elements.find((el) => el.id === selectedElementId) || null;

  const updateSelectedElement = useCallback(
    (updates: Partial<BoundingBoxElement>, recordHistory = true) => {
      if (selectedElementIds.length === 0) return;
      if (recordHistory) {
        pushHistorySnapshot(elementsRef.current);
      }
      setElements((prev) =>
        prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, ...updates } : el))
      );
    },
    [selectedElementIds, pushHistorySnapshot]
  );

  const deleteSelectedElement = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    const count = selectedElementIds.length;
    setElements((prev) => prev.filter((el) => !selectedElementIds.includes(el.id)));
    setSelectedElementIds([]);
    toast.info(`Removed ${count} element${count > 1 ? 's' : ''}`);
  }, [selectedElementIds, pushHistorySnapshot]);

  const duplicateSelectedElement = useCallback(() => {
    if (selectedElements.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    const newElements: BoundingBoxElement[] = [];
    const newSelectedIds: string[] = [];
    const groupMapping: Record<string, string> = {};

    selectedElements.forEach((el) => {
      let newGroupId: string | undefined = undefined;
      if (el.groupId) {
        if (!groupMapping[el.groupId]) {
          groupMapping[el.groupId] = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        }
        newGroupId = groupMapping[el.groupId];
      }

      const clone: BoundingBoxElement = {
        ...el,
        id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        x: Math.min(currentPage.width - el.width, el.x + 20),
        y: Math.min(currentPage.height - el.height, el.y + 20),
        groupId: newGroupId,
      };
      newElements.push(clone);
      newSelectedIds.push(clone.id);
    });

    setElements((prev) => [...prev, ...newElements]);
    setSelectedElementIds(newSelectedIds);
    toast.success(`Duplicated ${newElements.length} element${newElements.length > 1 ? 's' : ''}`);
  }, [selectedElements, currentPage, pushHistorySnapshot]);

  // Crystal Reports: Select All Elements (Ctrl+A)
  const handleSelectAll = useCallback(() => {
    if (previewMode || elements.length === 0) return;
    setSelectedElementIds(elements.map((el) => el.id));
    toast.info(`Selected all ${elements.length} elements (Ctrl+A)`);
  }, [elements, previewMode]);

  // Crystal Reports: Group Selected Elements (Ctrl+G)
  const groupSelectedElements = useCallback(() => {
    if (selectedElementIds.length < 2) {
      toast.warning('Select 2 or more elements to group together (Ctrl+G)');
      return;
    }
    pushHistorySnapshot(elementsRef.current);
    const newGroupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, groupId: newGroupId } : el))
    );
    toast.success(`Grouped ${selectedElementIds.length} elements (Ctrl+G)`);
  }, [selectedElementIds, pushHistorySnapshot]);

  // Crystal Reports: Ungroup Selected Elements (Ctrl+Shift+G)
  const ungroupSelectedElements = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, groupId: undefined } : el))
    );
    toast.info(`Ungrouped ${selectedElementIds.length} element(s) (Ctrl+Shift+G)`);
  }, [selectedElementIds, pushHistorySnapshot]);

  // Crystal Reports: Toggle Lock on Selected Elements (Ctrl+L)
  const toggleLockSelectedElements = useCallback(() => {
    if (selectedElementIds.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    const anyUnlocked = selectedElements.some((el) => !el.locked);
    const newLockState = anyUnlocked;
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, locked: newLockState } : el))
    );
    toast.info(newLockState ? `Locked ${selectedElementIds.length} element(s)` : `Unlocked ${selectedElementIds.length} element(s)`);
  }, [selectedElementIds, selectedElements, pushHistorySnapshot]);

  // Crystal Reports: Alignment & Distribution Suite
  const alignLeft = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const minX = Math.min(...selectedElements.map((el) => el.x));
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, x: minX } : el))
    );
    toast.info('Aligned Left');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const alignRight = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const maxRight = Math.max(...selectedElements.map((el) => el.x + el.width));
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, x: maxRight - el.width } : el
      )
    );
    toast.info('Aligned Right');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const alignTop = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const minY = Math.min(...selectedElements.map((el) => el.y));
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, y: minY } : el))
    );
    toast.info('Aligned Top');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const alignBottom = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const maxBottom = Math.max(...selectedElements.map((el) => el.y + el.height));
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, y: maxBottom - el.height } : el
      )
    );
    toast.info('Aligned Bottom');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const alignCenterH = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const minX = Math.min(...selectedElements.map((el) => el.x));
    const maxX = Math.max(...selectedElements.map((el) => el.x + el.width));
    const centerX = minX + (maxX - minX) / 2;
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id)
          ? { ...el, x: Math.round(centerX - el.width / 2) }
          : el
      )
    );
    toast.info('Aligned Centers Horizontally');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const alignCenterV = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const minY = Math.min(...selectedElements.map((el) => el.y));
    const maxY = Math.max(...selectedElements.map((el) => el.y + el.height));
    const centerY = minY + (maxY - minY) / 2;
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id)
          ? { ...el, y: Math.round(centerY - el.height / 2) }
          : el
      )
    );
    toast.info('Aligned Centers Vertically');
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const distributeHorizontally = useCallback(() => {
    if (selectedElements.length < 3) {
      toast.warning('Select 3 or more elements to distribute horizontally');
      return;
    }
    pushHistorySnapshot(elementsRef.current);
    const sorted = [...selectedElements].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan = (last.x + last.width) - first.x;
    const totalElementsWidth = sorted.reduce((sum, el) => sum + el.width, 0);
    const availableGap = totalSpan - totalElementsWidth;
    const gap = availableGap / (sorted.length - 1);

    let currentX = first.x;
    const idToX: Record<string, number> = {};
    sorted.forEach((el) => {
      idToX[el.id] = Math.round(currentX);
      currentX += el.width + gap;
    });

    setElements((prev) =>
      prev.map((el) => (idToX[el.id] !== undefined ? { ...el, x: idToX[el.id] } : el))
    );
    toast.info('Distributed Horizontally');
  }, [selectedElements, pushHistorySnapshot]);

  const distributeVertically = useCallback(() => {
    if (selectedElements.length < 3) {
      toast.warning('Select 3 or more elements to distribute vertically');
      return;
    }
    pushHistorySnapshot(elementsRef.current);
    const sorted = [...selectedElements].sort((a, b) => a.y - b.y);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan = (last.y + last.height) - first.y;
    const totalElementsHeight = sorted.reduce((sum, el) => sum + el.height, 0);
    const availableGap = totalSpan - totalElementsHeight;
    const gap = availableGap / (sorted.length - 1);

    let currentY = first.y;
    const idToY: Record<string, number> = {};
    sorted.forEach((el) => {
      idToY[el.id] = Math.round(currentY);
      currentY += el.height + gap;
    });

    setElements((prev) =>
      prev.map((el) => (idToY[el.id] !== undefined ? { ...el, y: idToY[el.id] } : el))
    );
    toast.info('Distributed Vertically');
  }, [selectedElements, pushHistorySnapshot]);

  const makeSameWidth = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const targetWidth = selectedElements[0].width;
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, width: targetWidth } : el))
    );
    toast.info(`Matched width to ${targetWidth}px`);
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const makeSameHeight = useCallback(() => {
    if (selectedElements.length < 2) return;
    pushHistorySnapshot(elementsRef.current);
    const targetHeight = selectedElements[0].height;
    setElements((prev) =>
      prev.map((el) => (selectedElementIds.includes(el.id) ? { ...el, height: targetHeight } : el))
    );
    toast.info(`Matched height to ${targetHeight}px`);
  }, [selectedElements, selectedElementIds, pushHistorySnapshot]);

  const centerSelectedOnPageH = useCallback(() => {
    if (selectedElements.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    if (selectedElements.length === 1) {
      const el = selectedElements[0];
      const centeredX = Math.round((currentPage.width - el.width) / 2);
      updateSelectedElement({ x: centeredX }, false);
      return;
    }
    const minX = Math.min(...selectedElements.map((el) => el.x));
    const maxX = Math.max(...selectedElements.map((el) => el.x + el.width));
    const boundingWidth = maxX - minX;
    const targetMinX = Math.round((currentPage.width - boundingWidth) / 2);
    const deltaX = targetMinX - minX;
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, x: Math.round(el.x + deltaX) } : el
      )
    );
    toast.info('Centered on page horizontally');
  }, [selectedElements, selectedElementIds, currentPage.width, updateSelectedElement, pushHistorySnapshot]);

  // Insert a dynamic variable placeholder tag into the selected element's text
  const insertPlaceholderIntoText = (placeholderKey: string) => {
    if (!selectedElement) return;
    const currentText = selectedElement.staticText || '';
    const tag = `{{${placeholderKey}}}`;

    if (textAreaRef.current) {
      const start = textAreaRef.current.selectionStart || currentText.length;
      const end = textAreaRef.current.selectionEnd || currentText.length;
      const newText = currentText.substring(0, start) + tag + currentText.substring(end);
      updateSelectedElement({ staticText: newText });
      setTimeout(() => {
        if (textAreaRef.current) {
          textAreaRef.current.focus();
          textAreaRef.current.setSelectionRange(start + tag.length, start + tag.length);
        }
      }, 50);
    } else {
      updateSelectedElement({ staticText: currentText + tag });
    }
    toast.success(`Inserted variable {{${placeholderKey}}}`);
  };

  // Layer ordering
  const bringToFront = () => {
    if (selectedElements.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    const maxZ = Math.max(...elements.map((e) => e.zIndex || 10), 10);
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, zIndex: maxZ + 1 } : el
      )
    );
    toast.info('Moved layer to front');
  };

  const sendToBack = () => {
    if (selectedElements.length === 0) return;
    pushHistorySnapshot(elementsRef.current);
    const minZ = Math.min(...elements.map((e) => e.zIndex || 10), 10);
    const newZ = Math.max(1, minZ - 1);
    setElements((prev) =>
      prev.map((el) =>
        selectedElementIds.includes(el.id) ? { ...el, zIndex: newZ } : el
      )
    );
    toast.info('Moved layer to back');
  };

  // Quick positioning helpers
  const centerHorizontally = () => {
    if (!selectedElement) return;
    const centeredX = Math.round((currentPage.width - selectedElement.width) / 2);
    updateSelectedElement({ x: centeredX });
  };

  const makeFullWidth = () => {
    if (!selectedElement) return;
    updateSelectedElement({ x: 50, width: currentPage.width - 100 });
  };

  // =========================================================================
  // Canvas Mouse Dragging & Interactive Resizing Handlers
  // =========================================================================

  // Canvas Mouse Down: Starts Marquee Selection or Deselects
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (previewMode) return;
    if (e.target === canvasRef.current || (e.target as HTMLElement)?.dataset?.canvasBackground === 'true') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const scale = zoom / 100;
      const canvasMouseX = (e.clientX - rect.left) / scale;
      const canvasMouseY = (e.clientY - rect.top) / scale;

      setMarquee({
        active: true,
        startX: canvasMouseX,
        startY: canvasMouseY,
        currentX: canvasMouseX,
        currentY: canvasMouseY,
      });

      if (!e.shiftKey && !e.ctrlKey && !e.metaKey) {
        setSelectedElementIds([]);
      }
    }
  };

  // Element Click Handler: supports Shift/Ctrl multi-selection and crystal grouping
  const handleElementClick = (e: React.MouseEvent, el: BoundingBoxElement) => {
    e.stopPropagation();
    if (previewMode) return;

    const isModifier = e.shiftKey || e.ctrlKey || e.metaKey;

    if (isModifier) {
      if (selectedElementIds.includes(el.id)) {
        setSelectedElementIds((prev) => prev.filter((id) => id !== el.id));
      } else {
        const groupMembers = el.groupId
          ? elements.filter((m) => m.groupId === el.groupId).map((m) => m.id)
          : [el.id];
        setSelectedElementIds((prev) => Array.from(new Set([...prev, ...groupMembers])));
      }
    } else {
      if (el.groupId) {
        const groupMembers = elements.filter((m) => m.groupId === el.groupId).map((m) => m.id);
        setSelectedElementIds(groupMembers);
      } else {
        if (!selectedElementIds.includes(el.id)) {
          setSelectedElementIds([el.id]);
        }
      }
    }
  };

  // Element Mouse Down: Initiates multi-element synchronized dragging
  const handleMouseDownOnElement = (e: React.MouseEvent, el: BoundingBoxElement) => {
    e.stopPropagation();
    if (previewMode) return;

    if (el.locked) {
      if (!selectedElementIds.includes(el.id)) {
        setSelectedElementIds([el.id]);
      }
      toast.info('Element is locked. Unlock to drag or resize (Ctrl+L).');
      return;
    }

    const isModifier = e.shiftKey || e.ctrlKey || e.metaKey;
    let targetIds = [...selectedElementIds];

    if (isModifier) {
      if (selectedElementIds.includes(el.id)) {
        targetIds = selectedElementIds.filter((id) => id !== el.id);
      } else {
        const groupMembers = el.groupId
          ? elements.filter((m) => m.groupId === el.groupId).map((m) => m.id)
          : [el.id];
        targetIds = Array.from(new Set([...selectedElementIds, ...groupMembers]));
      }
      setSelectedElementIds(targetIds);
    } else {
      if (selectedElementIds.includes(el.id)) {
        // Keep current multi-selection so dragging moves all selected items together!
        targetIds = selectedElementIds;
      } else {
        if (el.groupId) {
          targetIds = elements.filter((m) => m.groupId === el.groupId).map((m) => m.id);
        } else {
          targetIds = [el.id];
        }
        setSelectedElementIds(targetIds);
      }
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scale = zoom / 100;
    const canvasMouseX = (e.clientX - rect.left) / scale;
    const canvasMouseY = (e.clientY - rect.top) / scale;

    const positions: Record<string, { x: number; y: number }> = {};
    elements.forEach((item) => {
      if (targetIds.includes(item.id) && !item.locked) {
        positions[item.id] = { x: item.x, y: item.y };
      }
    });

    dragSnapshotRef.current = elementsRef.current;
    setDragStartPositions(positions);
    setDragStartMouse({ x: canvasMouseX, y: canvasMouseY });
    setIsDragging(true);
  };

  const handleResizePointerDown = (e: React.PointerEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!selectedElement || selectedElement.locked) return;

    dragSnapshotRef.current = elementsRef.current;
    setIsResizing(true);
    setResizeHandle(handle);
    setResizeStart({
      clientX: e.clientX,
      clientY: e.clientY,
      origX: selectedElement.x,
      origY: selectedElement.y,
      origW: selectedElement.width,
      origH: selectedElement.height,
    });
  };

  // Global window listeners for multi-drag, resize, and marquee
  useEffect(() => {
    if (!isDragging && !isResizing && !marquee?.active) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scale = zoom / 100;
      const canvasMouseX = (e.clientX - rect.left) / scale;
      const canvasMouseY = (e.clientY - rect.top) / scale;

      // 1. Rubber-band Marquee selection
      if (marquee?.active) {
        setMarquee((prev) =>
          prev ? { ...prev, currentX: canvasMouseX, currentY: canvasMouseY } : null
        );
        return;
      }

      // 2. Synchronized Multi-Element Dragging
      if (isDragging && dragStartMouse && Object.keys(dragStartPositions).length > 0) {
        let rawDx = canvasMouseX - dragStartMouse.x;
        let rawDy = canvasMouseY - dragStartMouse.y;

        if (snapToGrid) {
          rawDx = Math.round(rawDx / gridSize) * gridSize;
          rawDy = Math.round(rawDy / gridSize) * gridSize;
        }

        let allowedDx = rawDx;
        let allowedDy = rawDy;

        Object.entries(dragStartPositions).forEach(([id, pos]) => {
          const el = elements.find((item) => item.id === id);
          if (!el) return;
          if (pos.x + allowedDx < 0) allowedDx = -pos.x;
          if (pos.x + el.width + allowedDx > currentPage.width) {
            allowedDx = currentPage.width - el.width - pos.x;
          }
          if (pos.y + allowedDy < 0) allowedDy = -pos.y;
          if (pos.y + el.height + allowedDy > currentPage.height) {
            allowedDy = currentPage.height - el.height - pos.y;
          }
        });

        setElements((prev) =>
          prev.map((el) => {
            const initial = dragStartPositions[el.id];
            if (initial) {
              return {
                ...el,
                x: Math.round(initial.x + allowedDx),
                y: Math.round(initial.y + allowedDy),
              };
            }
            return el;
          })
        );
      }
      // 3. Single-element 8-point boundary resize
      else if (isResizing && selectedElement && resizeStart && resizeHandle && !selectedElement.locked) {
        const dx = Math.round((e.clientX - resizeStart.clientX) / scale);
        const dy = Math.round((e.clientY - resizeStart.clientY) / scale);

        let newX = resizeStart.origX;
        let newY = resizeStart.origY;
        let newW = resizeStart.origW;
        let newH = resizeStart.origH;

        if (resizeHandle.includes('e')) {
          newW = Math.max(30, resizeStart.origW + dx);
        }
        if (resizeHandle.includes('s')) {
          newH = Math.max(16, resizeStart.origH + dy);
        }
        if (resizeHandle.includes('w')) {
          const clampedW = Math.max(30, resizeStart.origW - dx);
          newX = resizeStart.origX + (resizeStart.origW - clampedW);
          newW = clampedW;
        }
        if (resizeHandle.includes('n')) {
          const clampedH = Math.max(16, resizeStart.origH - dy);
          newY = resizeStart.origY + (resizeStart.origH - clampedH);
          newH = clampedH;
        }

        if (snapToGrid) {
          newW = Math.round(newW / gridSize) * gridSize;
          newH = Math.round(newH / gridSize) * gridSize;
          newX = Math.round(newX / gridSize) * gridSize;
          newY = Math.round(newY / gridSize) * gridSize;
        }

        newX = Math.max(0, newX);
        newY = Math.max(0, newY);
        newW = Math.min(newW, currentPage.width - newX);
        newH = Math.min(newH, currentPage.height - newY);

        updateSelectedElement({ x: newX, y: newY, width: newW, height: newH }, false);
      }
    };

    const handlePointerUp = () => {
      // If marquee selection was active, calculate intersecting elements
      if (marquee?.active) {
        const minX = Math.min(marquee.startX, marquee.currentX);
        const maxX = Math.max(marquee.startX, marquee.currentX);
        const minY = Math.min(marquee.startY, marquee.currentY);
        const maxY = Math.max(marquee.startY, marquee.currentY);

        if (maxX - minX > 5 || maxY - minY > 5) {
          const intersecting = elements.filter((el) => {
            return (
              el.x < maxX &&
              el.x + el.width > minX &&
              el.y < maxY &&
              el.y + el.height > minY
            );
          });
          const ids = intersecting.map((el) => el.id);
          setSelectedElementIds(ids);
          if (ids.length > 0) {
            toast.info(`Selected ${ids.length} element${ids.length > 1 ? 's' : ''}`);
          }
        }
        setMarquee(null);
      }

      // If drag/resize was active, compare snapshot and push to undoStack if changed
      if (dragSnapshotRef.current) {
        const snapshot = dragSnapshotRef.current;
        dragSnapshotRef.current = null;
        const currentEls = elementsRef.current;
        const hasChanged = currentEls.some((el) => {
          const snapEl = snapshot.find((s) => s.id === el.id);
          return (
            !snapEl ||
            snapEl.x !== el.x ||
            snapEl.y !== el.y ||
            snapEl.width !== el.width ||
            snapEl.height !== el.height
          );
        });
        if (hasChanged) {
          pushHistorySnapshot(snapshot);
        }
      }

      setIsDragging(false);
      setDragStartPositions({});
      setDragStartMouse(null);
      setIsResizing(false);
      setResizeHandle(null);
      setResizeStart(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    isDragging,
    isResizing,
    marquee,
    dragStartPositions,
    dragStartMouse,
    selectedElement,
    resizeHandle,
    resizeStart,
    zoom,
    currentPage,
    snapToGrid,
    gridSize,
    elements,
    updateSelectedElement,
    pushHistorySnapshot,
  ]);

  // Keyboard navigation shortcuts: Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Ctrl+A, Grouping, Duplicate, Arrow Nudges
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (previewMode) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;

      const isCtrl = e.ctrlKey || e.metaKey;

      // Undo (Ctrl+Z)
      if (isCtrl && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Redo (Ctrl+Y or Ctrl+Shift+Z)
      if ((isCtrl && e.key.toLowerCase() === 'y') || (isCtrl && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Select All (Ctrl+A)
      if (isCtrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleSelectAll();
        return;
      }

      // Group (Ctrl+G) & Ungroup (Ctrl+Shift+G)
      if (isCtrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) {
          ungroupSelectedElements();
        } else {
          groupSelectedElements();
        }
        return;
      }

      // Lock / Unlock (Ctrl+L)
      if (isCtrl && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLockSelectedElements();
        return;
      }

      // Duplicate (Ctrl+D)
      if (isCtrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelectedElement();
        return;
      }

      if (selectedElementIds.length === 0) return;

      // Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelectedElement();
        return;
      }

      // Escape: Deselect all
      if (e.key === 'Escape') {
        setSelectedElementIds([]);
        return;
      }

      // Arrow keys: move all selected elements simultaneously
      const delta = e.shiftKey ? 10 : 1;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        pushHistorySnapshot(elementsRef.current);
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const minY = Math.min(...selectedElements.map((el) => el.y));
        const actualDelta = Math.min(delta, minY);
        if (actualDelta > 0) {
          setElements((prev) =>
            prev.map((el) =>
              selectedElementIds.includes(el.id) && !el.locked
                ? { ...el, y: el.y - actualDelta }
                : el
            )
          );
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const maxBottom = Math.max(...selectedElements.map((el) => el.y + el.height));
        const maxAllowed = currentPage.height - maxBottom;
        const actualDelta = Math.min(delta, Math.max(0, maxAllowed));
        if (actualDelta > 0) {
          setElements((prev) =>
            prev.map((el) =>
              selectedElementIds.includes(el.id) && !el.locked
                ? { ...el, y: el.y + actualDelta }
                : el
            )
          );
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const minX = Math.min(...selectedElements.map((el) => el.x));
        const actualDelta = Math.min(delta, minX);
        if (actualDelta > 0) {
          setElements((prev) =>
            prev.map((el) =>
              selectedElementIds.includes(el.id) && !el.locked
                ? { ...el, x: el.x - actualDelta }
                : el
            )
          );
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const maxRight = Math.max(...selectedElements.map((el) => el.x + el.width));
        const maxAllowed = currentPage.width - maxRight;
        const actualDelta = Math.min(delta, Math.max(0, maxAllowed));
        if (actualDelta > 0) {
          setElements((prev) =>
            prev.map((el) =>
              selectedElementIds.includes(el.id) && !el.locked
                ? { ...el, x: el.x + actualDelta }
                : el
            )
          );
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedElementIds,
    selectedElements,
    previewMode,
    currentPage,
    handleUndo,
    handleRedo,
    pushHistorySnapshot,
    handleSelectAll,
    groupSelectedElements,
    ungroupSelectedElements,
    toggleLockSelectedElements,
    duplicateSelectedElement,
    deleteSelectedElement,
  ]);

  // =========================================================================
  // HTML5 Drag & Drop from Sidebar to Canvas
  // =========================================================================
  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOverCanvas(true);
  };

  const handleCanvasDragLeave = () => {
    setIsDragOverCanvas(false);
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const data = JSON.parse(raw);
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const scale = zoom / 100;

      let dropX = Math.round((e.clientX - rect.left) / scale);
      let dropY = Math.round((e.clientY - rect.top) / scale);

      if (snapToGrid) {
        dropX = Math.round(dropX / gridSize) * gridSize;
        dropY = Math.round(dropY / gridSize) * gridSize;
      }

      const elementWidth = data.width || 220;
      const elementHeight = data.height || 32;

      addElement({
        ...data,
        x: Math.max(0, Math.min(dropX, currentPage.width - elementWidth)),
        y: Math.max(0, Math.min(dropY, currentPage.height - elementHeight)),
      });
      toast.success(`Dropped ${data.fieldKey || data.staticText || data.type} onto template`);
    } catch (err) {
      console.error('Failed to parse dropped element', err);
    }
  };

  // =========================================================================
  // Corporate Letter & Ethiopian Presets (Universal Enterprise Reference)
  // =========================================================================

  /**
   * Loads Insurance Certificate Template (Matching Nyala Style with Blue Banners & Tables)
   */
  const loadInsuranceCertificatePreset = () => {
    const sample = getInsuranceCertificateSample(currentPage.width, currentPage.height);
    setElements(sample.elements);
    setReportTitle('Insurance Certificate of Insurance');
    setBackgroundImage(null);
    toast.success('Loaded Insurance Certificate Template with Blue Banners & Tables');
  };

  /**
   * Loads complete "Confirmation of Appointment Letter" (Universal Corporate HR)
   */
  const loadConfirmationAppointmentPreset = () => {
    const newItems: BoundingBoxElement[] = [
      // 1. DocuSign Envelope ID
      {
        id: `el_${Date.now()}_envelope`,
        type: 'text',
        staticText: 'Docusign Envelope ID: 4396EB95-95D1-8398-81CB-34136FFB3E07',
        x: 45,
        y: 20,
        width: 400,
        height: 18,
        fontSize: 9,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#64748b',
      },
      // 2. Company Logo
      {
        id: `el_${Date.now()}_logo`,
        type: 'image',
        staticText: branding.logoUrl || '/mk_logo.png',
        x: 45,
        y: 42,
        width: 140,
        height: 55,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#000000',
      },
      // 3. Green Brand Banner Line
      {
        id: `el_${Date.now()}_brand_line`,
        type: 'line',
        x: 45,
        y: 110,
        width: 704,
        height: 4,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#16a34a',
        backgroundColor: '#16a34a',
      },
      // 4. Ref No & Date (Right aligned header block)
      {
        id: `el_${Date.now()}_ref_date`,
        type: 'text',
        staticText: 'Ref No: {{employeeCode}}\nየደብዳቤ ቁጥር\n\nDate: {{date}}\nቀን',
        x: 520,
        y: 125,
        width: 220,
        height: 70,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'right',
        color: '#1e293b',
      },
      // 5. Staff ID, Dear [Name], Subject
      {
        id: `el_${Date.now()}_recipient_heading`,
        type: 'text',
        staticText: 'Staff ID: {{employeeCode}}\n\nDear  {{fullName}}\n\nREF: Confirmation of Appointment',
        x: 45,
        y: 205,
        width: 600,
        height: 75,
        fontSize: 13,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#0f172a',
      },
      // 6. Probation Pass Paragraph
      {
        id: `el_${Date.now()}_p1`,
        type: 'text',
        staticText: 'We are pleased to inform you that you have completed your probation period, and you are hereby confirmed permanent as per the details below.',
        x: 45,
        y: 295,
        width: 704,
        height: 45,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#334155',
      },
      // 7. Details Table Box (Job Title & Effective Date)
      {
        id: `el_${Date.now()}_table_box`,
        type: 'text',
        staticText: ' Job Title:              {{jobTitle}}\n Effective Date:      {{effectiveDate}}\n Monthly Salary:     {{salary}}',
        x: 45,
        y: 350,
        width: 600,
        height: 68,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#0f172a',
        borderColor: '#0f172a',
        borderWidth: 2,
        borderStyle: 'solid',
        borderRadius: 2,
        padding: 6,
        backgroundColor: '#f8fafc',
      },
      // 8. Body closing paragraphs
      {
        id: `el_${Date.now()}_p2`,
        type: 'text',
        staticText: 'All other terms and conditions of your employment will remain the same, in line with company policies and company staff manual.\n\nI look forward to your continued contribution to the business.\n\nYours Sincerely,',
        x: 45,
        y: 440,
        width: 704,
        height: 90,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#334155',
      },
      // 9. Signatures & Official Stamp
      {
        id: `el_${Date.now()}_sig_author`,
        type: 'text',
        staticText: 'Tsedale Tesfaye\nChief Human Resource Officer\nFor Meku Trading / Enterprise PLC',
        x: 45,
        y: 570,
        width: 320,
        height: 60,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#0f172a',
      },
      {
        id: `el_${Date.now()}_stamp_box`,
        type: 'text',
        staticText: 'MEKU TRADING PLC\nማህተም\nOFFICIAL SEAL',
        x: 240,
        y: 540,
        width: 140,
        height: 75,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'center',
        color: '#015896',
        borderColor: '#015896',
        borderWidth: 2,
        borderStyle: 'dashed',
        borderRadius: 38,
        padding: 8,
      },
      // 10. Employee Acceptance Block
      {
        id: `el_${Date.now()}_acceptance`,
        type: 'text',
        staticText: 'I, {{fullName}}, have read and understood and hereby confirm acceptance of the details of this letter as set out above.\n\nSigned: ______________________________         Date: {{date}}',
        x: 45,
        y: 670,
        width: 704,
        height: 70,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#334155',
        backgroundColor: '#fafafa',
        padding: 6,
        borderColor: '#e2e8f0',
        borderWidth: 1,
      },
      // 11. Footer line & company details
      {
        id: `el_${Date.now()}_footer_line`,
        type: 'line',
        x: 45,
        y: 1050,
        width: 704,
        height: 3,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#16a34a',
        backgroundColor: '#16a34a',
      },
      {
        id: `el_${Date.now()}_footer_text`,
        type: 'text',
        staticText: 'Bole Sub City, Addis Ababa, Ethiopia  |  +251-11-551-0000  |  www.mekutrading.com  |  info@mekutrading.com\nFurther Ahead Together!',
        x: 45,
        y: 1060,
        width: 704,
        height: 35,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'center',
        color: '#15803d',
      },
    ];

    setElements(newItems);
    setReportTitle('Confirmation of Appointment Letter');
    toast.success('Loaded Corporate Confirmation of Appointment Letter Template');
  };

  /**
   * Loads Salary & Employment Certificate Preset
   */
  const loadSalaryCertificatePreset = () => {
    const newItems: BoundingBoxElement[] = [
      {
        id: `el_${Date.now()}_logo`,
        type: 'image',
        staticText: branding.logoUrl || '/mk_logo.png',
        x: 50,
        y: 40,
        width: 130,
        height: 60,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#000000',
      },
      {
        id: `el_${Date.now()}_hdr_name`,
        type: 'text',
        staticText: `${branding.companyName || 'MEKU TRADING PLC'}\n${branding.legalName || 'መኩ ትሬዲንግ ኃ/የተ/የግ/ማ'}\nAddis Ababa, Ethiopia | TIN: 0048291048`,
        x: 190,
        y: 40,
        width: 550,
        height: 60,
        fontSize: 13,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'left',
        color: branding.primaryColor || '#015896',
      },
      {
        id: `el_${Date.now()}_hdr_line`,
        type: 'line',
        x: 50,
        y: 110,
        width: 694,
        height: 2,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#015896',
        backgroundColor: '#015896',
      },
      {
        id: `el_${Date.now()}_meta`,
        type: 'text',
        staticText: 'Ref: MK/HR/{{employeeCode}}/2026\nDate: {{date}}',
        x: 520,
        y: 125,
        width: 224,
        height: 40,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'right',
        color: '#334155',
      },
      {
        id: `el_${Date.now()}_title`,
        type: 'text',
        staticText: 'TO WHOM IT MAY CONCERN\nየሥራና የደመወዝ ማስረጃ / SALARY & EMPLOYMENT CERTIFICATE',
        x: 50,
        y: 180,
        width: 694,
        height: 44,
        fontSize: 14,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'center',
        color: '#0f172a',
        textDecoration: 'underline',
      },
      {
        id: `el_${Date.now()}_body`,
        type: 'text',
        staticText: `This is to certify that Ato/W/ro {{fullName}} (Staff ID: {{employeeCode}}) is a permanent full-time employee of ${branding.companyName || 'Meku Trading PLC'} currently serving as {{jobTitle}} in our {{department}} Department.\n\nHis/Her current monthly gross salary is {{salary}}.\n\nThis certificate is issued upon the request of the employee for official bank / administrative purposes. Our organization holds no liability beyond confirming the veracity of the above employment facts.`,
        x: 50,
        y: 250,
        width: 694,
        height: 180,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'justify',
        color: '#1e293b',
      },
      {
        id: `el_${Date.now()}_sign_block`,
        type: 'text',
        staticText: 'Sincerely,\n\n\n_______________________________\nHuman Resources Department\nMeku Trading PLC',
        x: 50,
        y: 470,
        width: 300,
        height: 110,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#0f172a',
      },
      {
        id: `el_${Date.now()}_stamp`,
        type: 'text',
        staticText: 'MEKU TRADING PLC\nማህተም\nOFFICIAL SEAL',
        x: 420,
        y: 460,
        width: 150,
        height: 80,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'center',
        color: '#015896',
        borderColor: '#015896',
        borderWidth: 2,
        borderStyle: 'dashed',
        borderRadius: 40,
        padding: 8,
      },
    ];

    setElements(newItems);
    setReportTitle('Official Salary & Employment Certificate');
    toast.success('Loaded Salary & Employment Certificate Template');
  };

  const addBrandingHeaderPreset = () => {
    pushHistorySnapshot(elementsRef.current);
    const newItems: BoundingBoxElement[] = [
      {
        id: `el_${Date.now()}_logo`,
        type: 'image',
        staticText: branding.logoUrl || '/mk_logo.png',
        x: 50,
        y: 40,
        width: 130,
        height: 60,
        fontSize: 12,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#000000',
      },
      {
        id: `el_${Date.now()}_name_en`,
        type: 'text',
        staticText: branding.companyName || 'MEKU TRADING PLC',
        x: 200,
        y: 40,
        width: 530,
        height: 28,
        fontSize: 18,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'left',
        color: branding.primaryColor || '#015896',
      },
      {
        id: `el_${Date.now()}_name_am`,
        type: 'text',
        staticText: branding.legalName || 'መኩ ትሬዲንግ ኃ/የተ/የግ/ማ',
        x: 200,
        y: 70,
        width: 530,
        height: 22,
        fontSize: 14,
        fontFamily: '"Noto Sans Ethiopic", Nyala, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#374151',
      },
      {
        id: `el_${Date.now()}_city`,
        type: 'text',
        staticText: 'Addis Ababa, Ethiopia | TIN: 0048291048 | VAT Reg: 849204 | Tel: +251-11-551-0000',
        x: 200,
        y: 94,
        width: 530,
        height: 18,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#6b7280',
      },
      {
        id: `el_${Date.now()}_line`,
        type: 'line',
        x: 50,
        y: 120,
        width: 694,
        height: 2,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: branding.primaryColor || '#015896',
        backgroundColor: branding.primaryColor || '#015896',
      },
    ];

    setElements((prev) => [...prev, ...newItems]);
    toast.success('Inserted Meku Trading PLC official letterhead header');
  };

  const addMakerCheckerStampPreset = () => {
    pushHistorySnapshot(elementsRef.current);
    const startY = currentPage.height - 180;
    const newItems: BoundingBoxElement[] = [
      {
        id: `el_${Date.now()}_maker_line`,
        type: 'line',
        x: 60,
        y: startY + 60,
        width: 200,
        height: 1,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#94a3b8',
        backgroundColor: '#94a3b8',
      },
      {
        id: `el_${Date.now()}_maker_label`,
        type: 'text',
        staticText: 'Prepared By (Maker):\nSignature & Date',
        x: 60,
        y: startY + 68,
        width: 200,
        height: 36,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#475569',
      },
      {
        id: `el_${Date.now()}_checker_line`,
        type: 'line',
        x: 530,
        y: startY + 60,
        width: 200,
        height: 1,
        fontSize: 1,
        fontFamily: 'sans-serif',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#94a3b8',
        backgroundColor: '#94a3b8',
      },
      {
        id: `el_${Date.now()}_checker_label`,
        type: 'text',
        staticText: 'Approved By (Checker):\nAuthorized Signature & Date',
        x: 530,
        y: startY + 68,
        width: 200,
        height: 36,
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        fontWeight: '600',
        fontStyle: 'normal',
        textAlign: 'left',
        color: '#475569',
      },
      {
        id: `el_${Date.now()}_stamp`,
        type: 'text',
        staticText: 'OFFICIAL ERP STAMP\nማህተም\nMEKU TRADING PLC',
        x: 310,
        y: startY + 15,
        width: 170,
        height: 75,
        fontSize: 10,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textAlign: 'center',
        color: '#015896',
        borderColor: '#015896',
        borderWidth: 2,
        borderStyle: 'dashed',
        borderRadius: 8,
        padding: 6,
      },
    ];

    setElements((prev) => [...prev, ...newItems]);
    toast.success('Inserted Ethiopian Maker-Checker Dual-Signature & Stamp block');
  };

  // =========================================================================
  // Resolve Real Data Value with Merge Fields ({{fullName}}, {{salary}}, etc.)
  // =========================================================================
  const resolveElementValue = (el: BoundingBoxElement): string => {
    if (!previewMode) {
      if (el.type === 'field') {
        const prefix = el.prefixText || '';
        const suffix = el.suffixText || '';
        return `${prefix}{{${el.fieldKey}}}${suffix}`;
      }
      return el.staticText || '';
    }

    const currentRecord = sampleRecords[selectedRecordIndex] || {};

    // 1. Single Field Element
    if (el.type === 'field' && el.fieldKey) {
      const val = currentRecord[el.fieldKey];
      if (val === null || val === undefined) return '';

      let formatted = '';
      if (el.format === 'currency' || el.fieldKey.toLowerCase().includes('salary') || el.fieldKey.toLowerCase().includes('amount')) {
        const num = Number(val);
        formatted = isNaN(num)
          ? String(val)
          : `ETB ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      } else if (el.format === 'date' || val instanceof Date || /^\d{4}-\d{2}-\d{2}/.test(String(val))) {
        try {
          const d = new Date(val);
          if (!isNaN(d.getTime())) formatted = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
          else formatted = String(val);
        } catch {
          formatted = String(val);
        }
      } else if (el.format === 'dateEth') {
        formatted = `EC: ${String(val).slice(0, 10)}`;
      } else if (typeof val === 'object') {
        formatted = val.name || val.title || JSON.stringify(val);
      } else {
        formatted = String(val);
      }

      return `${el.prefixText || ''}${formatted}${el.suffixText || ''}`;
    }

    // 2. Multiline Text or Letter paragraph with embedded {{placeholder}} tags
    let text = el.staticText || '';
    if (text.includes('{{')) {
      text = text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
        let val = currentRecord[key];

        // Intelligent key fallbacks
        if (val === undefined || val === null) {
          if (key === 'fullName' || key === 'name') {
            val = currentRecord.fullName || currentRecord.fullNameAm || currentRecord.name;
          } else if (key === 'jobTitle' || key === 'position') {
            val = currentRecord.jobTitle || currentRecord.position?.title || currentRecord.title || 'Specialist Operations';
          } else if (key === 'department') {
            val = currentRecord.department?.name || currentRecord.departmentName || currentRecord.departmentId || 'Operations';
          } else if (key === 'staffId' || key === 'employeeCode') {
            val = currentRecord.employeeCode || currentRecord.code || currentRecord.id || 'EE1238';
          } else if (key === 'effectiveDate' || key === 'hireDate') {
            val = currentRecord.hireDate || currentRecord.startDate || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
          } else if (key === 'date' || key === 'currentDate') {
            val = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
          } else if (key === 'salary') {
            val = currentRecord.basicSalary || currentRecord.salary || 35000;
          }
        }

        if (val === null || val === undefined) return `[${key}]`;

        if (key.toLowerCase().includes('salary') || key.toLowerCase().includes('amount') || typeof val === 'number') {
          const num = Number(val);
          if (!isNaN(num)) return `ETB ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }

        if (val instanceof Date || /^\d{4}-\d{2}-\d{2}/.test(String(val))) {
          try {
            return new Date(val).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          } catch {
            return String(val);
          }
        }

        return String(val);
      });
    }

    return text;
  };

  // Save Report Template Handler
  const handleSaveTemplate = async () => {
    if (!reportTitle.trim()) {
      toast.error('Please enter a template title');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<BiReport> = {
        id: initialReport?.id,
        code: reportCode.trim() || `DOC-${targetModule.toUpperCase()}-${Date.now().toString().slice(-4)}`,
        title: reportTitle.trim(),
        description: reportDescription.trim(),
        module: targetModule,
        reportType: 'DOCUMENT_TEMPLATE',
        primaryEntity: selectedEntity,
        selectedFields: elements.filter((el) => el.fieldKey).map((el) => el.fieldKey!),
        layoutConfig: {
          pageSizeKey,
          width: currentPage.width,
          height: currentPage.height,
          backgroundImage,
          bgOpacity,
          bgFit,
          printBackground,
          customWidth,
          customHeight,
          elements,
        },
        isPublic,
        status: 'ACTIVE',
      };

      const saved = await biService.saveReport(payload);
      toast.success('Visual Document Template saved successfully!');
      setSaveModalOpen(false);
      if (onSaved) onSaved(saved);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const filteredFields = fields.filter((f) =>
    !fieldsSearch.trim() ||
    f.name.toLowerCase().includes(fieldsSearch.toLowerCase()) ||
    (f.label && f.label.toLowerCase().includes(fieldsSearch.toLowerCase()))
  );

  return (
    <div className="flex flex-col w-full h-[calc(100vh-100px)] bg-slate-100 rounded-lg overflow-hidden border border-slate-200">
      {/* 1. Studio Top Navigation & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-3 md:px-4 py-2 bg-white border-b border-slate-200 text-xs shadow-xs gap-2">
        {/* Left: Back, Title, Page Size */}
        <div className="flex items-center gap-2 md:gap-3 flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          <span className="text-slate-300 hidden sm:inline">|</span>

          <span className="font-semibold text-slate-800 flex items-center gap-1.5 truncate max-w-[160px] sm:max-w-xs md:max-w-sm">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            <span className="truncate">{reportTitle || 'Untitled Template'}</span>
          </span>

          <Badge variant="outline" className="text-[10px] text-primary bg-primary/10 border-primary/20 shrink-0">
            {targetModule.toUpperCase()}
          </Badge>

          <Select value={pageSizeKey} onValueChange={(val) => setPageSizeKey(val)}>
            <SelectTrigger className="h-8 text-[11px] w-28 sm:w-36 bg-slate-50 border-slate-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PAGE_SIZES).map(([key, p]) => (
                <SelectItem key={key} value={key} className="text-xs">
                  {p.name.split('—')[0]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Center / Right: Zoom, Presets, Drawers, Save */}
        <div className="flex items-center gap-1.5 md:gap-2 flex-wrap">
          {/* Zoom Controls */}
          <div className="flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded px-1 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(40, z - 10))}
              className="text-slate-500 hover:text-slate-900 p-1"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-slate-700 w-8 text-center">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(160, z + 10))}
              className="text-slate-500 hover:text-slate-900 p-1"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              className="text-[10px] font-medium text-slate-600 hover:text-primary px-1.5 border-l border-slate-200 ml-0.5"
              title="Fit to Canvas Viewport"
            >
              Fit
            </button>
          </div>

          {/* Undo & Redo Controls (Ctrl+Z / Ctrl+Y) */}
          <div className="flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded px-1 py-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Undo (Ctrl+Z)"
            >
              <Undo className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
            >
              <Redo className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Grid, Snap, Sections & Select All */}
          <button
            type="button"
            onClick={() => setShowGrid(!showGrid)}
            className={`p-1.5 rounded border text-xs flex items-center gap-1 transition-colors ${
              showGrid ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
            title="Toggle Grid Dots Overlay"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapToGrid(!snapToGrid)}
            className={`p-1.5 rounded border text-xs flex items-center gap-1 transition-colors ${
              snapToGrid ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
            title="Snap elements to 10px alignment grid"
          >
            <Move className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowSections(!showSections)}
            className={`p-1.5 rounded border text-xs flex items-center gap-1 transition-colors ${
              showSections ? 'bg-indigo-50 border-indigo-300 text-indigo-700 font-medium' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
            title="Toggle Crystal Reports section bands overlay (Report Header, Page Header, Details, Footers)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xl:inline text-[11px]">Bands</span>
          </button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSelectAll}
            className="h-8 px-2 text-xs gap-1 border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            title="Select All Canvas Elements (Ctrl+A)"
          >
            <BoxSelect className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden lg:inline text-[11px]">Select All</span>
          </Button>

          {/* Templates Library Modal Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTemplatesModalOpen(true)}
            className="h-8 px-2.5 text-xs gap-1.5 border-emerald-300 text-emerald-800 bg-emerald-50/70 hover:bg-emerald-100 font-semibold"
            title="Browse standard ERP document templates catalog"
          >
            <FolderOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>Templates</span>
            <Badge variant="secondary" className="px-1 py-0 text-[9px] bg-emerald-100 text-emerald-700">
              {PRECONFIGURED_TEMPLATES.length}
            </Badge>
          </Button>

          {/* Modify Image & Build Template (OCR, Text Extraction, Changeable Parts) */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setOcrModalOpen(true)}
            className="h-8 px-2.5 text-xs gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-semibold shadow-xs"
            title="Import letter/slip image, modify content on image, select changeable parts, and build template"
          >
            <Wand2 className="w-3.5 h-3.5 text-emerald-200" />
            <span className="hidden md:inline">Modify Image & Template</span>
            <span className="md:hidden">OCR</span>
          </Button>

          {/* Universal Document (Image / PDF) Upload */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUniversalImport}
            accept="image/*,.pdf"
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-2 text-xs gap-1 text-indigo-700 hover:bg-indigo-50 border-indigo-200 font-medium bg-indigo-50/40"
            title="Import scanned letter, bank advice, salary slip, or multi-page PDF document"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{backgroundImage ? 'Replace Template' : 'Import Img/PDF'}</span>
          </Button>

          {/* Background Settings Popover (When an image/PDF is imported) */}
          {backgroundImage && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2 text-xs gap-1 text-slate-700 hover:bg-slate-50 border-slate-300"
                  title="Template Backdrop Settings (Opacity, Fit, Print Toggle)"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Backdrop</span>
                  <Badge variant="secondary" className="px-1 py-0 text-[9px] font-mono">
                    {bgOpacity}%
                  </Badge>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-3 flex flex-col gap-3 shadow-xl">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                    Template Backdrop
                  </span>
                  {importedFileName && (
                    <span className="text-[10px] text-gray-400 font-mono truncate max-w-[120px]" title={importedFileName}>
                      {importedFileName}
                    </span>
                  )}
                </div>

                {/* Opacity Slider */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-gray-500 font-medium">Visibility / Opacity:</span>
                    <span className="font-mono font-semibold">{bgOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={bgOpacity}
                    onChange={(e) => setBgOpacity(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                {/* Fit Mode */}
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-gray-500 font-medium">Fit Mode:</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['contain', 'cover', 'fill'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setBgFit(mode)}
                        className={`text-[10px] py-1 px-1.5 rounded border capitalize transition-colors ${
                          bgFit === mode
                            ? 'bg-primary/10 border-primary text-primary font-bold'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Print Background Toggle */}
                <div className="flex items-center space-x-2 pt-1 border-t">
                  <Checkbox
                    id="print-bg-toggle"
                    checked={printBackground}
                    onCheckedChange={(c) => setPrintBackground(Boolean(c))}
                  />
                  <Label htmlFor="print-bg-toggle" className="text-xs cursor-pointer">
                    Print with document
                  </Label>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExtractElementsFromBackdrop}
                    className="w-full h-7 text-xs text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-300 font-semibold gap-1 cursor-pointer"
                    title="Extract editable text boxes & layout from this backdrop image"
                  >
                    <Wand2 className="w-3 h-3 text-emerald-600" />
                    Convert Backdrop to Canvas Parts
                  </Button>
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setBgOpacity(bgOpacity > 0 ? 0 : 25)}
                      className="h-7 text-xs text-slate-600 hover:text-slate-800 px-2 cursor-pointer"
                    >
                      {bgOpacity > 0 ? 'Hide Guide' : 'Show Guide'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setBackgroundImage(null);
                        setImportedFileName(null);
                        toast.info('Template background removed');
                      }}
                      className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-2 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      Remove
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}

          {/* Drawer Toggles */}
          <Button
            variant={leftDrawerOpen ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setLeftDrawerOpen(!leftDrawerOpen)}
            className="h-8 px-2 text-xs gap-1"
            title="Toggle Schema Palette Drawer"
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Palette</span>
          </Button>

          <Button
            variant={rightInspectorOpen ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setRightInspectorOpen(!rightInspectorOpen)}
            className="h-8 px-2 text-xs gap-1"
            title="Toggle Properties Inspector"
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Inspector</span>
          </Button>

          {/* Live Preview Toggle */}
          <Button
            variant={previewMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setPreviewMode(!previewMode)}
            className={`h-8 px-2.5 text-xs gap-1.5 ${
              previewMode ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''
            }`}
          >
            {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{previewMode ? 'Edit' : 'Preview'}</span>
          </Button>

          {/* Save Template */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setSaveModalOpen(true)}
            className="h-8 px-3 text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </Button>
        </div>
      </div>

      {/* 2. Studio Workspace: Left Palette + Center Canvas + Right Property Inspector */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile backdrop for left drawer */}
        {leftDrawerOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/40 z-30 backdrop-blur-2xs"
            onClick={() => setLeftDrawerOpen(false)}
          />
        )}

        {/* Left Drawer: Live Database Fields & Element Tools */}
        {leftDrawerOpen && (
          <div className="w-72 bg-white border-r border-slate-200 flex flex-col overflow-y-auto p-3 gap-3 shrink-0 z-40 max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:shadow-2xl">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100 md:hidden">
              <span className="text-xs font-bold text-slate-700">Schema & Palette</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLeftDrawerOpen(false)}
                className="h-6 w-6 p-0 text-slate-500"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-primary" />
                Live ERP Schema
              </span>

              <div className="flex flex-col gap-1">
                <Label className="text-[10px] text-slate-500 font-semibold uppercase">Module</Label>
                <Select value={selectedModule} onValueChange={setSelectedModule}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modules</SelectItem>
                    {modules.map((m) => (
                      <SelectItem key={m.key} value={m.key}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>


            <div className="flex flex-col gap-1">
              <Label className="text-[10px] text-gray-500 font-semibold uppercase">Entity</Label>
              <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {entities.map((e) => (
                    <SelectItem key={e.key} value={e.key}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Corporate Letterhead & Approval Presets */}
          <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
              <span>Enterprise Presets</span>
              <Sparkles className="w-3 h-3 text-emerald-600" />
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={addBrandingHeaderPreset}
                className="flex items-center gap-1.5 p-1.5 rounded border border-amber-200 bg-amber-50/60 hover:bg-amber-100/80 text-[11px] font-medium text-amber-900 transition-colors text-left"
                title="Add Meku Enterprise Letterhead Header"
              >
                <Building2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">Add Header</span>
              </button>

              <button
                type="button"
                onClick={addMakerCheckerStampPreset}
                className="flex items-center gap-1.5 p-1.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-800 transition-colors text-left"
                title="Add Maker-Checker Approval & Official Stamp Block"
              >
                <FileCheck className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="truncate">Add Stamp</span>
              </button>

              <button
                type="button"
                onClick={loadInsuranceCertificatePreset}
                className="flex items-center gap-1.5 p-1.5 rounded border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-[11px] font-medium text-blue-900 transition-colors text-left"
                title="Load Royal Blue Insurance Certificate Preset"
              >
                <FileCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">Insurance</span>
              </button>

              <button
                type="button"
                onClick={loadConfirmationAppointmentPreset}
                className="flex items-center gap-1.5 p-1.5 rounded border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100 text-[11px] font-medium text-emerald-900 transition-colors text-left"
                title="Load Confirmation of Permanent Appointment Preset"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Appointment</span>
              </button>

              <button
                type="button"
                onClick={loadSalaryCertificatePreset}
                className="col-span-2 flex items-center gap-1.5 p-1.5 rounded border border-sky-200 bg-sky-50/60 hover:bg-sky-100 text-[11px] font-medium text-sky-900 transition-colors text-left"
                title="Load Official Salary Verification Certificate Preset"
              >
                <FileCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="truncate">Salary Verification Certificate</span>
              </button>
            </div>
          </div>

          {/* Add Basic Elements */}
          <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Document Elements
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: 'Heading or Title',
                      fontSize: 16,
                      fontWeight: 'bold',
                      width: 320,
                      height: 34,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: 'Heading or Title',
                    fontSize: 16,
                    fontWeight: 'bold',
                    width: 320,
                    height: 34,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag onto canvas"
              >
                <Heading1 className="w-3.5 h-3.5 text-gray-600" />
                <span>Title</span>
              </div>

              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: 'We are pleased to inform you that {{fullName}} has completed probation.',
                      fontSize: 12,
                      width: 500,
                      height: 60,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: 'We are pleased to inform you that {{fullName}} has completed probation.',
                    fontSize: 12,
                    width: 500,
                    height: 60,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag onto canvas"
              >
                <Type className="w-3.5 h-3.5 text-gray-600" />
                <span>Letter Body</span>
              </div>

              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'line',
                      width: 300,
                      height: 2,
                      backgroundColor: '#1e293b',
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'line',
                    width: 300,
                    height: 2,
                    backgroundColor: '#1e293b',
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag onto canvas"
              >
                <Minus className="w-3.5 h-3.5 text-gray-600" />
                <span>Divider</span>
              </div>

              {/* Whiteout / Mask Box (Erase/cover pre-printed text on scanned templates/slips) */}
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: '',
                      backgroundColor: '#ffffff',
                      borderWidth: 0,
                      width: 160,
                      height: 28,
                      zIndex: 25,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: '',
                    backgroundColor: '#ffffff',
                    borderWidth: 0,
                    width: 160,
                    height: 28,
                    zIndex: 25,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-amber-200 bg-amber-50/60 hover:bg-white hover:border-amber-400 text-xs cursor-grab active:cursor-grabbing transition-colors text-amber-900"
                title="Whiteout Mask: Place over pre-printed text on imported scans to erase/cover it"
              >
                <Scissors className="w-3.5 h-3.5 text-amber-700" />
                <span>Whiteout Mask</span>
              </div>

              {/* Checkbox / Checklist */}
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: '☑ Approved / Verified',
                      fontSize: 11,
                      width: 160,
                      height: 28,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: '☑ Approved / Verified',
                    fontSize: 11,
                    width: 160,
                    height: 28,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag checkbox onto canvas"
              >
                <CheckSquare className="w-3.5 h-3.5 text-gray-600" />
                <span>Checkbox</span>
              </div>

              {/* Signature Line */}
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: '___________________________\nAuthorized Signatory & Date',
                      fontSize: 10,
                      textAlign: 'center',
                      width: 200,
                      height: 42,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: '___________________________\nAuthorized Signatory & Date',
                    fontSize: 10,
                    textAlign: 'center',
                    width: 200,
                    height: 42,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag signature line onto canvas"
              >
                <FileCheck className="w-3.5 h-3.5 text-gray-600" />
                <span>Signature Line</span>
              </div>

              {/* Bordered Table / Details Box */}
              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'text',
                      staticText: 'Item / Description | Amount\n---------------------------------\nBasic Salary: {{salary}}\nAllowances: ETB 0.00\nNet Pay: {{salary}}',
                      fontSize: 10,
                      fontFamily: '"Courier New", Courier, monospace',
                      borderWidth: 1,
                      borderColor: '#cbd5e1',
                      padding: 6,
                      backgroundColor: '#f8fafc',
                      width: 280,
                      height: 80,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'text',
                    staticText: 'Item / Description | Amount\n---------------------------------\nBasic Salary: {{salary}}\nAllowances: ETB 0.00\nNet Pay: {{salary}}',
                    fontSize: 10,
                    fontFamily: '"Courier New", Courier, monospace',
                    borderWidth: 1,
                    borderColor: '#cbd5e1',
                    padding: 6,
                    backgroundColor: '#f8fafc',
                    width: 280,
                    height: 80,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag table / slip box onto canvas"
              >
                <Layers className="w-3.5 h-3.5 text-gray-600" />
                <span>Slip Grid Box</span>
              </div>

              <div
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({
                      type: 'stamp',
                      staticText: 'OFFICIAL ERP STAMP\nማህተም\nMEKU TRADING PLC',
                      fontSize: 10,
                      fontWeight: 'bold',
                      textAlign: 'center',
                      color: '#015896',
                      borderColor: '#015896',
                      borderWidth: 2,
                      borderStyle: 'dashed',
                      borderRadius: 36,
                      width: 140,
                      height: 70,
                    })
                  );
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() =>
                  addElement({
                    type: 'stamp',
                    staticText: 'OFFICIAL ERP STAMP\nማህተም\nMEKU TRADING PLC',
                    fontSize: 10,
                    fontWeight: 'bold',
                    textAlign: 'center',
                    color: '#015896',
                    borderColor: '#015896',
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderRadius: 36,
                    width: 140,
                    height: 70,
                  })
                }
                className="flex items-center gap-1.5 p-2 rounded border border-gray-200 bg-gray-50 hover:bg-white hover:border-primary/50 text-xs cursor-grab active:cursor-grabbing transition-colors"
                title="Click or drag onto canvas"
              >
                <FileCheck className="w-3.5 h-3.5 text-gray-600" />
                <span>Seal Stamp</span>
              </div>
            </div>
          </div>

          {/* Database Schema Fields Palette */}
          <div className="flex flex-col gap-2 pt-2 border-t border-gray-100 flex-1 min-h-[220px]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Database Fields ({fields.length})
              </span>
              <span className="text-[10px] text-primary font-medium">Drag to place</span>
            </div>

            <Input
              placeholder="Search fields..."
              value={fieldsSearch}
              onChange={(e) => setFieldsSearch(e.target.value)}
              className="h-7 text-xs bg-gray-50"
            />

            <div className="flex flex-col gap-1 overflow-y-auto pr-1 flex-1 max-h-[340px]">
              {filteredFields
                .filter((f) => !f.isRelation)
                .map((field) => {
                  const isSalary = field.name.toLowerCase().includes('salary') || field.name.toLowerCase().includes('amount');
                  const isDate = field.name.toLowerCase().includes('date') || field.type.toLowerCase().includes('date');

                  const fieldPayload: Partial<BoundingBoxElement> = {
                    type: 'field',
                    fieldKey: field.name,
                    format: isSalary ? 'currency' : isDate ? 'date' : 'text',
                    fontWeight: isSalary ? 'bold' : 'normal',
                    width: isSalary ? 180 : 230,
                    height: 32,
                    fontSize: 13,
                    fontFamily: 'Inter, sans-serif',
                    color: '#111827',
                  };

                  return (
                    <div
                      key={field.name}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/json', JSON.stringify(fieldPayload));
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => addElement(fieldPayload)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded bg-gray-50 hover:bg-blue-50 hover:text-blue-700 border border-gray-200/80 text-left text-xs cursor-grab active:cursor-grabbing transition-colors group select-none"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <Move className="w-3 h-3 text-gray-400 group-hover:text-blue-500 shrink-0" />
                        <span className="font-mono text-[11px] text-gray-700 group-hover:text-blue-700 truncate">
                          {field.name}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono ml-2 shrink-0">
                        {isSalary ? 'ETB' : isDate ? 'Date' : field.type}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
        )}

        {/* Center Canvas Area */}
        <div
          ref={canvasContainerRef}
          className={`flex-1 bg-slate-100/90 overflow-auto p-4 md:p-8 flex items-start justify-center relative select-none transition-colors min-w-0 ${
            isDragOverCanvas ? 'bg-blue-100/60 ring-2 ring-primary/40 ring-inset' : ''
          }`}
          onDragOver={handleCanvasDragOver}
          onDragLeave={handleCanvasDragLeave}
          onDrop={handleCanvasDrop}
        >
          {previewMode && (
            <div className="fixed top-28 z-30 bg-gray-900/90 text-white rounded-full px-4 py-1.5 shadow-lg flex items-center gap-3 text-xs backdrop-blur-xs">
              <span className="text-gray-300 font-medium">Record Preview:</span>
              <button
                type="button"
                onClick={() => setSelectedRecordIndex((i) => Math.max(0, i - 1))}
                disabled={selectedRecordIndex === 0}
                className="p-1 hover:text-blue-400 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono font-semibold">
                {selectedRecordIndex + 1} of {sampleRecords.length || 1}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRecordIndex((i) => Math.min(sampleRecords.length - 1, i + 1))}
                disabled={selectedRecordIndex >= sampleRecords.length - 1}
                className="p-1 hover:text-blue-400 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-gray-400 text-[11px] truncate max-w-xs">
                ({sampleRecords[selectedRecordIndex]?.fullName || sampleRecords[selectedRecordIndex]?.name || sampleRecords[selectedRecordIndex]?.code || 'Record'})
              </span>
            </div>
          )}

          {/* Floating Crystal Action Toolbar when multiple elements are selected */}
          {selectedElementIds.length > 1 && !previewMode && (
            <div className="fixed top-24 z-30 bg-slate-900/95 text-white rounded-full px-3.5 py-1.5 shadow-2xl flex items-center gap-1.5 text-xs backdrop-blur-md border border-slate-700 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center gap-1.5 pr-2 border-r border-slate-700">
                <Badge className="bg-blue-600 text-white font-mono text-[10px] px-1.5 py-0">
                  {selectedElementIds.length}
                </Badge>
                <span className="font-semibold text-slate-200 text-[11px]">Selected</span>
              </div>

              {/* Group / Ungroup */}
              <button
                type="button"
                onClick={groupSelectedElements}
                className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors text-[11px]"
                title="Group Selected Elements (Ctrl+G)"
              >
                <Group className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Group</span>
              </button>
              <button
                type="button"
                onClick={ungroupSelectedElements}
                className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors text-[11px]"
                title="Ungroup Selected Elements (Ctrl+Shift+G)"
              >
                <Ungroup className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Ungroup</span>
              </button>

              <div className="h-4 w-px bg-slate-700" />

              {/* Quick Alignment */}
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={alignLeft}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Left Edges"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={alignCenterH}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Centers Horizontally"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={alignRight}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Right Edges"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={alignTop}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Top Edges"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={alignCenterV}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Centers Vertically"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={alignBottom}
                  className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  title="Align Bottom Edges"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-4 w-px bg-slate-700" />

              {/* Distribution */}
              <button
                type="button"
                onClick={distributeHorizontally}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                title="Distribute Horizontally"
              >
                <AlignHorizontalDistributeCenter className="w-3.5 h-3.5 text-blue-400" />
              </button>
              <button
                type="button"
                onClick={distributeVertically}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                title="Distribute Vertically"
              >
                <AlignVerticalDistributeCenter className="w-3.5 h-3.5 text-blue-400" />
              </button>

              <div className="h-4 w-px bg-slate-700" />

              {/* Make Same Size */}
              <button
                type="button"
                onClick={makeSameWidth}
                className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors text-[10px] font-mono"
                title="Make All Same Width (matches primary item)"
              >
                Same W
              </button>
              <button
                type="button"
                onClick={makeSameHeight}
                className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors text-[10px] font-mono"
                title="Make All Same Height (matches primary item)"
              >
                Same H
              </button>

              <div className="h-4 w-px bg-slate-700" />

              {/* Lock / Unlock */}
              <button
                type="button"
                onClick={toggleLockSelectedElements}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                title="Lock / Unlock Position (Ctrl+L)"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              </button>

              {/* Duplicate & Delete */}
              <button
                type="button"
                onClick={duplicateSelectedElement}
                className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                title="Duplicate Selected (Ctrl+D)"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={deleteSelectedElement}
                className="p-1 rounded hover:bg-red-950 text-red-400 hover:text-red-300 transition-colors"
                title="Delete Selected (Delete)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedElementIds([])}
                className="p-1 text-slate-400 hover:text-white ml-0.5"
                title="Deselect All (Esc)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Interactive Document Paper Sheet */}
          <div
            ref={canvasRef}
            data-canvas-background="true"
            onMouseDown={handleCanvasMouseDown}
            style={{
              width: `${currentPage.width * (zoom / 100)}px`,
              height: `${currentPage.height * (zoom / 100)}px`,
              transformOrigin: 'top center',
            }}
            className="bg-white shadow-2xl relative transition-all border border-gray-300 overflow-hidden"
          >
            {/* Optional Grid Pattern for Precision Alignment */}
            {showGrid && !previewMode && (
              <div
                data-canvas-background="true"
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: `radial-gradient(circle, #94a3b8 1px, transparent 1px)`,
                  backgroundSize: `${gridSize * (zoom / 100)}px ${gridSize * (zoom / 100)}px`,
                }}
              />
            )}

            {/* Background Image / Letterhead */}
            {backgroundImage && (
              <img
                src={backgroundImage}
                alt="Template Letterhead"
                style={{
                  opacity: bgOpacity / 100,
                  objectFit: bgFit,
                }}
                className="absolute inset-0 w-full h-full pointer-events-none select-none"
              />
            )}

            {/* Crystal Reports Section Bands */}
            {showSections && !previewMode && (
              <div className="absolute inset-0 pointer-events-none select-none z-1">
                {/* Report Header Divider */}
                <div
                  style={{ top: `${sectionBands.reportHeader * (zoom / 100)}px` }}
                  className="absolute inset-x-0 border-b border-dashed border-indigo-400/60 flex items-center justify-between px-2 py-0.5"
                >
                  <span className="text-[9px] font-bold tracking-wider uppercase text-indigo-700 bg-indigo-50/90 px-1.5 py-0.5 rounded border border-indigo-200 shadow-2xs">
                    RH • Report Header (0 – {sectionBands.reportHeader}px)
                  </span>
                  <span className="text-[9px] text-indigo-500/80 font-mono">Logo / Org Title</span>
                </div>

                {/* Page Header Divider */}
                <div
                  style={{ top: `${(sectionBands.reportHeader + sectionBands.pageHeader) * (zoom / 100)}px` }}
                  className="absolute inset-x-0 border-b border-dashed border-blue-400/60 flex items-center justify-between px-2 py-0.5"
                >
                  <span className="text-[9px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50/90 px-1.5 py-0.5 rounded border border-blue-200 shadow-2xs">
                    PH • Page Header ({sectionBands.reportHeader} – {sectionBands.reportHeader + sectionBands.pageHeader}px)
                  </span>
                  <span className="text-[9px] text-blue-500/80 font-mono">Column Headers / Ref No</span>
                </div>

                {/* Report Footer Divider */}
                <div
                  style={{ top: `${(currentPage.height - sectionBands.reportFooter - sectionBands.pageFooter) * (zoom / 100)}px` }}
                  className="absolute inset-x-0 border-b border-dashed border-emerald-400/60 flex items-center justify-between px-2 py-0.5"
                >
                  <span className="text-[9px] font-bold tracking-wider uppercase text-emerald-700 bg-emerald-50/90 px-1.5 py-0.5 rounded border border-emerald-200 shadow-2xs">
                    D • Details (Main Body)
                  </span>
                  <span className="text-[9px] text-emerald-500/80 font-mono">Dynamic Content / Tables</span>
                </div>

                {/* Page Footer Divider */}
                <div
                  style={{ top: `${(currentPage.height - sectionBands.pageFooter) * (zoom / 100)}px` }}
                  className="absolute inset-x-0 border-b border-dashed border-purple-400/60 flex items-center justify-between px-2 py-0.5"
                >
                  <span className="text-[9px] font-bold tracking-wider uppercase text-purple-700 bg-purple-50/90 px-1.5 py-0.5 rounded border border-purple-200 shadow-2xs">
                    RF • Report Footer (Totals & Approvals)
                  </span>
                  <span className="text-[9px] text-purple-500/80 font-mono">Maker-Checker / Ethiopian Seal</span>
                </div>
              </div>
            )}

            {/* Rubber-band Marquee Selection Box */}
            {marquee?.active && (
              <div
                style={{
                  position: 'absolute',
                  left: `${Math.min(marquee.startX, marquee.currentX) * (zoom / 100)}px`,
                  top: `${Math.min(marquee.startY, marquee.currentY) * (zoom / 100)}px`,
                  width: `${Math.abs(marquee.currentX - marquee.startX) * (zoom / 100)}px`,
                  height: `${Math.abs(marquee.currentY - marquee.startY) * (zoom / 100)}px`,
                  zIndex: 60,
                  pointerEvents: 'none',
                }}
                className="border-2 border-dashed border-blue-500 bg-blue-500/15 rounded-xs"
              />
            )}

            {/* Rendered Elements */}
            {elements.map((el) => {
              const isSelected = selectedElementIds.includes(el.id) && !previewMode;
              const isGrouped = Boolean(el.groupId);
              const scale = zoom / 100;

              return (
                <div
                  key={el.id}
                  onClick={(e) => handleElementClick(e, el)}
                  onMouseDown={(e) => handleMouseDownOnElement(e, el)}
                  style={{
                    position: 'absolute',
                    left: `${el.x * scale}px`,
                    top: `${el.y * scale}px`,
                    width: `${el.width * scale}px`,
                    height: `${el.height * scale}px`,
                    fontSize: `${el.fontSize * scale}px`,
                    fontFamily: el.fontFamily,
                    fontWeight: el.fontWeight,
                    fontStyle: el.fontStyle,
                    textDecoration: el.textDecoration || 'none',
                    textAlign: el.textAlign,
                    textTransform: el.textTransform || 'none',
                    color: el.color,
                    backgroundColor: el.backgroundColor || 'transparent',
                    border: isSelected
                      ? '2px solid #2563eb'
                      : el.locked
                        ? '1px dashed #f59e0b'
                        : isGrouped
                          ? '1px dashed #6366f1'
                          : el.borderWidth
                            ? `${el.borderWidth}px ${el.borderStyle || 'solid'} ${el.borderColor || '#000'}`
                            : '1px dashed rgba(0,0,0,0.18)',
                    borderRadius: el.borderRadius ? `${el.borderRadius * scale}px` : undefined,
                    padding: el.padding ? `${el.padding * scale}px` : '2px 4px',
                    cursor: previewMode
                      ? 'default'
                      : el.locked
                        ? 'not-allowed'
                        : isDragging && isSelected
                          ? 'grabbing'
                          : 'grab',
                    zIndex: isSelected ? 30 : el.zIndex || 10,
                  }}
                  className={`flex items-start transition-shadow select-none group/el ${
                    isSelected ? 'shadow-lg ring-2 ring-blue-500/30' : ''
                  }`}
                >
                  {/* Group tag pill */}
                  {isSelected && isGrouped && (
                    <span className="absolute -top-4 right-0 px-1 py-0.2 text-[8px] font-mono font-bold bg-indigo-600 text-white rounded shadow-xs pointer-events-none">
                      GROUP
                    </span>
                  )}
                  {/* Lock badge */}
                  {el.locked && (
                    <span className="absolute -top-3.5 left-0 p-0.5 bg-amber-500 text-white rounded-xs shadow-xs pointer-events-none">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}

                  {el.type === 'image' && el.staticText ? (
                    <img
                      src={el.staticText}
                      alt="Element"
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  ) : el.type === 'line' ? (
                    <div className="w-full h-full bg-current" />
                  ) : (
                    <div className="w-full h-full select-none leading-relaxed whitespace-pre-wrap overflow-hidden">
                      {resolveElementValue(el)}
                    </div>
                  )}

                  {/* 8 Interactive Boundary Resize Handles: Rendered on single element selection only */}
                  {isSelected && selectedElementIds.length === 1 && !el.locked && (
                    <>
                      {/* NW */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'nw')}
                        className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize z-40 hover:scale-125"
                      />
                      {/* N */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'n')}
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-ns-resize z-40 hover:scale-125"
                      />
                      {/* NE */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'ne')}
                        className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-nesw-resize z-40 hover:scale-125"
                      />
                      {/* W */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'w')}
                        className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-ew-resize z-40 hover:scale-125"
                      />
                      {/* E */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'e')}
                        className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-ew-resize z-40 hover:scale-125"
                      />
                      {/* SW */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'sw')}
                        className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-nesw-resize z-40 hover:scale-125"
                      />
                      {/* S */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 's')}
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-ns-resize z-40 hover:scale-125"
                      />
                      {/* SE */}
                      <div
                        onPointerDown={(e) => handleResizePointerDown(e, 'se')}
                        className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize z-40 hover:scale-125"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile backdrop for right inspector */}
        {rightInspectorOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black/40 z-30 backdrop-blur-2xs"
            onClick={() => setRightInspectorOpen(false)}
          />
        )}

        {/* Right Drawer: Properties Inspector */}
        {rightInspectorOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-80 bg-white border-l border-slate-200 flex flex-col p-4 gap-4 overflow-y-auto shrink-0 z-40 max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Settings2 className="w-4 h-4 text-primary" />
                {selectedElementIds.length > 1
                  ? `Batch Inspector (${selectedElementIds.length})`
                  : 'Element Inspector'}
              </span>

              <div className="flex items-center gap-1">
                {selectedElementIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={duplicateSelectedElement}
                      className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                      title="Duplicate (Ctrl+D)"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={deleteSelectedElement}
                      className="p-1 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                      title="Delete (Delete)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRightInspectorOpen(false)}
                  className="h-6 w-6 p-0 text-slate-500 md:hidden ml-1"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

          {selectedElementIds.length > 1 ? (
            <div className="flex flex-col gap-3.5 text-xs">
              {/* Batch Header Summary */}
              <div className="bg-blue-50/80 border border-blue-200/80 rounded-md p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BoxSelect className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="font-bold text-blue-900 text-xs">{selectedElementIds.length} Elements Selected</p>
                    <p className="text-[10px] text-blue-600">Move together or edit in batch</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedElementIds([])}
                  className="h-6 text-[10px] text-blue-700 hover:bg-blue-100 px-1.5"
                >
                  Deselect
                </Button>
              </div>

              {/* Crystal Reports Grouping & Lock */}
              <div className="flex flex-col gap-2 p-2.5 rounded border border-gray-200 bg-gray-50/60">
                <span className="text-[10px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1">
                  <Group className="w-3 h-3 text-indigo-600" />
                  Crystal Reports Grouping & Lock
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={groupSelectedElements}
                    className="h-7 text-[11px] gap-1 bg-white hover:bg-indigo-50 border-indigo-200 text-indigo-700 font-medium"
                    title="Group Elements (Ctrl+G)"
                  >
                    <Group className="w-3 h-3" />
                    <span>Group (Ctrl+G)</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={ungroupSelectedElements}
                    className="h-7 text-[11px] gap-1 bg-white hover:bg-slate-50 border-gray-200 text-gray-700 font-medium"
                    title="Ungroup Elements (Ctrl+Shift+G)"
                  >
                    <Ungroup className="w-3 h-3" />
                    <span>Ungroup</span>
                  </Button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleLockSelectedElements}
                  className="h-7 text-[11px] gap-1 bg-white hover:bg-amber-50 border-amber-200 text-amber-700 font-medium justify-center"
                  title="Lock or Unlock Positions (Ctrl+L)"
                >
                  <Lock className="w-3 h-3" />
                  <span>Toggle Position Lock (Ctrl+L)</span>
                </Button>
              </div>

              {/* Alignment & Sizing Suite */}
              <div className="flex flex-col gap-2 p-2.5 rounded border border-gray-200 bg-gray-50/60">
                <span className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">
                  Alignment & Sizing Suite
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500 font-medium">Align Edges & Centers:</span>
                  <div className="grid grid-cols-3 gap-1">
                    <Button variant="outline" size="sm" onClick={alignLeft} className="h-7 text-[10px] bg-white gap-1" title="Align Left">
                      <AlignLeft className="w-3 h-3" /> Left
                    </Button>
                    <Button variant="outline" size="sm" onClick={alignCenterH} className="h-7 text-[10px] bg-white gap-1" title="Center Horizontally">
                      <AlignCenter className="w-3 h-3" /> Center H
                    </Button>
                    <Button variant="outline" size="sm" onClick={alignRight} className="h-7 text-[10px] bg-white gap-1" title="Align Right">
                      <AlignRight className="w-3 h-3" /> Right
                    </Button>
                    <Button variant="outline" size="sm" onClick={alignTop} className="h-7 text-[10px] bg-white gap-1" title="Align Top">
                      <ArrowUp className="w-3 h-3" /> Top
                    </Button>
                    <Button variant="outline" size="sm" onClick={alignCenterV} className="h-7 text-[10px] bg-white gap-1" title="Center Vertically">
                      <Minus className="w-3 h-3" /> Center V
                    </Button>
                    <Button variant="outline" size="sm" onClick={alignBottom} className="h-7 text-[10px] bg-white gap-1" title="Align Bottom">
                      <ArrowDown className="w-3 h-3" /> Bottom
                    </Button>
                  </div>
                </div>

                {/* Even Distribution */}
                <div className="flex flex-col gap-1 pt-1 border-t border-gray-200">
                  <span className="text-[10px] text-gray-500 font-medium">Distribute Evenly:</span>
                  <div className="grid grid-cols-2 gap-1">
                    <Button variant="outline" size="sm" onClick={distributeHorizontally} className="h-7 text-[10px] bg-white gap-1" title="Distribute Horizontally">
                      <AlignHorizontalDistributeCenter className="w-3 h-3 text-blue-600" /> Space H
                    </Button>
                    <Button variant="outline" size="sm" onClick={distributeVertically} className="h-7 text-[10px] bg-white gap-1" title="Distribute Vertically">
                      <AlignVerticalDistributeCenter className="w-3 h-3 text-blue-600" /> Space V
                    </Button>
                  </div>
                </div>

                {/* Same Width / Height & Page Centering */}
                <div className="flex flex-col gap-1 pt-1 border-t border-gray-200">
                  <span className="text-[10px] text-gray-500 font-medium">Match Size & Center Page:</span>
                  <div className="grid grid-cols-2 gap-1">
                    <Button variant="outline" size="sm" onClick={makeSameWidth} className="h-7 text-[10px] bg-white font-mono" title="Make Same Width">
                      Same Width
                    </Button>
                    <Button variant="outline" size="sm" onClick={makeSameHeight} className="h-7 text-[10px] bg-white font-mono" title="Make Same Height">
                      Same Height
                    </Button>
                  </div>
                  <Button variant="outline" size="sm" onClick={centerSelectedOnPageH} className="h-7 text-[10px] bg-white mt-0.5 justify-center" title="Center on Page Horizontally">
                    Center Selection on Page
                  </Button>
                </div>
              </div>

              {/* Batch Typography */}
              <div className="flex flex-col gap-2 p-2.5 rounded border border-gray-200 bg-gray-50/60">
                <span className="text-[10px] font-bold text-gray-700 uppercase tracking-wider">
                  Batch Typography
                </span>
                <div className="flex flex-col gap-1">
                  <Label className="text-[10px] text-gray-500">Font Family</Label>
                  <Select onValueChange={(val) => updateSelectedElement({ fontFamily: val })}>
                    <SelectTrigger className="h-7 text-xs bg-white">
                      <SelectValue placeholder="Change Font Family..." />
                    </SelectTrigger>
                    <SelectContent>
                      {FONT_FAMILIES.map((f) => (
                        <SelectItem key={f.value} value={f.value}>
                          {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-500">Font Size (+/-)</Label>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          pushHistorySnapshot(elementsRef.current);
                          const newElements = elements.map((el) =>
                            selectedElementIds.includes(el.id)
                              ? { ...el, fontSize: Math.max(8, el.fontSize - 1) }
                              : el
                          );
                          setElements(newElements);
                        }}
                        className="h-7 flex-1 bg-white text-xs font-bold"
                        title="Decrease font size"
                      >
                        - 1px
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          pushHistorySnapshot(elementsRef.current);
                          const newElements = elements.map((el) =>
                            selectedElementIds.includes(el.id)
                              ? { ...el, fontSize: Math.min(72, el.fontSize + 1) }
                              : el
                          );
                          setElements(newElements);
                        }}
                        className="h-7 flex-1 bg-white text-xs font-bold"
                        title="Increase font size"
                      >
                        + 1px
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-500">Font Color</Label>
                    <Input
                      type="color"
                      defaultValue="#111827"
                      onChange={(e) => updateSelectedElement({ color: e.target.value })}
                      className="h-7 p-0.5 bg-white cursor-pointer"
                    />
                  </div>
                </div>

                {/* Alignment buttons */}
                <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                  <span className="text-[10px] text-gray-500 font-medium">Text Align:</span>
                  <div className="flex items-center gap-1">
                    {(['left', 'center', 'right', 'justify'] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() => updateSelectedElement({ textAlign: align })}
                        className="p-1 rounded border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
                        title={`Align ${align}`}
                      >
                        {align === 'left' ? <AlignLeft className="w-3 h-3" /> :
                         align === 'center' ? <AlignCenter className="w-3 h-3" /> :
                         align === 'right' ? <AlignRight className="w-3 h-3" /> :
                         <AlignJustify className="w-3 h-3" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Crystal Section Assignment */}
              <div className="flex flex-col gap-1.5 p-2.5 rounded border border-gray-200 bg-gray-50/60">
                <span className="text-[10px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1">
                  <Layers className="w-3 h-3 text-indigo-600" />
                  Crystal Section Assignment
                </span>
                <Select
                  onValueChange={(val: any) => {
                    updateSelectedElement({ section: val });
                    toast.info(`Assigned ${selectedElementIds.length} items to section`);
                  }}
                >
                  <SelectTrigger className="h-7 text-xs bg-white">
                    <SelectValue placeholder="Assign Section to Selection..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reportHeader">Report Header (RH • Logo, Title)</SelectItem>
                    <SelectItem value="pageHeader">Page Header (PH • Columns, Ref)</SelectItem>
                    <SelectItem value="details">Details (Main Dynamic Body)</SelectItem>
                    <SelectItem value="reportFooter">Report Footer (RF • Totals, Summary)</SelectItem>
                    <SelectItem value="pageFooter">Page Footer (PF • Stamp, Signatures)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Layering & Quick Actions */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <Button variant="outline" size="sm" onClick={bringToFront} className="h-7 text-[11px] gap-1 bg-white">
                  <ArrowUp className="w-3 h-3" /> To Front
                </Button>
                <Button variant="outline" size="sm" onClick={sendToBack} className="h-7 text-[11px] gap-1 bg-white">
                  <ArrowDown className="w-3 h-3" /> To Back
                </Button>
              </div>
            </div>
          ) : selectedElement ? (
            <div className="flex flex-col gap-3.5 text-xs">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-[11px] font-mono">
                  {selectedElement.type.toUpperCase()}{' '}
                  {selectedElement.fieldKey ? `(${selectedElement.fieldKey})` : ''}
                </Badge>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={bringToFront}
                    className="p-1 text-gray-500 hover:text-gray-800 rounded border border-gray-200"
                    title="Bring to Front"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={sendToBack}
                    className="p-1 text-gray-500 hover:text-gray-800 rounded border border-gray-200"
                    title="Send to Back"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Crystal Reports Group & Lock Controls for Single Element */}
              <div className="flex items-center justify-between gap-1.5 p-1.5 rounded border border-gray-200 bg-gray-50/80">
                {selectedElement.groupId ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                      <Group className="w-3 h-3 text-indigo-600" /> Grouped
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={ungroupSelectedElements}
                      className="h-6 text-[10px] text-gray-600 hover:text-red-600 px-1"
                    >
                      Ungroup
                    </Button>
                  </div>
                ) : (
                  <span className="text-[10px] text-gray-500 italic">Not grouped</span>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleLockSelectedElements}
                  className={`h-6 px-2 text-[10px] gap-1 ${
                    selectedElement.locked
                      ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                      : 'text-gray-600 bg-white'
                  }`}
                  title="Lock / Unlock Position (Ctrl+L)"
                >
                  {selectedElement.locked ? (
                    <Lock className="w-2.5 h-2.5" />
                  ) : (
                    <Unlock className="w-2.5 h-2.5" />
                  )}
                  <span>{selectedElement.locked ? 'Locked' : 'Lock'}</span>
                </Button>
              </div>

              {/* Crystal Section Band Selector */}
              <div className="flex flex-col gap-1">
                <Label className="text-[11px] text-gray-500 font-semibold flex items-center gap-1">
                  <Layers className="w-3 h-3 text-indigo-600" />
                  Report Section Band
                </Label>
                <Select
                  value={selectedElement.section || 'details'}
                  onValueChange={(val: any) => updateSelectedElement({ section: val })}
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reportHeader">Report Header (RH • Logo, Title)</SelectItem>
                    <SelectItem value="pageHeader">Page Header (PH • Columns, Ref)</SelectItem>
                    <SelectItem value="details">Details (Main Dynamic Body)</SelectItem>
                    <SelectItem value="reportFooter">Report Footer (RF • Totals, Summary)</SelectItem>
                    <SelectItem value="pageFooter">Page Footer (PF • Stamp, Signatures)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Text / Letter Paragraph Editor with Variable Chips */}
              {selectedElement.type !== 'field' && selectedElement.type !== 'line' && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] text-gray-700 font-semibold">Letter / Text Content</Label>
                    <span className="text-[10px] text-primary font-medium">Supports {'{{variables}}'}</span>
                  </div>

                  <textarea
                    ref={textAreaRef}
                    rows={5}
                    value={selectedElement.staticText || ''}
                    onChange={(e) => updateSelectedElement({ staticText: e.target.value })}
                    className="w-full rounded border border-gray-300 p-2 text-xs font-sans focus:outline-hidden focus:ring-1 focus:ring-primary leading-relaxed"
                    placeholder="Type or paste your letter text here. Click the tags below to insert changeable variables..."
                  />

                  {/* Quick-Insert Variable Tag Chips */}
                  <div className="flex flex-col gap-1 pt-1">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase">
                      Insert Changeable Part:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: 'Full Name', key: 'fullName' },
                        { label: 'Staff ID', key: 'employeeCode' },
                        { label: 'Job Title', key: 'jobTitle' },
                        { label: 'Department', key: 'department' },
                        { label: 'Salary', key: 'salary' },
                        { label: 'Effective Date', key: 'effectiveDate' },
                        { label: 'Date', key: 'date' },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => insertPlaceholderIntoText(item.key)}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          <BadgePlus className="w-2.5 h-2.5" />
                          <span>{`{{${item.key}}}`}</span>
                        </button>
                      ))}
                    </div>

                    {/* Any Entity Field Selector */}
                    <div className="flex items-center gap-1.5 mt-1">
                      <Select onValueChange={(val) => insertPlaceholderIntoText(val)}>
                        <SelectTrigger className="h-7 text-[11px] font-mono">
                          <SelectValue placeholder="Insert Any Database Field..." />
                        </SelectTrigger>
                        <SelectContent>
                          {fields.map((f) => (
                            <SelectItem key={f.name} value={f.name}>
                              {f.name} ({f.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Field Key Binding */}
              {selectedElement.type === 'field' && (
                <div className="flex flex-col gap-1.5">
                  <Label className="text-[11px] text-gray-500 font-semibold">Database Field Binding</Label>
                  <Select
                    value={selectedElement.fieldKey || ''}
                    onValueChange={(val) => updateSelectedElement({ fieldKey: val })}
                  >
                    <SelectTrigger className="h-8 text-xs font-mono">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {fields.map((f) => (
                        <SelectItem key={f.name} value={f.name}>
                          {f.name} ({f.type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <div>
                      <Label className="text-[10px] text-gray-400">Prefix Text</Label>
                      <Input
                        value={selectedElement.prefixText || ''}
                        onChange={(e) => updateSelectedElement({ prefixText: e.target.value })}
                        placeholder="e.g. Salary: "
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px] text-gray-400">Suffix Text</Label>
                      <Input
                        value={selectedElement.suffixText || ''}
                        onChange={(e) => updateSelectedElement({ suffixText: e.target.value })}
                        placeholder="e.g. /Month"
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Coordinates & Dimensions */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] text-gray-500 font-semibold">Position & Size</Label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={centerHorizontally}
                      className="text-[10px] text-blue-600 hover:underline"
                    >
                      Center
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={makeFullWidth}
                      className="text-[10px] text-blue-600 hover:underline"
                    >
                      Full Width
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">X (px)</Label>
                    <Input
                      type="number"
                      value={selectedElement.x}
                      onChange={(e) => updateSelectedElement({ x: Number(e.target.value) })}
                      className="h-7 text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Y (px)</Label>
                    <Input
                      type="number"
                      value={selectedElement.y}
                      onChange={(e) => updateSelectedElement({ y: Number(e.target.value) })}
                      className="h-7 text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Width (px)</Label>
                    <Input
                      type="number"
                      value={selectedElement.width}
                      onChange={(e) => updateSelectedElement({ width: Number(e.target.value) })}
                      className="h-7 text-xs font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Height (px)</Label>
                    <Input
                      type="number"
                      value={selectedElement.height}
                      onChange={(e) => updateSelectedElement({ height: Number(e.target.value) })}
                      className="h-7 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Typography & Fonts */}
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                <Label className="text-[11px] text-gray-500 font-semibold">Typography & Style</Label>

                <div className="flex flex-col gap-1">
                  <Label className="text-[10px] text-gray-400">Font Family</Label>
                  <Select
                    value={selectedElement.fontFamily}
                    onValueChange={(val) => updateSelectedElement({ fontFamily: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONT_FAMILIES.map((f) => (
                        <SelectItem key={f.value} value={f.value}>
                          {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Font Size (px)</Label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ fontSize: Math.max(8, selectedElement.fontSize - 1) })}
                        className="w-6 h-7 rounded border border-gray-200 text-xs font-bold hover:bg-gray-100"
                      >
                        -
                      </button>
                      <Input
                        type="number"
                        value={selectedElement.fontSize}
                        onChange={(e) => updateSelectedElement({ fontSize: Number(e.target.value) })}
                        className="h-7 text-xs font-mono text-center px-1"
                      />
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ fontSize: selectedElement.fontSize + 1 })}
                        className="w-6 h-7 rounded border border-gray-200 text-xs font-bold hover:bg-gray-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Text Color</Label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={selectedElement.color}
                        onChange={(e) => updateSelectedElement({ color: e.target.value })}
                        className="w-7 h-7 rounded border border-gray-300 cursor-pointer p-0"
                      />
                      <span className="font-mono text-[10px] text-gray-600">{selectedElement.color}</span>
                    </div>
                  </div>
                </div>

                {/* Font decoration buttons */}
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedElement({
                        fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                      })
                    }
                    className={`p-1.5 rounded border text-xs ${selectedElement.fontWeight === 'bold' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Bold"
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedElement({
                        fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                      })
                    }
                    className={`p-1.5 rounded border text-xs ${selectedElement.fontStyle === 'italic' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Italic"
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedElement({
                        textDecoration: selectedElement.textDecoration === 'underline' ? 'none' : 'underline',
                      })
                    }
                    className={`p-1.5 rounded border text-xs ${selectedElement.textDecoration === 'underline' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Underline"
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>

                  <span className="text-gray-300 mx-1">|</span>

                  <button
                    type="button"
                    onClick={() => updateSelectedElement({ textAlign: 'left' })}
                    className={`p-1.5 rounded border text-xs ${selectedElement.textAlign === 'left' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Align Left"
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedElement({ textAlign: 'center' })}
                    className={`p-1.5 rounded border text-xs ${selectedElement.textAlign === 'center' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Align Center"
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedElement({ textAlign: 'right' })}
                    className={`p-1.5 rounded border text-xs ${selectedElement.textAlign === 'right' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Align Right"
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedElement({ textAlign: 'justify' })}
                    className={`p-1.5 rounded border text-xs ${selectedElement.textAlign === 'justify' ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200'
                      }`}
                    title="Align Justify"
                  >
                    <AlignJustify className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Box Decoration & Border */}
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                <Label className="text-[11px] text-gray-500 font-semibold">Box Decoration & Borders</Label>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Background</Label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={selectedElement.backgroundColor === 'transparent' ? '#ffffff' : selectedElement.backgroundColor || '#ffffff'}
                        onChange={(e) => updateSelectedElement({ backgroundColor: e.target.value })}
                        className="w-7 h-7 rounded border border-gray-300 cursor-pointer p-0"
                      />
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ backgroundColor: 'transparent' })}
                        className="text-[10px] text-gray-500 hover:text-red-600 underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label className="text-[10px] text-gray-400">Border Width</Label>
                    <Select
                      value={String(selectedElement.borderWidth || 0)}
                      onValueChange={(val) => updateSelectedElement({ borderWidth: Number(val) })}
                    >
                      <SelectTrigger className="h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">None (0px)</SelectItem>
                        <SelectItem value="1">Thin (1px)</SelectItem>
                        <SelectItem value="2">Medium (2px)</SelectItem>
                        <SelectItem value="3">Thick (3px)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {Boolean(selectedElement.borderWidth) && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <Label className="text-[10px] text-gray-400">Border Color</Label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={selectedElement.borderColor || '#000000'}
                          onChange={(e) => updateSelectedElement({ borderColor: e.target.value })}
                          className="w-6 h-6 rounded border border-gray-300 cursor-pointer p-0"
                        />
                        <span className="font-mono text-[10px] text-gray-600">{selectedElement.borderColor || '#000'}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label className="text-[10px] text-gray-400">Corner Radius</Label>
                      <Input
                        type="number"
                        value={selectedElement.borderRadius || 0}
                        onChange={(e) => updateSelectedElement({ borderRadius: Number(e.target.value) })}
                        className="h-7 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Data Formatting */}
              {selectedElement.type === 'field' && (
                <div className="flex flex-col gap-1.5 pt-2 border-t border-gray-100">
                  <Label className="text-[11px] text-gray-500 font-semibold">Value Formatter</Label>
                  <Select
                    value={selectedElement.format || 'text'}
                    onValueChange={(val: any) => updateSelectedElement({ format: val })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Plain Text</SelectItem>
                      <SelectItem value="currency">ETB Currency (ETB 1,200.00)</SelectItem>
                      <SelectItem value="date">Gregorian Date (YYYY-MM-DD)</SelectItem>
                      <SelectItem value="dateEth">Ethiopian Date (EC)</SelectItem>
                      <SelectItem value="number">Formatted Number</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400 text-xs flex flex-col items-center">
              <Type className="w-8 h-8 text-gray-300 mb-2" />
              <p className="font-medium text-gray-600 mb-1">No Element Selected</p>
              <p className="max-w-[200px] text-gray-400 text-[11px]">
                Click or drag any element onto the canvas to edit coordinates, typography, and database fields.
              </p>
            </div>
          )}

          {/* Page Setup Settings */}
          <div className="mt-auto pt-3 border-t border-gray-100 flex flex-col gap-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Document Setup
            </span>
            <div className="flex flex-col gap-1">
              <Label className="text-[10px] text-gray-400">Paper Standard</Label>
              <Select value={pageSizeKey} onValueChange={setPageSizeKey}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PAGE_SIZES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custom dimensions if CUSTOM paper size selected */}
            {pageSizeKey === 'CUSTOM' && (
              <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2 rounded border border-gray-200">
                <div className="flex flex-col gap-1">
                  <Label className="text-[10px] text-gray-500">Custom Width (px)</Label>
                  <Input
                    type="number"
                    value={customWidth}
                    onChange={(e) => setCustomWidth(Math.max(100, Number(e.target.value)))}
                    className="h-7 text-xs font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-[10px] text-gray-500">Custom Height (px)</Label>
                  <Input
                    type="number"
                    value={customHeight}
                    onChange={(e) => setCustomHeight(Math.max(100, Number(e.target.value)))}
                    className="h-7 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {backgroundImage && (
              <div className="flex flex-col gap-2 pt-2 border-t border-gray-100 bg-gray-50/60 p-2 rounded border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-700 uppercase">Backdrop Image/PDF</span>
                  <Badge variant="outline" className="text-[9px] font-mono px-1">
                    {currentPage.width} x {currentPage.height}px
                  </Badge>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] text-gray-500">Backdrop Opacity</Label>
                    <span className="font-mono text-[10px] font-semibold">{bgOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={bgOpacity}
                    onChange={(e) => setBgOpacity(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label className="text-[10px] text-gray-500">Fit Mode</Label>
                  <Select value={bgFit} onValueChange={(val: any) => setBgFit(val)}>
                    <SelectTrigger className="h-6 text-[10px] w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contain">Contain</SelectItem>
                      <SelectItem value="cover">Cover</SelectItem>
                      <SelectItem value="fill">Stretch</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="print-bg-inspector"
                    checked={printBackground}
                    onCheckedChange={(c) => setPrintBackground(Boolean(c))}
                  />
                  <Label htmlFor="print-bg-inspector" className="text-[11px] cursor-pointer">
                    Print with document
                  </Label>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setBackgroundImage(null);
                    setImportedFileName(null);
                    toast.info('Template background removed');
                  }}
                  className="h-6 text-[10px] text-red-600 hover:text-red-700 hover:bg-red-50 justify-start px-0 mt-0.5"
                >
                  <Trash2 className="w-3 h-3 mr-1" />
                  Remove Backdrop Template
                </Button>
              </div>
            )}
          </div>
        </div>
        )}
      </div>

      {/* 3. Save Template Dialog */}
      <Dialog open={saveModalOpen} onOpenChange={setSaveModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Save Document Template</DialogTitle>
            <DialogDescription>
              Save this layout as an official printable document or letterhead template.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tpl-title" className="text-xs font-semibold">Template Title *</Label>
              <Input
                id="tpl-title"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g. Official Employment Confirmation Letter"
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tpl-code" className="text-xs font-semibold">Template Code</Label>
                <Input
                  id="tpl-code"
                  value={reportCode}
                  onChange={(e) => setReportCode(e.target.value)}
                  placeholder="e.g. DOC-HR-SALARY-01"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Module</Label>
                <Select value={targetModule} onValueChange={setTargetModule}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hr">HR</SelectItem>
                    <SelectItem value="payroll">Payroll</SelectItem>
                    <SelectItem value="system-admin">System Admin</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tpl-desc" className="text-xs font-semibold">Description</Label>
              <Input
                id="tpl-desc"
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Brief summary of document purpose..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="tpl-public"
                checked={isPublic}
                onCheckedChange={(checked) => setIsPublic(Boolean(checked))}
              />
              <Label htmlFor="tpl-public" className="text-xs font-medium cursor-pointer">
                Public Template (Visible to all authorized ERP operators)
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSaveModalOpen(false)}
              className="text-xs h-8"
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSaveTemplate}
              disabled={saving}
              className="text-xs h-8 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {saving ? 'Saving Template...' : 'Save Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. PDF Page Selector Dialog */}
      <Dialog open={pdfModalOpen} onOpenChange={setPdfModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <FileDown className="w-4 h-4 text-primary" />
              Import Template from PDF Document
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select which page from <span className="font-semibold text-gray-800">{pdfFile?.name}</span> to convert and load as your template base.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            {/* Page Navigator if multi-page */}
            {pdfTotalPages > 1 ? (
              <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg p-2.5">
                <span className="text-xs font-medium text-gray-700">Choose Page to Import:</span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePdfPageChange(pdfSelectedPage - 1)}
                    disabled={pdfSelectedPage <= 1 || pdfLoading}
                    className="h-7 w-7 p-0"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Button>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 bg-white border rounded">
                    Page {pdfSelectedPage} of {pdfTotalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handlePdfPageChange(pdfSelectedPage + 1)}
                    disabled={pdfSelectedPage >= pdfTotalPages || pdfLoading}
                    className="h-7 w-7 p-0"
                    title="Next Page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded border">
                Document contains 1 page.
              </div>
            )}

            {/* High-res page preview */}
            <div className="border border-gray-200 rounded-lg bg-gray-100/70 p-3 flex flex-col items-center justify-center min-h-[260px] max-h-[380px] overflow-auto">
              {pdfLoading ? (
                <div className="flex flex-col items-center gap-2 py-12 text-xs text-gray-500">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span>Converting PDF vector page to high-res canvas...</span>
                </div>
              ) : pdfPreviewUrl ? (
                <img
                  src={pdfPreviewUrl}
                  alt={`PDF Page ${pdfSelectedPage}`}
                  className="max-h-[320px] w-auto shadow-md border border-gray-300 bg-white object-contain rounded"
                />
              ) : (
                <span className="text-xs text-gray-400">No preview available</span>
              )}
            </div>

            {/* Option: Auto-match aspect ratio */}
            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="auto-resize-pdf-check"
                checked={autoResizeCanvas}
                onCheckedChange={(c) => setAutoResizeCanvas(Boolean(c))}
              />
              <Label htmlFor="auto-resize-pdf-check" className="text-xs cursor-pointer text-gray-700">
                Automatically match canvas dimensions to this document's aspect ratio
              </Label>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPdfModalOpen(false)}
              className="text-xs h-8 cursor-pointer"
            >
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => confirmPdfPageSelection(false)}
                disabled={pdfLoading || !pdfPreviewUrl}
                className="text-xs h-8 cursor-pointer"
                title="Only set page as background image without extracting text blocks"
              >
                Set Backdrop Only
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => confirmPdfPageSelection(true)}
                disabled={pdfLoading || !pdfPreviewUrl}
                className="text-xs h-8 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold gap-1.5 cursor-pointer shadow-xs"
                title="Extract all text, coordinates, and layout into editable canvas elements"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Extract & Edit Page Content
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Modify Image & Build Template Converter Dialog */}
      <Dialog open={ocrModalOpen} onOpenChange={setOcrModalOpen}>
        <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg text-emerald-800">
              <Wand2 className="w-5 h-5 text-emerald-600" />
              Modify Document Content & Build Template
            </DialogTitle>
            <DialogDescription className="text-xs">
              Upload any letter or slip image (PNG, JPG) or PDF document. The system will extract the content, let you modify any text directly, select changeable parts (name, position, salary, date), and generate 100% editable canvas elements without locking them into a background picture.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-between border-b pb-2 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <input
                type="file"
                ref={ocrFileInputRef}
                onChange={handleOcrFileUpload}
                accept="image/*,.pdf"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => ocrFileInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 text-white hover:bg-emerald-800 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Image / PDF</span>
              </button>
              {ocrPreviewImage && !ocrLoading && (
                <span className="text-[11px] text-emerald-800 font-medium flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Document Loaded
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-gray-500 font-medium">Quick Enterprise Samples:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={loadInsuranceCertificateSampleIntoOcr}
                className="h-7 text-[11px] gap-1 text-blue-700 hover:bg-blue-50 border-blue-300 cursor-pointer font-medium"
                title="Load Insurance Certificate with Blue Banners, Table & Emergency Card (Nyala style)"
              >
                <Sparkles className="w-3 h-3 text-blue-600" />
                <span>Insurance Cert</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={loadAppointmentLetterSampleIntoOcr}
                className="h-7 text-[11px] gap-1 text-emerald-700 hover:bg-emerald-50 border-emerald-300 cursor-pointer font-medium"
                title="Load Corporate Appointment Confirmation Letter"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>Appointment Letter</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={loadPaymentVoucherSampleIntoOcr}
                className="h-7 text-[11px] gap-1 text-amber-700 hover:bg-amber-50 border-amber-300 cursor-pointer font-medium"
                title="Load Financial Payment Voucher"
              >
                <Sparkles className="w-3 h-3 text-amber-600" />
                <span>Payment Voucher</span>
              </Button>
            </div>
          </div>

          {ocrLoading && (
            <div className="flex flex-col gap-1.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs my-2">
              <div className="flex items-center justify-between font-medium text-emerald-900">
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  {ocrStatus || 'Analyzing document layout, CSS colors & typography...'}
                </span>
                <span className="font-mono font-bold">{ocrProgress}%</span>
              </div>
              <div className="w-full bg-emerald-200/60 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-600 h-full transition-all duration-300"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Mode Switcher & Changeable Variables */}
          <div className="flex items-center justify-between py-1.5 border-b bg-gray-50/80 px-2 rounded-md my-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOcrViewMode('blocks')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                  ocrViewMode === 'blocks'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Detected Styled Parts ({extractedElements.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setOcrViewMode('text')}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                  ocrViewMode === 'text'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>Raw Document Text</span>
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleAutoCleanAndFormat}
                className="h-6 text-[10px] gap-1 text-emerald-700 hover:bg-emerald-50 border-emerald-300 font-semibold cursor-pointer ml-1 px-2"
                title="Automatically normalize OCR scanning artifacts, align colons, and format tables"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>Auto-Clean & Align</span>
              </Button>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[11px] text-gray-500 font-medium">Quick Tag:</span>
              {[
                { label: 'Name', key: 'fullName' },
                { label: 'Policy No', key: 'policyNo' },
                { label: 'Cert No', key: 'memberCertificateNo' },
                { label: 'Date', key: 'date' },
                { label: 'Salary', key: 'salary' },
              ].map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => insertTagIntoOcrText(v.key)}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white border border-gray-300 hover:border-emerald-500 text-gray-700 hover:text-emerald-700 transition-colors cursor-pointer"
                  title={`Insert {{${v.key}}}`}
                >
                  +{`{{${v.key}}}`}
                </button>
              ))}
            </div>
          </div>

          {/* Detected Changeable Fields Banner */}
          {detectedFields.length > 0 && (
            <div className="p-2.5 rounded-lg bg-blue-50/80 border border-blue-200 flex flex-col gap-1.5 my-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1">
                  <CheckCheck className="w-3.5 h-3.5 text-blue-600" />
                  Detected Changeable Fields ({detectedFields.length}):
                </span>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={applyAllFieldReplacements}
                  className="h-6 text-[10px] px-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  Apply All ({detectedFields.length})
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                {detectedFields.map((df, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applySingleFieldReplacement(df.original, df.tag)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                    title={`Replace "${df.original}" with ${df.tag}`}
                  >
                    <span className="text-gray-500 truncate max-w-[130px]">"{df.original}"</span>
                    <span className="text-blue-500">→</span>
                    <span className="font-mono font-bold text-blue-700">{df.tag}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Content Area */}
          <div className="flex-1 overflow-hidden min-h-[300px] flex flex-col pt-1">
            {ocrViewMode === 'blocks' ? (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[460px]">
                {extractedElements.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 text-xs border border-dashed rounded-lg bg-gray-50/50 flex flex-col items-center justify-center gap-2">
                    <ScanText className="w-8 h-8 text-gray-400" />
                    <p className="font-semibold text-gray-700">No document parts extracted yet</p>
                    <p className="text-[11px] text-gray-500 max-w-md">
                      Click <b>Import Image / PDF</b> above to extract the exact text, typography, and layout from your uploaded document into editable canvas parts.
                    </p>
                  </div>
                ) : (
                  extractedElements.map((el, idx) => {
                    const isColored = el.backgroundColor && el.backgroundColor !== 'transparent';
                    const isLine = el.type === 'line';
                    return (
                      <div
                        key={el.id}
                        className="p-2.5 rounded-lg border border-gray-200 bg-white hover:border-emerald-300 transition-all flex flex-col gap-2 shadow-2xs"
                      >
                        {/* Top bar: Part number, type, CSS style color swatches */}
                        <div className="flex items-center justify-between flex-wrap gap-1 text-[11px]">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-800">Part #{idx + 1}</span>
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-gray-100 text-gray-600 uppercase tracking-wide">
                              {isLine ? 'Accent Line' : isColored ? 'Banner / Card' : el.borderWidth ? 'Table / Box' : 'Text'}
                            </span>
                          </div>

                          {/* CSS Style pills with interactive color pickers */}
                          <div className="flex items-center gap-2">
                            {/* Background CSS Color */}
                            <label
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-gray-100 border border-gray-200 cursor-pointer hover:bg-gray-200"
                              title="Detected CSS Background Color (Click to change)"
                            >
                              <Palette className="w-3 h-3 text-gray-500" />
                              <span className="text-gray-500">Bg:</span>
                              <span
                                className="w-3 h-3 rounded-full border border-gray-400"
                                style={{ backgroundColor: isColored ? el.backgroundColor : '#ffffff' }}
                              />
                              <span className="font-mono text-[10px] font-semibold text-gray-800">
                                {isColored ? el.backgroundColor : 'None'}
                              </span>
                              <input
                                type="color"
                                value={isColored ? el.backgroundColor : '#2563eb'}
                                onChange={(e) => updateExtractedElement(el.id, { backgroundColor: e.target.value })}
                                className="sr-only"
                              />
                            </label>

                            {/* Text CSS Color */}
                            {!isLine && (
                              <label
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-gray-100 border border-gray-200 cursor-pointer hover:bg-gray-200"
                                title="Detected Text Color (Click to change)"
                              >
                                <span className="text-gray-500">Text:</span>
                                <span
                                  className="w-3 h-3 rounded-full border border-gray-400"
                                  style={{ backgroundColor: el.color || '#111827' }}
                                />
                                <span className="font-mono text-[10px] font-semibold text-gray-800">
                                  {el.color || '#111827'}
                                </span>
                                <input
                                  type="color"
                                  value={el.color || '#ffffff'}
                                  onChange={(e) => updateExtractedElement(el.id, { color: e.target.value })}
                                  className="sr-only"
                                />
                              </label>
                            )}

                            {/* Border Radius Pill */}
                            {(el.borderRadius ?? 0) > 0 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-600 font-mono">
                                Radius: {el.borderRadius}px
                              </span>
                            )}

                            {/* Alignment Pill */}
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 text-gray-600 capitalize">
                              {el.textAlign || 'left'}
                            </span>

                            <button
                              type="button"
                              onClick={() => deleteExtractedElement(el.id)}
                              className="p-1 text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                              title="Delete this detected part"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Part text editor */}
                        {!isLine && (
                          <textarea
                            value={el.staticText || ''}
                            onChange={(e) => updateExtractedElement(el.id, { staticText: e.target.value })}
                            rows={Math.min(4, Math.max(1, (el.staticText || '').split('\n').length))}
                            className="w-full rounded border border-gray-200 p-2 text-xs font-sans focus:outline-hidden focus:ring-1 focus:ring-emerald-500 resize-y"
                            style={{
                              backgroundColor: isColored ? (el.backgroundColor === '#ffffff' ? '#f8fafc' : `${el.backgroundColor}15`) : '#ffffff',
                            }}
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-2 min-h-[300px]">
                <textarea
                  ref={ocrTextAreaRef}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  placeholder="Document text will appear here. You can modify any words or paragraphs, fix typos, and select changeable parts using the buttons above..."
                  className="flex-1 w-full rounded-lg border border-gray-300 p-3 text-xs font-sans leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-emerald-500 resize-none font-normal"
                />
              </div>
            )}
          </div>

          <DialogFooter className="pt-3 border-t flex items-center justify-between sm:justify-between">
            <div className="text-[11px] text-gray-500">
              Generates individual editable elements on canvas with detected CSS styles.
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOcrModalOpen(false)}
                className="text-xs h-8 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={buildTemplateFromOcrText}
                disabled={(!extractedText.trim() && extractedElements.length === 0) || ocrLoading}
                className="text-xs h-8 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                Build Template on Canvas
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Preconfigured ERP Templates Library Modal */}
      <Dialog open={templatesModalOpen} onOpenChange={setTemplatesModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-6">
          <DialogHeader className="pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900">
                  Standard ERP Preconfigured Templates Catalog
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Select and load any official ERP template directly into your studio canvas
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Search & Module Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search templates by title or tags..."
                value={templateSearchQuery}
                onChange={(e) => setTemplateSearchQuery(e.target.value)}
                className="pl-9 h-8 text-xs bg-slate-50/50"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {[
                { key: 'all', label: 'All Modules' },
                { key: 'hr', label: 'HR' },
                { key: 'finance', label: 'Finance' },
                { key: 'payroll', label: 'Payroll' },
                { key: 'insurance', label: 'Insurance' },
                { key: 'procurement', label: 'Procurement' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSelectedTemplateModuleFilter(m.key)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    selectedTemplateModuleFilter === m.key
                      ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Templates Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto max-h-[460px] p-1">
            {PRECONFIGURED_TEMPLATES.filter((tpl) => {
              const matchesMod =
                selectedTemplateModuleFilter === 'all' ||
                tpl.module.toLowerCase() === selectedTemplateModuleFilter.toLowerCase();
              const matchesSearch =
                !templateSearchQuery.trim() ||
                tpl.title.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
                tpl.code.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
                tpl.description.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
                tpl.tags.some((tg) => tg.toLowerCase().includes(templateSearchQuery.toLowerCase()));
              return matchesMod && matchesSearch;
            }).map((tpl) => (
              <div
                key={tpl.id}
                className="p-3.5 rounded-lg border border-slate-200 hover:border-primary/50 bg-white hover:bg-slate-50/50 transition-all flex flex-col justify-between gap-2 shadow-2xs group"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-[10px] font-semibold">
                      {tpl.moduleName}
                    </Badge>
                    <span className="font-mono text-[10px] text-slate-400 bg-slate-50 px-1 rounded border border-slate-100">
                      {tpl.code}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-primary transition-colors">
                    {tpl.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400 font-mono">
                    {tpl.elements.length} elements
                  </span>
                  <Button
                    size="sm"
                    onClick={() => handleLoadPreconfiguredTemplate(tpl)}
                    className="h-7 text-xs px-2.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
                  >
                    Load Template
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
