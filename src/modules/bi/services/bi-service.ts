/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * MK Admin ERP — BI Reporting API Service
 * 100% Dynamic DB-driven schema discovery, query execution, and report management
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import api from '@/lib/api';

export interface LiveModule {
  key: string;
  name: string;
}

export interface LiveEntity {
  key: string;
  name: string;
  dbName: string;
  type: 'TABLE' | 'VIEW';
  module?: string;
  fieldsCount?: number;
}

export interface LiveField {
  name: string;
  key?: string;
  label?: string;
  type: string;
  isId?: boolean;
  isRelation?: boolean;
  target?: string;
  isNullable?: boolean;
}

export interface BiReport {
  id: string;
  code: string;
  title: string;
  name?: string;
  description?: string;
  module: string;
  reportType: 'TABULAR' | 'DOCUMENT_TEMPLATE';
  rawReportType?: string;
  primaryEntity: string;
  datasetKey?: string;
  joinedEntities?: any;
  selectedFields: string[];
  aggregations?: any;
  filters?: any;
  sorting?: any;
  groupBy?: string[];
  layoutConfig?: any;
  status?: string;
  isPublic: boolean;
  allowedRoles?: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface QueryExecutionResult {
  records: any[];
  total: number;
  aggregations?: Record<string, { sum?: number; avg?: number; count?: number; min?: any; max?: any }>;
  page?: number;
  pageSize?: number;
  executionTimeMs?: number;
}

export const biService = {
  /**
   * Fetch live modules introspected from navigation_items
   */
  async fetchLiveModules(): Promise<LiveModule[]> {
    const res = await api.get<any>('/bi/schema/modules');
    const items = res?.data ?? res?.modules ?? res;
    return Array.isArray(items) ? items : (items?.modules || items?.items || []);
  },

  /**
   * Fetch live entities (Prisma models & Postgres views)
   */
  async fetchLiveEntities(moduleCode?: string): Promise<LiveEntity[]> {
    const query = moduleCode && moduleCode !== 'all' ? `?module=${encodeURIComponent(moduleCode)}` : '';
    const res = await api.get<any>(`/bi/schema/entities${query}`);
    const items = res?.data ?? res?.entities ?? res;
    return Array.isArray(items) ? items : (items?.entities || items?.items || []);
  },

  /**
   * Fetch live fields and relational targets for an entity
   */
  async fetchLiveFields(entityName: string): Promise<LiveField[]> {
    const res = await api.get<any>(`/bi/schema/fields/${encodeURIComponent(entityName)}`);
    const items = res?.data ?? res?.fields ?? res;
    const rawList = Array.isArray(items) ? items : (items?.fields || items?.items || []);
    return rawList.map((f: any) => ({
      name: f.name || f.key,
      key: f.key || f.name,
      label: f.label || f.name || f.key,
      type: f.type || 'string',
      isId: Boolean(f.isId),
      isRelation: Boolean(f.isRelation),
    }));
  },

  /**
   * Execute dynamic ad-hoc query with filters, sorting, grouping, and aggregations
   */
  async executeLiveQuery(payload: {
    entity: string;
    select?: string[];
    where?: any;
    orderBy?: any;
    groupBy?: string[];
    aggregations?: any;
    page?: number;
    pageSize?: number;
  }): Promise<QueryExecutionResult> {
    const res = await api.post<any>('/bi/query/run', {
      entity: payload.entity,
      selectedFields: payload.select,
      filters: payload.where,
      sort: payload.orderBy,
      page: payload.page || 1,
      limit: payload.pageSize || 500,
      groupBy: payload.groupBy,
      aggregations: payload.aggregations,
    });
    const d = res?.data ?? res;
    return {
      records: d?.records || d?.rows || (Array.isArray(d) ? d : []),
      total: d?.total ?? d?.records?.length ?? d?.rows?.length ?? 0,
      aggregations: d?.aggregations || {},
      page: d?.page || 1,
      pageSize: d?.limit || payload.pageSize || 50,
    };
  },

  /**
   * Fetch saved BI reports filtered by module and type
   */
  async fetchReports(params?: { module?: string; reportType?: string; search?: string }): Promise<BiReport[]> {
    const searchParams = new URLSearchParams();
    if (params?.module && params.module !== 'all') searchParams.set('module', params.module);
    if (params?.reportType) searchParams.set('reportType', params.reportType);
    if (params?.search) searchParams.set('search', params.search);

    const qs = searchParams.toString();
    const res = await api.get<any>(`/bi/reports${qs ? `?${qs}` : ''}`);
    const items = res?.data ?? res?.items ?? res;
    return Array.isArray(items) ? items : (items?.items || []);
  },

  /**
   * Fetch single report definition by ID
   */
  async fetchReportById(id: string): Promise<BiReport> {
    const res = await api.get<any>(`/bi/reports/${id}`);
    return res?.data?.report ?? res?.data ?? res;
  },

  /**
   * Create or update a report template
   */
  async saveReport(data: Partial<BiReport>): Promise<BiReport> {
    const payload = {
      ...data,
      name: data.title || data.name,
      datasetKey: data.primaryEntity || data.datasetKey,
    };
    if (data.id) {
      const res = await api.put<any>(`/bi/reports/${data.id}`, payload);
      return res?.data?.report ?? res?.data ?? res;
    } else {
      const res = await api.post<any>('/bi/reports', payload);
      return res?.data?.report ?? res?.data ?? res;
    }
  },

  /**
   * Delete report
   */
  async deleteReport(id: string): Promise<void> {
    await api.delete(`/bi/reports/${id}`);
  },

  /**
   * Execute report by ID with saved query and layout configuration
   */
  async executeReportById(id: string, overrides?: any): Promise<any> {
    const res = await api.post<any>(`/bi/reports/${id}/execute`, overrides || {});
    return res?.data ?? res;
  },
};
