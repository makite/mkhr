/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — BI Reports & Analytics Hub
 * Central dashboard for Tabular TanStack Reports & Visual Document Templates
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  Search,
  Trash2,
  Edit,
  Play,
  RefreshCw,
  FolderOpen,
  Database,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { useCompanyBranding } from '@/services/company-branding';
import { biService, type BiReport, type LiveModule } from '../services/bi-service';
import { TanStackReportViewer } from '../components/tanstack-report-viewer';
import { DocumentTemplateDesigner } from '../components/document-template-designer';
import { DocumentTemplateViewer } from '../components/document-template-viewer';

export default function BiReportsHubPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const branding = useCompanyBranding();

  // Navigation & View Mode State
  // 'hub' | 'tanstack_create' | 'tanstack_view' | 'designer_create' | 'designer_edit' | 'doc_view'
  const [viewMode, setViewMode] = useState<string>('hub');
  const [activeReport, setActiveReport] = useState<BiReport | null>(null);

  // Hub Filtering State
  const [reports, setReports] = useState<BiReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modules, setModules] = useState<LiveModule[]>([]);
  const [activeModuleTab, setActiveModuleTab] = useState<string>('all');
  const [activeTypeTab, setActiveTypeTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Load live modules & reports
  const loadHubData = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedMods, fetchedReports] = await Promise.all([
        biService.fetchLiveModules(),
        biService.fetchReports(),
      ]);
      setModules(fetchedMods);
      setReports(fetchedReports);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load BI reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  // Handle URL route synchronization
  useEffect(() => {
    if (params.id) {
      biService
        .fetchReportById(params.id)
        .then((r) => {
          if (r) {
            setActiveReport(r);
            setViewMode(r.reportType === 'TABULAR' ? 'tanstack_view' : 'doc_view');
          }
        })
        .catch(() => toast.error('Failed to open requested report'));
    } else if (location.pathname.endsWith('/designer')) {
      setViewMode('designer_create');
    } else if (location.pathname.endsWith('/reports')) {
      setActiveTypeTab('TABULAR');
    }
  }, [location.pathname, params.id]);

  const handleCloseSubView = () => {
    setActiveReport(null);
    setViewMode('hub');
    if (location.pathname !== '/bi') {
      navigate('/bi');
    }
  };

  // Filter reports
  const filteredReports = reports.filter((r) => {
    const matchesModule = activeModuleTab === 'all' || r.module.toLowerCase() === activeModuleTab.toLowerCase();
    const matchesType = activeTypeTab === 'all' || r.reportType === activeTypeTab;
    const matchesSearch =
      !searchQuery.trim() ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesModule && matchesType && matchesSearch;
  });

  // Action handlers
  const handleOpenReport = (report: BiReport) => {
    setActiveReport(report);
    if (report.reportType === 'TABULAR') {
      setViewMode('tanstack_view');
    } else {
      setViewMode('doc_view');
    }
  };

  const handleEditReport = (report: BiReport) => {
    setActiveReport(report);
    if (report.reportType === 'TABULAR') {
      setViewMode('tanstack_create');
    } else {
      setViewMode('designer_edit');
    }
  };

  const handleDeleteReport = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this report template?')) return;
    try {
      await biService.deleteReport(id);
      toast.success('Report deleted successfully');
      loadHubData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete report');
    }
  };

  // If in Sub-View: render appropriate component
  if (viewMode === 'tanstack_create' || viewMode === 'tanstack_view') {
    return (
      <div className="p-4 md:p-6 flex flex-col gap-4">
        <TanStackReportViewer
          initialReport={activeReport}
          onSaved={() => {
            loadHubData();
            handleCloseSubView();
          }}
          onClose={handleCloseSubView}
        />
      </div>
    );
  }

  if (viewMode === 'designer_create' || viewMode === 'designer_edit') {
    return (
      <div className="p-4 md:p-6">
        <DocumentTemplateDesigner
          initialReport={activeReport}
          onSaved={() => {
            loadHubData();
            handleCloseSubView();
          }}
          onClose={handleCloseSubView}
        />
      </div>
    );
  }

  if (viewMode === 'doc_view' && activeReport) {
    return (
      <div className="p-4 md:p-6">
        <DocumentTemplateViewer
          report={activeReport}
          onClose={handleCloseSubView}
        />
      </div>
    );
  }

  // HUB VIEW
  return (
    <div className="p-4 md:p-6 flex flex-col gap-6">
      {/* 1. Header & Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              BI Report & Analytics Studio
            </h1>
            <Badge variant="outline" className="text-primary bg-primary/10 border-primary/20">
              Live DB Introspection
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Design dynamic TanStack tabular reports and drag-and-drop letterhead document templates across all {branding.companyName || 'Meku Trading'} ERP modules.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setActiveReport(null);
              setViewMode('tanstack_create');
            }}
            className="gap-2 text-xs font-semibold h-9 border-primary/20 text-primary hover:bg-primary/10"
          >
            <FileSpreadsheet className="w-4 h-4" />
            + New Tabular Report
          </Button>
          <Button
            variant="default"
            onClick={() => {
              setActiveReport(null);
              setViewMode('designer_create');
            }}
            className="gap-2 text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
          >
            <FileText className="w-4 h-4" />
            + New Visual Document Template
          </Button>
        </div>
      </div>

      {/* 2. Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border shadow-xs bg-card">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Total Saved Reports</p>
              <h3 className="text-xl font-bold text-foreground">{reports.length}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs bg-card">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Tabular Data Grids</p>
              <h3 className="text-xl font-bold text-foreground">
                {reports.filter((r) => r.reportType === 'TABULAR').length}
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs bg-card">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Letter & Slip Templates</p>
              <h3 className="text-xl font-bold text-foreground">
                {reports.filter((r) => r.reportType === 'DOCUMENT_TEMPLATE').length}
              </h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs bg-card">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Live DB Entities</p>
              <h3 className="text-xl font-bold text-foreground">58 Models & Views</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Filters & Module Tabs */}
      <div className="flex flex-col gap-4">
        {/* Module Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveModuleTab('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeModuleTab === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              All Modules
            </button>
            {modules.map((mod) => (
              <button
                key={mod.key}
                type="button"
                onClick={() => setActiveModuleTab(mod.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeModuleTab === mod.key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {mod.name}
              </button>
            ))}
          </div>

          {/* Search & Refresh */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs w-48 lg:w-64 bg-background"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadHubData}
              className="h-8 px-2 text-xs"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-primary' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Report Type Sub-Filter */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold uppercase text-[10px] text-muted-foreground/80">Type:</span>
          <button
            type="button"
            onClick={() => setActiveTypeTab('all')}
            className={`px-2 py-0.5 rounded text-xs transition-colors ${
              activeTypeTab === 'all' ? 'bg-secondary text-secondary-foreground font-semibold' : 'hover:bg-muted'
            }`}
          >
            All Types
          </button>
          <button
            type="button"
            onClick={() => setActiveTypeTab('TABULAR')}
            className={`px-2 py-0.5 rounded text-xs transition-colors ${
              activeTypeTab === 'TABULAR' ? 'bg-blue-100 text-blue-800 font-semibold dark:bg-blue-950 dark:text-blue-300' : 'hover:bg-muted'
            }`}
          >
            Tabular Grids
          </button>
          <button
            type="button"
            onClick={() => setActiveTypeTab('DOCUMENT_TEMPLATE')}
            className={`px-2 py-0.5 rounded text-xs transition-colors ${
              activeTypeTab === 'DOCUMENT_TEMPLATE' ? 'bg-indigo-100 text-indigo-800 font-semibold dark:bg-indigo-950 dark:text-indigo-300' : 'hover:bg-muted'
            }`}
          >
            Visual Documents & Letters
          </button>
        </div>
      </div>

      {/* 4. Report Grid / Cards */}
      {loading ? (
        <div className="text-center py-24 text-muted-foreground">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-2" />
          Loading reports and templates...
        </div>
      ) : filteredReports.length === 0 ? (
        <Card className="border-dashed border-2 border-border bg-muted/20">
          <CardContent className="p-12 text-center flex flex-col items-center justify-center">
            <FolderOpen className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No reports found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
              {searchQuery || activeModuleTab !== 'all' || activeTypeTab !== 'all'
                ? 'Try adjusting your search criteria or module filter.'
                : 'Create your first tabular query report or drag-and-drop document letter template.'}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode('tanstack_create')}
                className="text-xs gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                New Tabular Report
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setViewMode('designer_create')}
                className="text-xs gap-1.5 bg-primary text-primary-foreground"
              >
                <FileText className="w-3.5 h-3.5" />
                New Document Template
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReports.map((report) => {
            const isTabular = report.reportType === 'TABULAR';
            return (
              <Card
                key={report.id}
                onClick={() => handleOpenReport(report)}
                className="border-border hover:border-primary/50 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between bg-card"
              >
                <CardContent className="p-4 flex flex-col gap-3">
                  {/* Card Header & Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                          isTabular
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400'
                            : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400'
                        }`}
                      >
                        {isTabular ? (
                          <FileSpreadsheet className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-mono text-[10px] text-muted-foreground">{report.code}</span>
                        <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {report.title}
                        </h4>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={`text-[10px] uppercase font-semibold shrink-0 ${
                        isTabular
                          ? 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950'
                          : 'text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 dark:bg-indigo-950'
                      }`}
                    >
                      {isTabular ? 'Tabular Grid' : 'Doc Template'}
                    </Badge>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]">
                    {report.description || 'Dynamic database-bound report template.'}
                  </p>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground font-mono pt-2 border-t border-border">
                    <span className="flex items-center gap-1 bg-muted/60 px-1.5 py-0.5 rounded">
                      <Database className="w-3 h-3 text-muted-foreground" />
                      {report.primaryEntity}
                    </span>
                    <span className="bg-muted/60 px-1.5 py-0.5 rounded">
                      Module: <span className="font-semibold text-foreground">{report.module.toUpperCase()}</span>
                    </span>
                    {report.selectedFields && (
                      <span className="bg-muted/60 px-1.5 py-0.5 rounded ml-auto">
                        {report.selectedFields.length} Fields
                      </span>
                    )}
                  </div>
                </CardContent>

                {/* Card Action Footer */}
                <div className="px-4 py-2.5 bg-muted/30 border-t border-border flex items-center justify-between text-xs">
                  <span className="text-[11px] text-muted-foreground">
                    Click to run & preview
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditReport(report);
                      }}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                      title="Edit Template"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => handleDeleteReport(report.id, e)}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-red-600 hover:bg-red-50"
                      title="Delete Report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenReport(report);
                      }}
                      className="h-7 px-2 text-xs gap-1 border-primary/20 text-primary hover:bg-primary/10 ml-1"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Run
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
