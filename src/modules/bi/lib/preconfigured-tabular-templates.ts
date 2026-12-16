/**
 * MK Admin ERP — Preconfigured Tabular Report Templates Catalog
 * Production-ready enterprise tabular data grid templates across all ERP modules:
 * 1. Human Resources (Employee Master Roster, Department Headcount, Promotions & Actions Register)
 * 2. Payroll & Compensation (Payroll Register, Statutory Tax & Pension Ledger, Bank Disbursement Schedule)
 * 3. Finance & Treasury (Payment Vouchers Journal, Petty Cash Expenses, General Ledger Entries)
 * 4. Procurement & Inventory (Purchase Orders Register, Goods Receiving Notes / GRN Log, Supplier Directory)
 * 5. Insurance & Healthcare (Group Medical Policy Ledger, Coverage Plan & Claims Register)
 * 6. System Administration (User Accounts & Maker-Checker Audit Roster)
 * Meku Trading PLC — Addis Ababa, Ethiopia
 */

import type { BiReport } from '../services/bi-service';

export interface PreconfiguredTabularTemplate {
  id: string;
  code: string;
  title: string;
  description: string;
  module: 'hr' | 'payroll' | 'finance' | 'procurement' | 'insurance' | 'system';
  moduleName: string;
  category: string;
  primaryEntity: string;
  reportType: 'TABULAR';
  selectedFields: string[];
  sorting?: { id: string; desc: boolean }[];
  groupBy?: string[];
  aggregations?: { field: string; func: 'sum' | 'avg' | 'count' | 'min' | 'max' }[];
  tags: string[];
  badgeColor: string;
}

export const PRECONFIGURED_TABULAR_TEMPLATES: PreconfiguredTabularTemplate[] = [
  // =========================================================================
  // 1. HUMAN RESOURCES (HR)
  // =========================================================================
  {
    id: 'tab_hr_01_master_roster',
    code: 'HR-TAB-01',
    title: 'Employee Master Roster & Demographic Directory',
    description:
      'Comprehensive active personnel directory with Amharic names, job titles, department, branch, employment type, and contact details.',
    module: 'hr',
    moduleName: 'Human Resources',
    category: 'Personnel Records',
    primaryEntity: 'employees',
    reportType: 'TABULAR',
    selectedFields: [
      'employeeCode',
      'fullName',
      'fullNameAm',
      'department',
      'branch',
      'jobTitle',
      'employmentType',
      'joinDate',
      'phone',
      'email',
      'status',
    ],
    sorting: [
      { id: 'department', desc: false },
      { id: 'employeeCode', desc: false },
    ],
    groupBy: ['department'],
    tags: ['HR', 'Roster', 'Employees', 'Directory', 'Maker-Checker'],
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'tab_hr_02_department_headcount',
    code: 'HR-TAB-02',
    title: 'Department & Branch Headcount Distribution',
    description:
      'Organizational structural report tracking active employee counts, approved positions, and branch allocation across Meku Trading.',
    module: 'hr',
    moduleName: 'Human Resources',
    category: 'Organizational Analytics',
    primaryEntity: 'departments',
    reportType: 'TABULAR',
    selectedFields: [
      'code',
      'name',
      'manager',
      'branch',
      'totalStaff',
      'activeStaff',
      'maleCount',
      'femaleCount',
      'status',
    ],
    sorting: [{ id: 'branch', desc: false }],
    groupBy: ['branch'],
    aggregations: [{ field: 'totalStaff', func: 'sum' }],
    tags: ['Headcount', 'Departments', 'Branches', 'Org Chart'],
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'tab_hr_03_promotions_increments',
    code: 'HR-TAB-03',
    title: 'HR Actions, Promotions & Salary Increments Log',
    description:
      'Two-person Maker-Checker audit log of all personnel promotions, transfers, salary increments, terminations, and reinstatements.',
    module: 'hr',
    moduleName: 'Human Resources',
    category: 'HR Audit & Actions',
    primaryEntity: 'hr_actions',
    reportType: 'TABULAR',
    selectedFields: [
      'referenceNumber',
      'employeeCode',
      'employeeName',
      'actionType',
      'previousGrade',
      'newGrade',
      'effectiveDate',
      'makerUser',
      'checkerUser',
      'status',
    ],
    sorting: [{ id: 'effectiveDate', desc: true }],
    groupBy: ['actionType'],
    tags: ['Promotions', 'Maker-Checker', 'Audit', 'Increments'],
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },

  // =========================================================================
  // 2. PAYROLL & COMPENSATION
  // =========================================================================
  {
    id: 'tab_pay_01_monthly_register',
    code: 'PAY-TAB-01',
    title: 'Monthly Payroll Compensation Register & Net Pay',
    description:
      'Complete fiscal period salary register with basic earnings, taxable allowances, income tax deductions, pension, and net disbursements.',
    module: 'payroll',
    moduleName: 'Payroll & Compensation',
    category: 'Salary Registers',
    primaryEntity: 'payroll_entries',
    reportType: 'TABULAR',
    selectedFields: [
      'employeeCode',
      'fullName',
      'department',
      'basicSalary',
      'transportAllowance',
      'housingAllowance',
      'grossEarnings',
      'taxableIncome',
      'incomeTax',
      'employeePension7',
      'totalDeductions',
      'netSalary',
    ],
    sorting: [{ id: 'department', desc: false }],
    groupBy: ['department'],
    aggregations: [
      { field: 'basicSalary', func: 'sum' },
      { field: 'grossEarnings', func: 'sum' },
      { field: 'incomeTax', func: 'sum' },
      { field: 'employeePension7', func: 'sum' },
      { field: 'netSalary', func: 'sum' },
    ],
    tags: ['Payroll', 'Net Pay', 'Gross Earnings', 'Deductions', 'ETB'],
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'tab_pay_02_statutory_tax_pension',
    code: 'PAY-TAB-02',
    title: 'Ethiopian Statutory Tax (Proc 979/2016) & Pension Ledger',
    description:
      'Official tax compliance breakdown per Ethiopian Proclamation 979/2016 progressive tax brackets and 7% + 11% pension contributions.',
    module: 'payroll',
    moduleName: 'Payroll & Compensation',
    category: 'Statutory Compliance',
    primaryEntity: 'payroll_statutory',
    reportType: 'TABULAR',
    selectedFields: [
      'employeeCode',
      'fullName',
      'tinNumber',
      'grossSalary',
      'taxBracketRate',
      'statutoryTax',
      'employeePension7',
      'employerPension11',
      'totalPension18',
      'costSharingDeduction',
    ],
    sorting: [{ id: 'grossSalary', desc: true }],
    aggregations: [
      { field: 'statutoryTax', func: 'sum' },
      { field: 'employeePension7', func: 'sum' },
      { field: 'employerPension11', func: 'sum' },
      { field: 'totalPension18', func: 'sum' },
    ],
    tags: ['Tax', 'Proc 979/2016', 'Pension', 'TIN', 'Compliance'],
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'tab_pay_03_bank_disbursement_schedule',
    code: 'PAY-TAB-03',
    title: 'Commercial Bank Transfer & Salary Disbursement Schedule',
    description:
      'Electronic funds transfer schedule grouped by commercial banks (CBE, Awash, Dashen, etc.) with account numbers and net amounts.',
    module: 'payroll',
    moduleName: 'Payroll & Compensation',
    category: 'Disbursements',
    primaryEntity: 'bank_disbursements',
    reportType: 'TABULAR',
    selectedFields: [
      'employeeCode',
      'beneficiaryName',
      'bankName',
      'bankBranch',
      'accountNumber',
      'netDisbursement',
      'paymentReference',
      'disbursementStatus',
    ],
    sorting: [{ id: 'bankName', desc: false }],
    groupBy: ['bankName'],
    aggregations: [{ field: 'netDisbursement', func: 'sum' }],
    tags: ['Bank Transfer', 'CBE', 'Awash', 'Disbursement', 'EFT'],
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },

  // =========================================================================
  // 3. FINANCE & TREASURY
  // =========================================================================
  {
    id: 'tab_fin_01_payment_vouchers',
    code: 'FIN-TAB-01',
    title: 'Payment Vouchers & Cash Disbursement Journal',
    description:
      'Treasury register of all issued payment vouchers, beneficiary payees, general ledger accounts, Ethiopian Birr amounts, and approvals.',
    module: 'finance',
    moduleName: 'Finance & Treasury',
    category: 'Cash & Vouchers',
    primaryEntity: 'payment_vouchers',
    reportType: 'TABULAR',
    selectedFields: [
      'voucherNumber',
      'voucherDate',
      'payeeName',
      'accountCode',
      'description',
      'amountETB',
      'chequeNumber',
      'preparedBy',
      'approvedBy',
      'paymentStatus',
    ],
    sorting: [{ id: 'voucherDate', desc: true }],
    groupBy: ['paymentStatus'],
    aggregations: [{ field: 'amountETB', func: 'sum' }],
    tags: ['Finance', 'Vouchers', 'Disbursement', 'Cheque', 'ETB'],
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'tab_fin_02_petty_cash_expenses',
    code: 'FIN-TAB-02',
    title: 'Petty Cash Float Reconciliation & Expense Ledger',
    description:
      'Daily float expenditure log categorized by office supplies, local travel, utilities, and emergency administrative items.',
    module: 'finance',
    moduleName: 'Finance & Treasury',
    category: 'Petty Cash',
    primaryEntity: 'petty_cash',
    reportType: 'TABULAR',
    selectedFields: [
      'receiptNumber',
      'expenseDate',
      'custodian',
      'category',
      'justification',
      'amount',
      'receiptAttached',
      'reimbursed',
    ],
    sorting: [{ id: 'expenseDate', desc: true }],
    groupBy: ['category'],
    aggregations: [{ field: 'amount', func: 'sum' }],
    tags: ['Petty Cash', 'Reconciliation', 'Expenses', 'Float'],
    badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
  },

  // =========================================================================
  // 4. PROCUREMENT & SUPPLY CHAIN
  // =========================================================================
  {
    id: 'tab_proc_01_purchase_orders',
    code: 'PROC-TAB-01',
    title: 'Purchase Orders & Supplier Procurement Registry',
    description:
      'Active commercial purchase orders tracked by vendor, TIN, requestor department, ETB value, payment terms, and delivery milestones.',
    module: 'procurement',
    moduleName: 'Procurement & Supply Chain',
    category: 'Purchase Orders',
    primaryEntity: 'purchase_orders',
    reportType: 'TABULAR',
    selectedFields: [
      'poNumber',
      'poDate',
      'supplierName',
      'tinNumber',
      'department',
      'totalAmountETB',
      'paymentTerms',
      'deliveryDeadline',
      'approvalStatus',
    ],
    sorting: [{ id: 'poDate', desc: true }],
    groupBy: ['approvalStatus'],
    aggregations: [{ field: 'totalAmountETB', func: 'sum' }],
    tags: ['Procurement', 'PO', 'Suppliers', 'Contracts', 'TIN'],
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    id: 'tab_proc_02_grn_inventory_log',
    code: 'PROC-TAB-02',
    title: 'Goods Receiving Notes (GRN) & Store Receipt Log',
    description:
      'Warehouse receipt journal logging inspected deliveries, store keeper receipts, discrepancy flags, and inventory updates.',
    module: 'procurement',
    moduleName: 'Procurement & Supply Chain',
    category: 'Warehouse & GRN',
    primaryEntity: 'goods_receiving_notes',
    reportType: 'TABULAR',
    selectedFields: [
      'grnNumber',
      'receivedDate',
      'poNumber',
      'supplier',
      'itemCount',
      'warehouseLocation',
      'inspectedBy',
      'receivingStatus',
    ],
    sorting: [{ id: 'receivedDate', desc: true }],
    groupBy: ['warehouseLocation'],
    tags: ['GRN', 'Warehouse', 'Inventory', 'Receiving', 'Inspection'],
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },

  // =========================================================================
  // 5. INSURANCE & HEALTHCARE
  // =========================================================================
  {
    id: 'tab_ins_01_medical_policy_ledger',
    code: 'INS-TAB-01',
    title: 'Group Medical & Accident Policy Coverage Roster',
    description:
      'Enrollment register of employees and eligible dependents covered under the corporate emergency medical and hospitalization policy.',
    module: 'insurance',
    moduleName: 'Insurance & Healthcare',
    category: 'Policy Management',
    primaryEntity: 'insurance_policies',
    reportType: 'TABULAR',
    selectedFields: [
      'policyNumber',
      'employeeCode',
      'insuredMember',
      'relationship',
      'coveragePlan',
      'annualPremiumETB',
      'validFrom',
      'validTo',
      'claimStatus',
    ],
    sorting: [{ id: 'validTo', desc: false }],
    groupBy: ['coveragePlan'],
    aggregations: [{ field: 'annualPremiumETB', func: 'sum' }],
    tags: ['Insurance', 'Medical', 'Coverage', 'Policy', 'Dependents'],
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },

  // =========================================================================
  // 6. SYSTEM ADMINISTRATION
  // =========================================================================
  {
    id: 'tab_sys_01_user_audit',
    code: 'SYS-TAB-01',
    title: 'User Accounts, Roles & Maker-Checker Security Audit',
    description:
      'System-wide user privilege matrix displaying assigned ERP roles, maker/checker delegation, last active session, and account status.',
    module: 'system',
    moduleName: 'System Administration',
    category: 'Access Control',
    primaryEntity: 'users',
    reportType: 'TABULAR',
    selectedFields: [
      'username',
      'fullName',
      'email',
      'roles',
      'department',
      'lastLogin',
      'isActive',
      'makerCheckerRole',
    ],
    sorting: [{ id: 'lastLogin', desc: true }],
    groupBy: ['department'],
    tags: ['Security', 'Users', 'Roles', 'Maker-Checker', 'Audit'],
    badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
  },
];

/**
 * Helper to convert a PreconfiguredTabularTemplate into a BiReport model
 * for direct execution in the TanStackReportViewer.
 */
export function convertTabularTemplateToReport(
  template: PreconfiguredTabularTemplate
): BiReport {
  return {
    id: template.id,
    title: template.title,
    code: template.code,
    description: template.description,
    module: template.module,
    primaryEntity: template.primaryEntity,
    reportType: 'TABULAR',
    selectedFields: template.selectedFields,
    sorting: template.sorting,
    groupBy: template.groupBy,
    aggregations: template.aggregations,
    isPublic: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getTabularTemplateById(
  id: string
): PreconfiguredTabularTemplate | undefined {
  return PRECONFIGURED_TABULAR_TEMPLATES.find((t) => t.id === id);
}
