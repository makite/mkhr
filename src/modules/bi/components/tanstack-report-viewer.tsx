/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Dynamic TanStack Table v8 Report Viewer
 * Live Entity Explorer, Field Projection, Multi-sort, Grouping, Summary Footers, & Ethiopian Branding
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  flexRender,
  type SortingState,
  type ColumnDef,
  type GroupingState,
  type ExpandedState,
} from '@tanstack/react-table';
import {
  Search,
  Download,
  Printer,
  Save,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  Layers,
  CheckSquare,
  Square,
  Settings2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { useCompanyBranding } from '@/services/company-branding';
import { biService, type LiveModule, type LiveEntity, type LiveField, type BiReport } from '../services/bi-service';

interface TanStackReportViewerProps {
  initialReport?: BiReport | null;
  onSaved?: (report: BiReport) => void;
  onClose?: () => void;
}

export function TanStackReportViewer({
  initialReport,
  onSaved,
  onClose,
}: TanStackReportViewerProps) {
  const branding = useCompanyBranding();

  // Schema state
  const [modules, setModules] = useState<LiveModule[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>(initialReport?.module || 'all');
  const [entities, setEntities] = useState<LiveEntity[]>([]);
  const [selectedEntity, setSelectedEntity] = useState<string>(initialReport?.primaryEntity || '');
  const [fields, setFields] = useState<LiveField[]>([]);
  const [selectedFields, setSelectedFields] = useState<string[]>(initialReport?.selectedFields || []);

  // Table Data & Meta
  const [data, setData] = useState<any[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [aggregations, setAggregations] = useState<Record<string, any>>({});

  // TanStack Table states
  const [sorting, setSorting] = useState<SortingState>(initialReport?.sorting || []);
  const [globalFilter, setGlobalFilter] = useState<string>('');
  const [grouping, setGrouping] = useState<GroupingState>(initialReport?.groupBy || []);
  const [expanded, setExpanded] = useState<ExpandedState>(true);
  const [pageSize, setPageSize] = useState<number>(25);

  // Save Modal state
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState(initialReport?.title || '');
  const [reportCode, setReportCode] = useState(initialReport?.code || '');
  const [reportDescription, setReportDescription] = useState(initialReport?.description || '');
  const [targetModule, setTargetModule] = useState(initialReport?.module || 'hr');
  const [isPublic, setIsPublic] = useState(initialReport?.isPublic ?? true);
  const [saving, setSaving] = useState(false);

  // 1. Initial Load: Modules
  useEffect(() => {
    async function init() {
      try {
        const liveMods = await biService.fetchLiveModules();
        setModules(liveMods);
      } catch (err) {
        console.error('Failed to load live modules', err);
      }
    }
    init();
  }, []);

  // 2. Load Entities when Module changes
  useEffect(() => {
    async function loadEntities() {
      try {
        const liveEntities = await biService.fetchLiveEntities(selectedModule === 'all' ? undefined : selectedModule);
        setEntities(liveEntities);
        if (!selectedEntity && liveEntities.length > 0) {
          const defaultEntity = liveEntities.find((e) => e.key.toLowerCase().includes('employee')) || liveEntities[0];
          setSelectedEntity(defaultEntity.key);
        }
      } catch (err) {
        console.error('Failed to load entities', err);
      }
    }
    loadEntities();
  }, [selectedModule]);

  // 3. Load Fields when Entity changes
  useEffect(() => {
    if (!selectedEntity) return;
    async function loadFields() {
      try {
        const liveFields = await biService.fetchLiveFields(selectedEntity);
        setFields(liveFields);

        if (!initialReport || initialReport.primaryEntity !== selectedEntity) {
          const sensibleFields = liveFields
            .filter((f) => !f.isRelation && !f.name.toLowerCase().includes('password') && !f.name.toLowerCase().includes('hash'))
            .slice(0, 10)
            .map((f) => f.name);
          setSelectedFields(sensibleFields);
        }
      } catch (err) {
        console.error('Failed to load fields', err);
      }
    }
    loadFields();
  }, [selectedEntity]);

  // 4. Fetch Query Data
  const runQuery = async () => {
    if (!selectedEntity || selectedFields.length === 0) return;
    setLoading(true);
    try {
      const numericFields = fields
        .filter((f) => ['Int', 'Float', 'Decimal', 'number'].includes(f.type) && selectedFields.includes(f.name))
        .map((f) => f.name);

      const aggsPayload: Record<string, string[]> = {};
      numericFields.forEach((field) => {
        aggsPayload[field] = ['SUM', 'AVG'];
      });

      const result = await biService.executeLiveQuery({
        entity: selectedEntity,
        select: selectedFields,
        groupBy: grouping.length > 0 ? (grouping as string[]) : undefined,
        aggregations: Object.keys(aggsPayload).length > 0 ? aggsPayload : undefined,
        pageSize: 500,
      });

      setData(result.records || []);
      setTotalRecords(result.total || result.records?.length || 0);
      setAggregations(result.aggregations || {});
    } catch (err: any) {
      toast.error(err?.message || 'Failed to execute query');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedEntity && selectedFields.length > 0) {
      runQuery();
    }
  }, [selectedEntity, selectedFields]);

  // Toggle field selection
  const toggleField = (fieldName: string) => {
    setSelectedFields((prev) =>
      prev.includes(fieldName) ? prev.filter((f) => f !== fieldName) : [...prev, fieldName]
    );
  };

  const selectAllFields = () => {
    const scalarFields = fields.filter((f) => !f.isRelation).map((f) => f.name);
    setSelectedFields(scalarFields);
  };

  const resetFields = () => {
    const defaults = fields
      .filter((f) => !f.isRelation && !f.name.toLowerCase().includes('password'))
      .slice(0, 8)
      .map((f) => f.name);
    setSelectedFields(defaults);
  };

  // Build Column Definitions for TanStack Table v8
  const columns = useMemo<ColumnDef<any>[]>(() => {
    return selectedFields.map((field) => {
      const fieldMeta = fields.find((f) => f.name === field);
      const isNumeric = ['Int', 'Float', 'Decimal', 'number'].includes(fieldMeta?.type || '');

      return {
        id: field,
        accessorKey: field,
        header: ({ column }) => {
          return (
            <div
              className="flex items-center gap-1.5 cursor-pointer select-none py-1"
              onClick={column.getToggleSortingHandler()}
            >
              <span className="font-semibold text-xs tracking-wider uppercase text-gray-700">
                {formatFieldLabel(field)}
              </span>
              <ArrowUpDown className="w-3 h-3 text-gray-400 hover:text-gray-700" />
            </div>
          );
        },
        cell: ({ getValue }) => {
          const val = getValue();
          if (val === null || val === undefined) return <span className="text-gray-300 italic">-</span>;

          if (typeof val === 'boolean') {
            return (
              <Badge variant={val ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                {val ? 'Yes' : 'No'}
              </Badge>
            );
          }

          if (isNumeric) {
            const isCurrency =
              field.toLowerCase().includes('salary') ||
              field.toLowerCase().includes('amount') ||
              field.toLowerCase().includes('rate');
            const num = Number(val);
            return (
              <span className="font-mono text-xs font-medium text-gray-900">
                {isCurrency
                  ? `ETB ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : num.toLocaleString()}
              </span>
            );
          }

          if (val instanceof Date || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val))) {
            return <span className="font-mono text-xs text-gray-600">{new Date(val).toLocaleDateString('en-CA')}</span>;
          }

          if (typeof val === 'object' && val !== null) {
            const obj = val as Record<string, any>;
            return <span className="text-xs text-gray-600">{obj.name || obj.title || JSON.stringify(val)}</span>;
          }

          return <span className="text-xs text-gray-800">{String(val)}</span>;
        },
        footer: () => {
          if (!isNumeric) return null;
          const agg = aggregations[field];
          const isCurrency = field.toLowerCase().includes('salary') || field.toLowerCase().includes('amount');
          const sum = agg?.sum;
          if (sum === undefined) return null;

          return (
            <div className="py-1 border-t-2 border-b-4 border-double border-gray-900 text-right">
              <span className="text-[10px] uppercase text-gray-500 block">Total</span>
              <span className="font-mono text-xs font-bold text-gray-900">
                {isCurrency
                  ? `ETB ${Number(sum).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                  : Number(sum).toLocaleString()}
              </span>
            </div>
          );
        },
      };
    });
  }, [selectedFields, fields, aggregations]);

  // TanStack Table Instance
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      grouping,
      expanded,
      pagination: {
        pageIndex: 0,
        pageSize,
      },
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onGroupingChange: setGrouping,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });

  // Export to CSV
  const exportToCSV = () => {
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }
    const headers = selectedFields.map((f) => formatFieldLabel(f)).join(',');
    const rows = data.map((row) =>
      selectedFields
        .map((f) => {
          const val = row[f];
          if (val === null || val === undefined) return '""';
          const clean = String(val).replace(/"/g, '""');
          return `"${clean}"`;
        })
        .join(',')
    );
    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows.join('\n')}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `${branding.companyName.replace(/\s+/g, '_')}_${selectedEntity}_Report_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported to CSV successfully');
  };

  // Print Report Handler
  const handlePrint = () => {
    window.print();
  };

  // Save Report Definition Handler
  const handleSaveReport = async () => {
    if (!reportTitle.trim()) {
      toast.error('Please enter a report title');
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<BiReport> = {
        id: initialReport?.id,
        code: reportCode.trim() || `REP-${targetModule.toUpperCase()}-${Date.now().toString().slice(-4)}`,
        title: reportTitle.trim(),
        description: reportDescription.trim(),
        module: targetModule,
        reportType: 'TABULAR',
        primaryEntity: selectedEntity,
        selectedFields,
        groupBy: grouping as string[],
        sorting,
        isPublic,
        status: 'ACTIVE',
      };

      const saved = await biService.saveReport(payload);
      toast.success('BI Tabular Report saved successfully!');
      setSaveModalOpen(false);
      if (onSaved) onSaved(saved);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save report');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* 1. Control Toolbar */}
      <Card className="border-border shadow-xs bg-white print:hidden">
        <CardContent className="p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Entity & Module Selection */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 uppercase">Module:</span>
                <Select value={selectedModule} onValueChange={setSelectedModule}>
                  <SelectTrigger className="w-36 h-9 text-xs">
                    <SelectValue placeholder="All Modules" />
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

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 uppercase">Data Source:</span>
                <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                  <SelectTrigger className="w-56 h-9 text-xs font-medium">
                    <SelectValue placeholder="Select Table / View" />
                  </SelectTrigger>
                  <SelectContent>
                    {entities.map((e) => (
                      <SelectItem key={e.key} value={e.key}>
                        <div className="flex items-center justify-between w-full gap-2">
                          <span>{e.name}</span>
                          <span className="text-[10px] text-gray-400 font-mono">({e.type})</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={runQuery}
                disabled={loading}
                className="h-9 px-3 text-xs gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
                Refresh
              </Button>
            </div>

            {/* Actions: Save, Export, Print */}
            <div className="flex items-center gap-2 ml-auto">
              {onClose && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="h-9 px-3 text-xs text-gray-600 hover:text-gray-900"
                >
                  Close
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={exportToCSV}
                className="h-9 px-3 text-xs gap-1.5 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-200"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-9 px-3 text-xs gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Preview
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setSaveModalOpen(true)}
                className="h-9 px-3 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-3.5 h-3.5" />
                Save Report
              </Button>
            </div>
          </div>

          {/* Field Selection Pills & Column Customization */}
          <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5 text-gray-500" />
                Select Visible Columns ({selectedFields.length} of {fields.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllFields}
                  className="text-[11px] text-blue-600 hover:underline font-medium"
                >
                  Select All
                </button>
                <span className="text-gray-300">|</span>
                <button
                  type="button"
                  onClick={resetFields}
                  className="text-[11px] text-gray-500 hover:underline"
                >
                  Reset Defaults
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-gray-50/70 rounded-md border border-gray-100">
              {fields
                .filter((f) => !f.isRelation)
                .map((field) => {
                  const isSelected = selectedFields.includes(field.name);
                  return (
                    <button
                      key={field.name}
                      type="button"
                      onClick={() => toggleField(field.name)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] transition-colors ${
                        isSelected
                          ? 'bg-blue-100/90 text-blue-800 font-medium border border-blue-200'
                          : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                      }`}
                    >
                      {isSelected ? <CheckSquare className="w-3 h-3 text-blue-600" /> : <Square className="w-3 h-3 text-gray-400" />}
                      {formatFieldLabel(field.name)}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Filter, Grouping & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Global search across all columns..."
                value={globalFilter ?? ''}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className="pl-9 h-9 text-xs bg-gray-50/50"
              />
            </div>

            <div className="flex items-center gap-3">
              {/* Grouping Selector */}
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-xs text-gray-600">Group By:</span>
                <Select
                  value={grouping[0] || 'none'}
                  onValueChange={(val) => setGrouping(val === 'none' ? [] : [val])}
                >
                  <SelectTrigger className="w-40 h-8 text-xs">
                    <SelectValue placeholder="No Grouping" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {selectedFields.map((field) => (
                      <SelectItem key={field} value={field}>
                        {formatFieldLabel(field)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Rows Per Page */}
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <span>Rows:</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => setPageSize(Number(val))}
                >
                  <SelectTrigger className="w-16 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Official Printable Header (Visible when Printing) */}
      <div className="hidden print:flex flex-col border-b-2 border-gray-900 pb-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {branding.logoUrl && (
              <img src={branding.logoUrl} alt="Logo" className="h-12 w-auto object-contain" />
            )}
            <div>
              <h1 className="text-lg font-bold text-gray-900">{branding.companyName}</h1>
              <p className="text-sm font-semibold text-gray-700">{branding.legalName}</p>
              <p className="text-xs text-gray-500">Addis Ababa, Ethiopia</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-base font-bold text-gray-900 uppercase">
              {reportTitle || `${selectedEntity} Official Report`}
            </h2>
            <p className="text-xs text-gray-500">Date: {new Date().toLocaleDateString('en-CA')}</p>
            <p className="text-[11px] text-gray-400">Total Records: {totalRecords}</p>
          </div>
        </div>
      </div>

      {/* 3. TanStack Table Grid */}
      <Card className="border-border shadow-xs bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="bg-gray-50 border-b border-gray-200">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-3 py-2.5 text-left font-semibold text-gray-700 border-r border-gray-100 last:border-r-0"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={selectedFields.length} className="text-center py-12 text-gray-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
                    Executing live ERP query...
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={selectedFields.length} className="text-center py-12 text-gray-400">
                    No records found matching criteria
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-blue-50/40 transition-colors ${
                        row.getIsGrouped() ? 'bg-amber-50/50 font-semibold' : ''
                      }`}
                    >
                      {row.getVisibleCells().map((cell) => {
                        return (
                          <td
                            key={cell.id}
                            className="px-3 py-2 border-r border-gray-50 last:border-r-0 text-gray-700"
                          >
                            {cell.getIsGrouped() ? (
                              <button
                                type="button"
                                onClick={row.getToggleExpandedHandler()}
                                className="flex items-center gap-1.5 font-bold text-amber-900"
                              >
                                {row.getIsExpanded() ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-amber-700" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5 text-amber-700" />
                                )}
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                <span className="text-[10px] bg-amber-200/60 px-1.5 rounded-full ml-1">
                                  {row.subRows.length}
                                </span>
                              </button>
                            ) : cell.getIsAggregated() ? (
                              flexRender(
                                cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
                                cell.getContext()
                              )
                            ) : cell.getIsPlaceholder() ? null : (
                              flexRender(cell.column.columnDef.cell, cell.getContext())
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
            {/* Accounting Summary Double-Underline Footer */}
            <tfoot>
              {table.getFooterGroups().map((footerGroup) => (
                <tr key={footerGroup.id} className="bg-gray-50/80 font-bold border-t-2 border-gray-300">
                  {footerGroup.headers.map((header) => (
                    <td key={header.id} className="px-3 py-2 border-r border-gray-100 last:border-r-0">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.footer, header.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tfoot>
          </table>
        </div>

        {/* Pagination & Status Footer */}
        <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 print:hidden">
          <div className="flex items-center gap-2">
            <span>
              Showing {table.getRowModel().rows.length} of {totalRecords} records
            </span>
            {globalFilter && (
              <span className="text-amber-600 font-medium">
                (filtered from {totalRecords} total)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-8 px-2 text-xs"
            >
              Previous
            </Button>
            <span className="font-medium text-gray-700">
              Page {table.getState().pagination.pageIndex + 1} of{' '}
              {table.getPageCount() || 1}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-8 px-2 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* 4. Save Report Dialog */}
      <Dialog open={saveModalOpen} onOpenChange={setSaveModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Save BI Tabular Report</DialogTitle>
            <DialogDescription>
              Save this customized view as a reusable tabular report for your ERP team.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rep-title" className="text-xs font-semibold">Report Title *</Label>
              <Input
                id="rep-title"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g. Master Employee Payroll Roster"
                className="h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rep-code" className="text-xs font-semibold">Report Code</Label>
                <Input
                  id="rep-code"
                  value={reportCode}
                  onChange={(e) => setReportCode(e.target.value)}
                  placeholder="e.g. REP-HR-001"
                  className="h-9 text-xs uppercase font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-semibold">Assign Module *</Label>
                <Select value={targetModule} onValueChange={setTargetModule}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin Management</SelectItem>
                    <SelectItem value="hr">HR Management</SelectItem>
                    <SelectItem value="payroll">Payroll Module</SelectItem>
                    <SelectItem value="finance">Finance (Future)</SelectItem>
                    <SelectItem value="inventory">Inventory (Future)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rep-desc" className="text-xs font-semibold">Description</Label>
              <Input
                id="rep-desc"
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Optional description of this report..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Checkbox
                id="rep-public"
                checked={isPublic}
                onCheckedChange={(checked) => setIsPublic(!!checked)}
              />
              <Label htmlFor="rep-public" className="text-xs text-gray-700 cursor-pointer">
                Public to all users with access to the {targetModule.toUpperCase()} module
              </Label>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSaveModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSaveReport}
              disabled={saving}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
            >
              {saving ? 'Saving...' : 'Save Report'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatFieldLabel(field?: string): string {
  if (!field || typeof field !== 'string') return '';
  return field
    .replace(/_/g, ' ')
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}
