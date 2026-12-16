/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Dedicated Report Runner & Viewer Page
 * Displays generated document templates or tabular reports with print/export capabilities
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { biService, type BiReport } from '../services/bi-service';
import { TanStackReportViewer } from '../components/tanstack-report-viewer';
import { DocumentTemplateViewer } from '../components/document-template-viewer';

export default function BiViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<BiReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (id) {
      setLoading(true);
      biService
        .fetchReportById(id)
        .then((data) => {
          if (data) {
            setReport(data);
          } else {
            toast.error('Report not found');
            navigate('/bi/reports');
          }
        })
        .catch((err: any) => {
          toast.error(err?.message || 'Failed to open report');
          navigate('/bi/reports');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)] w-full">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Opening report...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return null;
  }

  if (report.reportType === 'TABULAR') {
    return (
      <div className="p-4 md:p-6 flex flex-col gap-4">
        <TanStackReportViewer
          initialReport={report}
          onSaved={() => {
            toast.success('Report saved');
          }}
          onClose={() => navigate('/bi/reports')}
        />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 flex flex-col gap-4">
      <DocumentTemplateViewer
        report={report}
        onClose={() => navigate('/bi/reports')}
      />
    </div>
  );
}
