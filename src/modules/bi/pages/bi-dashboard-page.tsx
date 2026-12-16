/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — BI Reporting & Analytics Dashboard
 * Central executive overview, KPIs, quick report launchers & module spotlights
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Plus,
  ArrowRight,
  FolderOpen,
  Database,
  Building2,
  ShieldCheck,
  DollarSign,
  Truck,
  Users,
  CheckCircle2,
  Layers,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { biService, type BiReport, type LiveModule } from '../services/bi-service';
import { PRECONFIGURED_TEMPLATES } from '../lib/preconfigured-templates';

export default function BiDashboardPage() {
  const navigate = useNavigate();

  const [reports, setReports] = useState<BiReport[]>([]);
  const [modules, setModules] = useState<LiveModule[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeModuleFilter, setActiveModuleFilter] = useState<string>('all');

  useEffect(() => {
    let cancelled = false;
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [mods, reps] = await Promise.all([
          biService.fetchLiveModules(),
          biService.fetchReports(),
        ]);
        if (!cancelled) {
          setModules(mods);
          setReports(reps);
        }
      } catch (err: any) {
        if (!cancelled) {
          toast.error(err?.message || 'Failed to load BI dashboard metrics');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDashboardData();
    return () => {
      cancelled = true;
    };
  }, []);

  const tabularCount = reports.filter((r) => r.reportType === 'TABULAR').length;
  const visualCount = reports.filter((r) => r.reportType === 'DOCUMENT_TEMPLATE').length;

  const filteredSpotlightTemplates = PRECONFIGURED_TEMPLATES.filter(
    (t) => activeModuleFilter === 'all' || t.module.toLowerCase() === activeModuleFilter.toLowerCase()
  );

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
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-140px)] w-full">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading executive BI dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 text-primary rounded-lg">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                BI Reporting & Analytics Hub
              </h1>
              <p className="text-xs md:text-sm text-slate-500 mt-0.5">
                Executive analytics, custom report builders & corporate letterhead document designer
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => navigate('/bi/reports')}
            className="text-xs gap-1.5 h-9"
          >
            <FolderOpen className="w-4 h-4 text-slate-500" />
            <span>Reports Catalog</span>
          </Button>

          <Button
            onClick={() => navigate('/bi/designer')}
            className="text-xs gap-1.5 h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
          >
            <Sparkles className="w-4 h-4 text-emerald-200" />
            <span>Launch Document Studio</span>
          </Button>
        </div>
      </div>

      {/* 2. Key Metrics & Executive Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {/* Metric 1 */}
        <Card className="border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Standard Templates
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 font-mono">
                {PRECONFIGURED_TEMPLATES.length}
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3" />
                Across 5 ERP Modules
              </span>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 2 */}
        <Card className="border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Custom Reports
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 font-mono">
                {reports.length}
              </span>
              <span className="text-[11px] text-blue-600 mt-0.5 flex items-center gap-1 font-medium">
                <Layers className="w-3 h-3" />
                {visualCount} Visual | {tabularCount} Tabular
              </span>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 3 */}
        <Card className="border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                ERP Subsystems
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 font-mono">
                {modules.length || 5}
              </span>
              <span className="text-[11px] text-purple-600 mt-0.5 flex items-center gap-1 font-medium">
                <Database className="w-3 h-3" />
                Live Schema Bound
              </span>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <Database className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Metric 4 */}
        <Card className="border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                OCR & Importer
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 font-mono">
                Active
              </span>
              <span className="text-[11px] text-amber-600 mt-0.5 flex items-center gap-1 font-medium">
                <Wand2 className="w-3 h-3" />
                Image & PDF to Canvas
              </span>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Wand2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. ERP Module Quick Launchers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          {
            key: 'hr',
            name: 'Human Resources',
            icon: Users,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50 hover:bg-emerald-100/80',
            border: 'border-emerald-200',
            count: PRECONFIGURED_TEMPLATES.filter((t) => t.module === 'hr').length,
          },
          {
            key: 'finance',
            name: 'Finance & Treasury',
            icon: DollarSign,
            color: 'text-teal-600',
            bg: 'bg-teal-50 hover:bg-teal-100/80',
            border: 'border-teal-200',
            count: PRECONFIGURED_TEMPLATES.filter((t) => t.module === 'finance').length,
          },
          {
            key: 'payroll',
            name: 'Payroll & Benefits',
            icon: Building2,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50 hover:bg-indigo-100/80',
            border: 'border-indigo-200',
            count: PRECONFIGURED_TEMPLATES.filter((t) => t.module === 'payroll').length,
          },
          {
            key: 'insurance',
            name: 'Insurance & Health',
            icon: ShieldCheck,
            color: 'text-blue-600',
            bg: 'bg-blue-50 hover:bg-blue-100/80',
            border: 'border-blue-200',
            count: PRECONFIGURED_TEMPLATES.filter((t) => t.module === 'insurance').length,
          },
          {
            key: 'procurement',
            name: 'Procurement & GRN',
            icon: Truck,
            color: 'text-amber-600',
            bg: 'bg-amber-50 hover:bg-amber-100/80',
            border: 'border-amber-200',
            count: PRECONFIGURED_TEMPLATES.filter((t) => t.module === 'procurement').length,
          },
        ].map((mod) => {
          const Icon = mod.icon;
          const isSelected = activeModuleFilter === mod.key;
          return (
            <button
              key={mod.key}
              type="button"
              onClick={() => {
                setActiveModuleFilter(isSelected ? 'all' : mod.key);
              }}
              className={`p-3.5 rounded-xl border flex flex-col items-start text-left transition-all ${
                isSelected
                  ? 'ring-2 ring-primary border-primary bg-white shadow-xs'
                  : `${mod.bg} ${mod.border} hover:shadow-2xs`
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <Icon className={`w-5 h-5 ${mod.color}`} />
                <Badge variant="secondary" className="text-[10px] font-mono px-1.5">
                  {mod.count} templates
                </Badge>
              </div>
              <span className="text-xs font-semibold text-slate-800 mt-2 truncate w-full">
                {mod.name}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5">
                {isSelected ? 'Filtering active' : 'Click to filter'}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. Preconfigured ERP Templates Spotlight */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              Standard ERP Document & Letter Templates
            </h2>
            <Badge variant="outline" className="text-[10px] text-slate-600">
              {filteredSpotlightTemplates.length} Available
            </Badge>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/bi/reports')}
            className="text-xs text-primary hover:text-primary/80 gap-1"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSpotlightTemplates.map((template) => (
            <Card
              key={template.id}
              className="border-slate-200 hover:border-slate-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group"
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-start justify-between gap-2">
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-semibold border ${getModuleBadgeColor(template.module)}`}
                  >
                    {template.moduleName}
                  </Badge>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                    {template.code}
                  </span>
                </div>
                <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1 group-hover:text-primary transition-colors">
                  {template.title}
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                  {template.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 pt-0 flex flex-col gap-3">
                <div className="flex flex-wrap gap-1">
                  {template.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                  {template.tags.length > 3 && (
                    <span className="text-[10px] text-slate-400 px-1 py-0.5">
                      +{template.tags.length - 3} more
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-[10px] font-mono text-slate-400">
                    {template.elements.length} elements
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      onClick={() => navigate(`/bi/designer?template=${template.id}`)}
                      className="h-7 text-xs px-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-white font-medium transition-colors"
                    >
                      <Sparkles className="w-3 h-3 mr-1" />
                      Open in Studio
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 5. Saved Custom Reports & Audit List */}
      <div className="flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Recent Saved Reports & Custom Layouts
            </h2>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/bi/designer')}
            className="text-xs gap-1.5 h-8"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Template</span>
          </Button>
        </div>

        {reports.length === 0 ? (
          <Card className="border-dashed border-slate-300 bg-slate-50/50">
            <CardContent className="p-8 flex flex-col items-center justify-center text-center">
              <FileText className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-700">No custom reports saved yet</p>
              <p className="text-[11px] text-slate-500 max-w-sm mt-1">
                Use the visual Document Studio to design company letterheads, appointment letters, or statutory payslips.
              </p>
              <Button
                size="sm"
                onClick={() => navigate('/bi/designer')}
                className="mt-4 text-xs h-8 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-200" />
                Launch Document Designer
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="py-2.5 px-4">Title / Code</th>
                    <th className="py-2.5 px-4">Module</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Last Updated</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.slice(0, 5).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{r.title}</div>
                        <div className="font-mono text-[10px] text-slate-400">{r.code}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${getModuleBadgeColor(r.module)}`}
                        >
                          {r.module.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] text-slate-600">
                          {r.reportType === 'TABULAR' ? 'Data Grid' : 'Document Template'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : 'Recent'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (r.reportType === 'TABULAR') {
                              navigate(`/bi/reports?view=${r.id}`);
                            } else {
                              navigate(`/bi/designer/${r.id}`);
                            }
                          }}
                          className="h-7 text-xs text-primary hover:text-primary/80"
                        >
                          Edit in Studio
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
