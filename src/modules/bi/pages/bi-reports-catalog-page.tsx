/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Reports & Templates Catalog Page
 * Strictly separates Tabular Data Grid Reports from Visual Document Templates
 * Includes preconfigured enterprise templates for each ERP module (HR, Payroll, Finance, Procurement, Insurance, System)
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  FolderOpen,
  Search,
  Sparkles,
  Plus,
  Trash2,
  Edit,
  Eye,
  Building2,
  Users,
  DollarSign,
  ShieldCheck,
  Truck,
  Layers,
  Table,
  FileText,
  Settings,
  Columns,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { biService, type BiReport } from '../services/bi-service';
import {
  PRECONFIGURED_TEMPLATES,
  type PreconfiguredTemplate,
} from '../lib/preconfigured-templates';
import {
  PRECONFIGURED_TABULAR_TEMPLATES,
  convertTabularTemplateToReport,
  type PreconfiguredTabularTemplate,
} from '../lib/preconfigured-tabular-templates';
import { TanStackReportViewer } from '../components/tanstack-report-viewer';
import { DocumentTemplateViewer } from '../components/document-template-viewer';

export default function BiReportsCatalogPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Primary Format: Strictly Separates Tabular Data Reports from Visual Document Templates
  const [primaryFormat, setPrimaryFormat] = useState<'tabular' | 'document'>(
    searchParams.get('format') === 'document' ? 'document' : 'tabular'
  );

  // Filter States
  const [reports, setReports] = useState<BiReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeModuleTab, setActiveModuleTab] = useState<string>('all');
  const [activeSubCategory, setActiveSubCategory] = useState<'all' | 'preconfigured' | 'custom'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Quick Preview Modals & Active Full-Screen View
  const [previewDocTemplate, setPreviewDocTemplate] = useState<PreconfiguredTemplate | null>(null);
  const [previewTabularTemplate, setPreviewTabularTemplate] = useState<PreconfiguredTabularTemplate | null>(null);
  const [activeCustomReport, setActiveCustomReport] = useState<BiReport | null>(null);

  // Check URL query parameters on mount
  useEffect(() => {
    const viewId = searchParams.get('view');
    if (viewId) {
      biService
        .fetchReportById(viewId)
        .then((r) => {
          if (r) setActiveCustomReport(r);
        })
        .catch(() => {});
    }
  }, [searchParams]);

  // Load custom saved reports
  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await biService.fetchReports();
      setReports(data);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load custom reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleDeleteReport = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this custom report?')) return;
    try {
      await biService.deleteReport(id);
      toast.success('Report deleted successfully');
      loadReports();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete report');
    }
  };

  // Launch a new blank Tabular Report
  const handleCreateNewTabularReport = () => {
    const defaultModule = activeModuleTab === 'all' ? 'hr' : activeModuleTab;
    const defaultEntity =
      defaultModule === 'payroll'
        ? 'payroll'
        : defaultModule === 'finance'
        ? 'vouchers'
        : defaultModule === 'procurement'
        ? 'orders'
        : 'employees';

    const newReport: BiReport = {
      id: `tab_new_${Date.now()}`,
      title: 'New Tabular Data Report',
      code: `TAB-${Date.now().toString().slice(-4)}`,
      description: 'Custom tabular grid report created from live ERP schema.',
      module: defaultModule,
      primaryEntity: defaultEntity,
      reportType: 'TABULAR',
      selectedFields: ['id', 'createdAt'],
      isPublic: true,
    };
    setActiveCustomReport(newReport);
  };

  // =========================================================================
  // Tabular Filters (Strictly Tabular Reports)
  // =========================================================================
  const filteredPreconfiguredTabular = PRECONFIGURED_TABULAR_TEMPLATES.filter((t) => {
    const matchesModule = activeModuleTab === 'all' || t.module.toLowerCase() === activeModuleTab.toLowerCase();
    const matchesCategory = activeSubCategory === 'all' || activeSubCategory === 'preconfigured';
    const matchesSearch =
      !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.selectedFields.some((f) => f.toLowerCase().includes(searchQuery.toLowerCase())) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesModule && matchesCategory && matchesSearch;
  });

  const filteredCustomTabular = reports
    .filter((r) => r.reportType === 'TABULAR')
    .filter((r) => {
      const matchesModule = activeModuleTab === 'all' || r.module.toLowerCase() === activeModuleTab.toLowerCase();
      const matchesCategory = activeSubCategory === 'all' || activeSubCategory === 'custom';
      const matchesSearch =
        !searchQuery.trim() ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesModule && matchesCategory && matchesSearch;
    });

  // =========================================================================
  // Document Filters (Strictly Visual Document Templates)
  // =========================================================================
  const filteredPreconfiguredDocs = PRECONFIGURED_TEMPLATES.filter((t) => {
    const matchesModule = activeModuleTab === 'all' || t.module.toLowerCase() === activeModuleTab.toLowerCase();
    const matchesCategory = activeSubCategory === 'all' || activeSubCategory === 'preconfigured';
    const matchesSearch =
      !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesModule && matchesCategory && matchesSearch;
  });

  const filteredCustomDocs = reports
    .filter((r) => r.reportType !== 'TABULAR')
    .filter((r) => {
      const matchesModule = activeModuleTab === 'all' || r.module.toLowerCase() === activeModuleTab.toLowerCase();
      const matchesCategory = activeSubCategory === 'all' || activeSubCategory === 'custom';
      const matchesSearch =
        !searchQuery.trim() ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesModule && matchesCategory && matchesSearch;
    });

  const getModuleBadgeColor = (mod: string) => {
    switch (mod.toLowerCase()) {
      case 'hr':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'finance':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'payroll':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'insurance':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'procurement':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'system':
      case 'system-admin':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  // If viewing a report full screen (Tabular or Document)
  if (activeCustomReport) {
    if (activeCustomReport.reportType === 'TABULAR') {
      return (
        <div className="p-4 md:p-6 flex flex-col gap-4">
          <TanStackReportViewer
            initialReport={activeCustomReport}
            onSaved={() => {
              loadReports();
              setActiveCustomReport(null);
            }}
            onClose={() => setActiveCustomReport(null)}
          />
        </div>
      );
    }
    return (
      <div className="p-4 md:p-6 flex flex-col gap-4">
        <DocumentTemplateViewer
          report={activeCustomReport}
          onClose={() => setActiveCustomReport(null)}
        />
      </div>
    );
  }

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-140px)] w-full">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading reports and templates catalog...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* 1. Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                Reports & Templates Catalog
              </h1>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                {primaryFormat === 'tabular'
                  ? 'Production-ready live data grid templates and custom tabular queries across all ERP modules'
                  : 'Standard corporate letterheads, payslips, certificates, and printable visual document templates'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => navigate('/bi')}
            className="text-xs gap-1.5 h-9"
          >
            <span>BI Dashboard</span>
          </Button>

          {primaryFormat === 'tabular' ? (
            <Button
              onClick={handleCreateNewTabularReport}
              className="text-xs gap-1.5 h-9 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Tabular Report</span>
            </Button>
          ) : (
            <Button
              onClick={() => navigate('/bi/designer')}
              className="text-xs gap-1.5 h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Document Template</span>
            </Button>
          )}
        </div>
      </div>

      {/* 2. STRICT PRIMARY FORMAT SWITCHER: Tabular Data vs Visual Document */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200">
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setPrimaryFormat('tabular');
              setActiveSubCategory('all');
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-bold transition-all ${
              primaryFormat === 'tabular'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/90'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table className="w-4 h-4 text-blue-600" />
            <span>Tabular Data Reports</span>
            <Badge className="bg-blue-100 text-blue-800 border-none text-[10px] px-1.5 py-0 font-mono">
              {PRECONFIGURED_TABULAR_TEMPLATES.length + reports.filter((r) => r.reportType === 'TABULAR').length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => {
              setPrimaryFormat('document');
              setActiveSubCategory('all');
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-bold transition-all ${
              primaryFormat === 'document'
                ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/90'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>Visual Document Templates</span>
            <Badge className="bg-emerald-100 text-emerald-800 border-none text-[10px] px-1.5 py-0 font-mono">
              {PRECONFIGURED_TEMPLATES.length + reports.filter((r) => r.reportType !== 'TABULAR').length}
            </Badge>
          </button>
        </div>

        <div className="text-[11px] text-slate-500 hidden lg:flex items-center gap-1.5 pr-2 font-medium">
          {primaryFormat === 'tabular' ? (
            <span>Data grids with column sorting, filtering, aggregations & export</span>
          ) : (
            <span>Coordinate-based layout templates with letterheads, section bands & stamps</span>
          )}
        </div>
      </div>

      {/* 3. Search & Sub-Category Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder={
              primaryFormat === 'tabular'
                ? 'Search tabular reports by title, code, columns, or tags...'
                : 'Search document templates by title, code, or tags...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { key: 'all', label: 'All Items' },
            {
              key: 'preconfigured',
              label: primaryFormat === 'tabular' ? 'Preconfigured Data Grids' : 'Standard Templates',
            },
            { key: 'custom', label: 'Custom Saved' },
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveSubCategory(cat.key as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activeSubCategory === cat.key
                  ? primaryFormat === 'tabular'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Module Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 text-xs">
        {[
          { key: 'all', label: 'All Modules', icon: Layers },
          { key: 'hr', label: 'Human Resources (HR)', icon: Users },
          { key: 'payroll', label: 'Payroll & Compensation', icon: Building2 },
          { key: 'finance', label: 'Finance & Treasury', icon: DollarSign },
          { key: 'procurement', label: 'Procurement & Supply Chain', icon: Truck },
          { key: 'insurance', label: 'Insurance & Healthcare', icon: ShieldCheck },
          ...(primaryFormat === 'tabular'
            ? [{ key: 'system', label: 'System Administration', icon: Settings }]
            : []),
        ].map((mod) => {
          const Icon = mod.icon;
          const isSelected = activeModuleTab === mod.key;
          return (
            <button
              key={mod.key}
              type="button"
              onClick={() => setActiveModuleTab(mod.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 border-b-2 font-semibold transition-all whitespace-nowrap ${
                isSelected
                  ? primaryFormat === 'tabular'
                    ? 'border-blue-600 text-blue-700 bg-blue-50/60'
                    : 'border-emerald-600 text-emerald-700 bg-emerald-50/60'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{mod.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TABULAR VIEW MODE (Strictly Tabular Data Grids)
          ===================================================================== */}
      {primaryFormat === 'tabular' && (
        <div className="flex flex-col gap-6">
          {/* Section: Preconfigured Tabular Templates */}
          {(activeSubCategory === 'all' || activeSubCategory === 'preconfigured') && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Table className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Preconfigured ERP Tabular Templates ({filteredPreconfiguredTabular.length})
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Ready-to-run data grids with column filters & Excel export
                </span>
              </div>

              {filteredPreconfiguredTabular.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No preconfigured tabular templates found for this module filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPreconfiguredTabular.map((template) => (
                    <Card
                      key={template.id}
                      className="border-slate-200 hover:border-blue-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group bg-white"
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold border ${getModuleBadgeColor(template.module)}`}
                          >
                            {template.moduleName}
                          </Badge>
                          <span className="text-[10px] font-mono text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-semibold">
                            {template.code}
                          </span>
                        </div>

                        <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1 group-hover:text-blue-700 transition-colors">
                          {template.title}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                          {template.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="p-4 pt-0 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                            Entity: {template.primaryEntity}
                          </span>
                          <span className="font-mono text-blue-600 font-semibold flex items-center gap-1">
                            <Columns className="w-3 h-3" />
                            {template.selectedFields.length} columns
                          </span>
                        </div>

                        {/* Column Pills */}
                        <div className="flex flex-wrap gap-1">
                          {template.selectedFields.slice(0, 4).map((f) => (
                            <span
                              key={f}
                              className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded"
                            >
                              {f}
                            </span>
                          ))}
                          {template.selectedFields.length > 4 && (
                            <span className="text-[10px] font-mono text-slate-400 px-1 py-0.5">
                              +{template.selectedFields.length - 4} more
                            </span>
                          )}
                        </div>

                        {/* Aggregation & GroupBy info */}
                        {(template.groupBy || template.aggregations) && (
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            {template.groupBy && (
                              <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-mono">
                                Group: {template.groupBy.join(', ')}
                              </span>
                            )}
                            {template.aggregations && template.aggregations.length > 0 && (
                              <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-mono">
                                Σ {template.aggregations.length} Aggregates
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewTabularTemplate(template)}
                            className="h-7 text-xs text-slate-600 hover:text-slate-900 px-2"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Details
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => {
                              const report = convertTabularTemplateToReport(template);
                              setActiveCustomReport(report);
                            }}
                            className="h-7 text-xs px-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs"
                          >
                            <Table className="w-3 h-3 mr-1" />
                            Open Data Grid
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section: Custom Saved Tabular Reports */}
          {(activeSubCategory === 'all' || activeSubCategory === 'custom') && (
            <div className="flex flex-col gap-3 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-blue-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Saved Custom Tabular Reports ({filteredCustomTabular.length})
                  </h2>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCreateNewTabularReport}
                  className="text-xs gap-1.5 h-8 border-blue-200 text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Tabular Query</span>
                </Button>
              </div>

              {filteredCustomTabular.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No custom tabular reports saved yet. Click &quot;New Tabular Report&quot; or customize a preconfigured template to save one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCustomTabular.map((report) => (
                    <Card
                      key={report.id}
                      className="border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group"
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold border ${getModuleBadgeColor(report.module)}`}
                          >
                            {report.module.toUpperCase()}
                          </Badge>
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {report.code}
                          </span>
                        </div>

                        <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1 group-hover:text-blue-700 transition-colors">
                          {report.title}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                          {report.description || 'Custom tabular grid report.'}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="p-4 pt-0 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Entity: {report.primaryEntity}</span>
                          <span>{report.selectedFields?.length || 0} fields</span>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleDeleteReport(report.id, e)}
                            className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Delete
                          </Button>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveCustomReport(report)}
                              className="h-7 text-xs px-2.5"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              Open
                            </Button>

                            <Button
                              size="sm"
                              onClick={() => setActiveCustomReport(report)}
                              className="h-7 text-xs px-2.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-medium transition-colors"
                            >
                              <Edit className="w-3 h-3 mr-1" />
                              Configure
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          DOCUMENT VIEW MODE (Strictly Visual Document & Letter Templates)
          ===================================================================== */}
      {primaryFormat === 'document' && (
        <div className="flex flex-col gap-6">
          {/* Section: Standard Preconfigured ERP Templates */}
          {(activeSubCategory === 'all' || activeSubCategory === 'preconfigured') && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Preconfigured ERP Document Templates ({filteredPreconfiguredDocs.length})
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Instant load with 1-click customization in Visual Studio
                </span>
              </div>

              {filteredPreconfiguredDocs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No standard document templates found for this module filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPreconfiguredDocs.map((template) => (
                    <Card
                      key={template.id}
                      className="border-slate-200 hover:border-emerald-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group bg-white"
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold border ${getModuleBadgeColor(template.module)}`}
                          >
                            {template.moduleName}
                          </Badge>
                          <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
                            {template.code}
                          </span>
                        </div>

                        <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1 group-hover:text-emerald-700 transition-colors">
                          {template.title}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                          {template.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="p-4 pt-0 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">
                            {template.pageSizeKey.replace('_', ' ')}
                          </span>
                          <span className="font-mono text-emerald-600 font-semibold">
                            {template.elements.length} dynamic blocks
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {template.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewDocTemplate(template)}
                            className="h-7 text-xs text-slate-600 hover:text-slate-900 px-2"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            Blueprint
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => navigate(`/bi/designer?template=${template.id}`)}
                            className="h-7 text-xs px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
                          >
                            <Sparkles className="w-3 h-3 mr-1" />
                            Customize in Studio
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section: Custom Saved Document Templates */}
          {(activeSubCategory === 'all' || activeSubCategory === 'custom') && (
            <div className="flex flex-col gap-3 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Saved Custom Document Templates ({filteredCustomDocs.length})
                  </h2>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/bi/designer')}
                  className="text-xs gap-1.5 h-8 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Launch Visual Designer</span>
                </Button>
              </div>

              {filteredCustomDocs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  No custom document templates saved yet. Launch the Visual Designer to create one.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCustomDocs.map((report) => (
                    <Card
                      key={report.id}
                      className="border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group"
                    >
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold border ${getModuleBadgeColor(report.module)}`}
                          >
                            {report.module.toUpperCase()}
                          </Badge>
                          <Badge variant="secondary" className="text-[9px] font-mono">
                            {report.reportType}
                          </Badge>
                        </div>

                        <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1 group-hover:text-emerald-700 transition-colors">
                          {report.title}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                          {report.description || 'Custom ERP enterprise document template.'}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="p-4 pt-0 flex flex-col gap-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Code: {report.code}</span>
                          <span>{report.updatedAt ? new Date(report.updatedAt).toLocaleDateString() : 'Active'}</span>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleDeleteReport(report.id, e)}
                            className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-2"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Delete
                          </Button>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveCustomReport(report)}
                              className="h-7 text-xs px-2.5"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              View
                            </Button>

                            <Button
                              size="sm"
                              onClick={() => navigate(`/bi/designer/${report.id}`)}
                              className="h-7 text-xs px-2.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-medium transition-colors"
                            >
                              <Edit className="w-3 h-3 mr-1" />
                              Edit
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. Quick Preview Modal for Standard Document Templates */}
      <Dialog open={!!previewDocTemplate} onOpenChange={() => setPreviewDocTemplate(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          {previewDocTemplate && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-xs ${getModuleBadgeColor(previewDocTemplate.module)}`}>
                    {previewDocTemplate.moduleName}
                  </Badge>
                  <span className="font-mono text-xs text-slate-500">[{previewDocTemplate.code}]</span>
                </div>
                <DialogTitle className="text-base font-bold text-slate-900 mt-1">
                  {previewDocTemplate.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  {previewDocTemplate.description}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-3 py-2">
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Template Blueprint & Structure
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="bg-white p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Page Size</span>
                      <span className="font-semibold text-slate-800">{previewDocTemplate.pageSizeKey}</span>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Element Count</span>
                      <span className="font-semibold text-slate-800 font-mono">{previewDocTemplate.elements.length}</span>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Category</span>
                      <span className="font-semibold text-slate-800">{previewDocTemplate.category}</span>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">Status</span>
                      <span className="font-semibold text-emerald-600">Enterprise Ready</span>
                    </div>
                  </div>
                </div>

                {/* Elements Summary Table */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <tr>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Content / Field</th>
                        <th className="py-2 px-3 text-right">Position</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewDocTemplate.elements.map((el) => (
                        <tr key={el.id} className="hover:bg-slate-50/60">
                          <td className="py-1.5 px-3">
                            <Badge variant="secondary" className="text-[10px] font-mono">
                              {el.type}
                            </Badge>
                          </td>
                          <td className="py-1.5 px-3 truncate max-w-xs font-mono text-[11px] text-slate-700">
                            {el.fieldKey ? `{{${el.fieldKey}}}` : el.staticText?.slice(0, 45) || '—'}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono text-[10px] text-slate-400">
                            {el.x}, {el.y} ({el.width}x{el.height})
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewDocTemplate(null)}
                    className="h-8 text-xs"
                  >
                    Close Preview
                  </Button>
                  <Button
                    onClick={() => {
                      const tplId = previewDocTemplate.id;
                      setPreviewDocTemplate(null);
                      navigate(`/bi/designer?template=${tplId}`);
                    }}
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5 mr-1" />
                    Load into Visual Designer
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 6. Quick Details Modal for Preconfigured Tabular Templates */}
      <Dialog open={!!previewTabularTemplate} onOpenChange={() => setPreviewTabularTemplate(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {previewTabularTemplate && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-xs ${getModuleBadgeColor(previewTabularTemplate.module)}`}>
                    {previewTabularTemplate.moduleName}
                  </Badge>
                  <span className="font-mono text-xs text-blue-700 font-semibold">[{previewTabularTemplate.code}]</span>
                </div>
                <DialogTitle className="text-base font-bold text-slate-900 mt-1">
                  {previewTabularTemplate.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  {previewTabularTemplate.description}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4 py-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block">Primary Entity</span>
                    <span className="font-mono font-semibold text-slate-800">{previewTabularTemplate.primaryEntity}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block">Selected Fields</span>
                    <span className="font-mono font-semibold text-blue-700">{previewTabularTemplate.selectedFields.length} columns</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-400 block">Category</span>
                    <span className="font-semibold text-slate-800">{previewTabularTemplate.category}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-slate-700">Configured Columns</span>
                  <div className="flex flex-wrap gap-1.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {previewTabularTemplate.selectedFields.map((field) => (
                      <span
                        key={field}
                        className="text-xs font-mono bg-white text-slate-700 px-2 py-1 rounded border border-slate-200 shadow-2xs"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewTabularTemplate(null)}
                    className="h-8 text-xs"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      const tpl = previewTabularTemplate;
                      setPreviewTabularTemplate(null);
                      const report = convertTabularTemplateToReport(tpl);
                      setActiveCustomReport(report);
                    }}
                    className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    <Table className="w-3.5 h-3.5 mr-1" />
                    Open Live Data Grid
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
