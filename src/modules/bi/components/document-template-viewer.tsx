/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Document Template Viewer & Bulk Print Runner
 * Crystal Reports style Group Tree record picker, pixel-perfect document rendering, and bulk printing
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Printer,
  ChevronLeft,
  Search,
  Users,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { biService, type BiReport } from '../services/bi-service';
import type { BoundingBoxElement } from './document-template-designer';

interface DocumentTemplateViewerProps {
  report: BiReport;
  onClose?: () => void;
}

export function DocumentTemplateViewer({ report, onClose }: DocumentTemplateViewerProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [zoom, setZoom] = useState<number>(100);
  const [bulkMode, setBulkMode] = useState<boolean>(false);

  const layout = report.layoutConfig || {};
  const width = layout.width || 794;
  const height = layout.height || 1123;
  const elements: BoundingBoxElement[] = layout.elements || [];
  const backgroundImage: string | null = layout.backgroundImage || null;
  const bgOpacity: number = layout.bgOpacity ?? 100;
  const bgFit: 'contain' | 'cover' | 'fill' = (layout.bgFit as any) || 'contain';
  const printBackground: boolean = layout.printBackground ?? true;

  // Fetch real dataset records for the primary entity
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const result = await biService.executeLiveQuery({
          entity: report.primaryEntity || 'Employee',
          select: report.selectedFields || [],
          pageSize: 250,
        });
        const fetched = result.records || [];
        setRecords(fetched);
        if (fetched.length > 0) {
          setSelectedRecordId(fetched[0].id || '0');
        }
      } catch (err: any) {
        toast.error(err?.message || 'Failed to load report dataset');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [report]);

  // Filtered records for tree
  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return records;
    const term = searchTerm.toLowerCase();
    return records.filter((r) => {
      const name = (r.fullName || r.fullNameAm || r.name || r.title || r.code || '').toLowerCase();
      const dept = (r.departmentId || r.department?.name || '').toLowerCase();
      return name.includes(term) || dept.includes(term);
    });
  }, [records, searchTerm]);

  const selectedRecord = useMemo(() => {
    return records.find((r) => (r.id || '0') === selectedRecordId) || records[0] || {};
  }, [records, selectedRecordId]);

  // Helper to resolve field value with support for {{variable}} merge fields
  const resolveValue = (el: BoundingBoxElement, record: any): string => {
    if (!record) return el.staticText || '';

    // 1. Single Field Element
    if (el.type === 'field' && el.fieldKey) {
      const val = record[el.fieldKey];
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
        let val = record[key];

        // Intelligent key fallbacks
        if (val === undefined || val === null) {
          if (key === 'fullName' || key === 'name') {
            val = record.fullName || record.fullNameAm || record.name;
          } else if (key === 'jobTitle' || key === 'position') {
            val = record.jobTitle || record.position?.title || record.title || 'Specialist Operations';
          } else if (key === 'department') {
            val = record.department?.name || record.departmentName || record.departmentId || 'Operations';
          } else if (key === 'staffId' || key === 'employeeCode') {
            val = record.employeeCode || record.code || record.id || 'EE1238';
          } else if (key === 'effectiveDate' || key === 'hireDate') {
            val = record.hireDate || record.startDate || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
          } else if (key === 'date' || key === 'currentDate') {
            val = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
          } else if (key === 'salary') {
            val = record.basicSalary || record.salary || 35000;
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

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col w-full h-[calc(100vh-140px)] bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
      {/* 1. Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-200 text-xs shadow-xs print:hidden">
        <div className="flex items-center gap-3">
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 px-2 text-xs text-gray-600 hover:text-gray-900"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}

          <span className="font-semibold text-gray-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-blue-600" />
            {report.title}
          </span>

          <Badge variant="outline" className="text-[10px] text-blue-700 bg-blue-50 border-blue-200 uppercase">
            {report.module}
          </Badge>
          <span className="text-gray-400 font-mono text-[11px]">{report.code}</span>
        </div>

        {/* Toolbar actions */}
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(50, z - 10))}
              className="text-gray-500 hover:text-gray-900 p-1"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono text-gray-700 w-9 text-center">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(150, z + 10))}
              className="text-gray-500 hover:text-gray-900 p-1"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bulk Print Mode Toggle */}
          <Button
            variant={bulkMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setBulkMode(!bulkMode)}
            className={`h-8 px-2.5 text-xs gap-1.5 ${
              bulkMode ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : ''
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {bulkMode ? 'Bulk Mode Active (All)' : 'Print All Records'}
          </Button>

          {/* Print Button */}
          <Button
            variant="default"
            size="sm"
            onClick={handlePrint}
            className="h-8 px-3 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Printer className="w-3.5 h-3.5" />
            {bulkMode ? `Print All (${records.length})` : 'Print Document'}
          </Button>
        </div>
      </div>

      {/* 2. Main Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel: Record Selector Tree */}
        <div className="w-72 bg-white border-r border-gray-200 flex flex-col p-3 gap-3 overflow-hidden print:hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Records ({filteredRecords.length})
            </span>
            <span className="text-[10px] text-gray-400 font-mono">{report.primaryEntity}</span>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <Input
              placeholder="Search records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-8 text-xs bg-gray-50/70"
            />
          </div>

          {/* Record List */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1">
            {loading ? (
              <div className="text-center py-8 text-gray-400 text-xs">
                <RefreshCw className="w-4 h-4 animate-spin mx-auto text-blue-600 mb-1" />
                Loading records...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">No records match search</div>
            ) : (
              filteredRecords.map((r, idx) => {
                const recId = r.id || String(idx);
                const isSelected = recId === selectedRecordId;
                const displayName = r.fullName || r.fullNameAm || r.name || r.title || `Record #${idx + 1}`;
                const subText = r.jobTitle || r.position?.title || r.employeeId || r.code || '';

                return (
                  <button
                    key={recId}
                    type="button"
                    onClick={() => setSelectedRecordId(recId)}
                    className={`flex flex-col text-left px-2.5 py-2 rounded text-xs transition-colors border ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-300 text-blue-900 font-medium'
                        : 'bg-white border-gray-100 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <span className="truncate">{displayName}</span>
                    {subText && <span className="text-[10px] text-gray-400 truncate">{subText}</span>}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Canvas: Rendered Document */}
        <div className="flex-1 bg-gray-200/90 overflow-auto p-8 flex flex-col items-center gap-8">
          {bulkMode ? (
            records.map((rec, recIdx) => (
              <div
                key={rec.id || recIdx}
                style={{
                  width: `${width * (zoom / 100)}px`,
                  height: `${height * (zoom / 100)}px`,
                  pageBreakAfter: 'always',
                }}
                className="bg-white shadow-xl relative border border-gray-300 print:shadow-none print:border-none print:m-0"
              >
                {backgroundImage && (
                  <img
                    src={backgroundImage}
                    alt="Background"
                    style={{
                      opacity: bgOpacity / 100,
                      objectFit: bgFit,
                    }}
                    className={`absolute inset-0 w-full h-full pointer-events-none select-none ${
                      printBackground ? '' : 'print:hidden'
                    }`}
                  />
                )}
                {elements.map((el) => {
                  const scale = zoom / 100;
                  return (
                    <div
                      key={el.id}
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
                        border: el.borderWidth
                          ? `${el.borderWidth * scale}px ${el.borderStyle || 'solid'} ${el.borderColor || '#000'}`
                          : 'none',
                        borderRadius: el.borderRadius ? `${el.borderRadius * scale}px` : undefined,
                        padding: el.padding ? `${el.padding * scale}px` : '2px 4px',
                        zIndex: el.zIndex || 10,
                      }}
                      className="flex items-start"
                    >
                      {el.type === 'image' && el.staticText ? (
                        <img src={el.staticText} alt="img" className="w-full h-full object-contain" />
                      ) : el.type === 'line' ? (
                        <div className="w-full h-full bg-current" />
                      ) : (
                        <div className="w-full h-full leading-relaxed whitespace-pre-wrap overflow-hidden">
                          {resolveValue(el, rec)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            <div
              style={{
                width: `${width * (zoom / 100)}px`,
                height: `${height * (zoom / 100)}px`,
              }}
              className="bg-white shadow-2xl relative border border-gray-300 print:shadow-none print:border-none print:m-0"
            >
              {backgroundImage && (
                <img
                  src={backgroundImage}
                  alt="Background"
                  style={{
                    opacity: bgOpacity / 100,
                    objectFit: bgFit,
                  }}
                  className={`absolute inset-0 w-full h-full pointer-events-none select-none ${
                    printBackground ? '' : 'print:hidden'
                  }`}
                />
              )}
              {elements.map((el) => {
                const scale = zoom / 100;
                return (
                  <div
                    key={el.id}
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
                      border: el.borderWidth
                        ? `${el.borderWidth * scale}px ${el.borderStyle || 'solid'} ${el.borderColor || '#000'}`
                        : 'none',
                      borderRadius: el.borderRadius ? `${el.borderRadius * scale}px` : undefined,
                      padding: el.padding ? `${el.padding * scale}px` : '2px 4px',
                      zIndex: el.zIndex || 10,
                    }}
                    className="flex items-start"
                  >
                    {el.type === 'image' && el.staticText ? (
                      <img src={el.staticText} alt="img" className="w-full h-full object-contain" />
                    ) : el.type === 'line' ? (
                      <div className="w-full h-full bg-current" />
                    ) : (
                      <div className="w-full h-full leading-relaxed whitespace-pre-wrap overflow-hidden">
                        {resolveValue(el, selectedRecord)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
