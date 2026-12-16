/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — Visual Document Studio Designer Page
 * Dedicated full-screen studio for designing enterprise document templates,
 * letters, certificates, payslips, and vouchers
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { DocumentTemplateDesigner } from '../components/document-template-designer';
import { biService, type BiReport } from '../services/bi-service';

export default function BiDesignerPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [initialReport, setInitialReport] = useState<BiReport | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(params.id));
  const templateParam = searchParams.get('template');

  useEffect(() => {
    if (params.id) {
      setLoading(true);
      biService
        .fetchReportById(params.id)
        .then((report) => {
          if (report) {
            setInitialReport(report);
          } else {
            toast.error('Requested report not found');
          }
        })
        .catch((err: any) => {
          toast.error(err?.message || 'Failed to load report');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-120px)] w-full">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading document template studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-2 md:p-4 w-full h-[calc(100vh-70px)] flex flex-col">
      <DocumentTemplateDesigner
        initialReport={initialReport}
        initialTemplateId={templateParam}
        onSaved={(_savedReport) => {
          toast.success('Template saved successfully!');
        }}
        onClose={() => {
          navigate('/bi/reports');
        }}
      />
    </div>
  );
}
