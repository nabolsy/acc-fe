import {
  Boxes,
  Building2,
  Calculator,
  Factory,
  LayoutDashboard,
  Package,
  Settings as SettingsIcon,
  ShoppingCart,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../modules/auth/types';

export interface NavLeaf {
  label: string; // i18n key
  to: string;
  requireRoles?: UserRole[];
}

export interface NavGroup {
  label: string; // i18n key
  icon: LucideIcon;
  to?: string;
  children?: NavLeaf[];
  requireRoles?: UserRole[];
}

/**
 * Full ERP navigation. Leaves pointing at routes that aren't built yet land
 * on ComingSoonPage, so the sidebar already reflects the shipped architecture.
 */
export const NAV: NavGroup[] = [
  { label: 'erp.nav.dashboard', to: '/dashboard', icon: LayoutDashboard },

  {
    label: 'erp.nav.products',
    icon: Package,
    children: [
      { label: 'erp.nav.items', to: '/products/items' },
      { label: 'erp.nav.categories', to: '/products/categories' },
      { label: 'erp.nav.warehouses', to: '/products/warehouses' },
      { label: 'erp.nav.stock_transfers', to: '/products/stock-transfers' },
      { label: 'erp.nav.products_setup', to: '/products/setup' },
    ],
  },

  {
    label: 'erp.nav.purchasing',
    icon: ShoppingCart,
    children: [
      { label: 'erp.nav.purchase_orders', to: '/purchasing/orders' },
      { label: 'erp.nav.purchase_invoices', to: '/purchasing/invoices' },
      { label: 'erp.nav.purchase_returns', to: '/purchasing/returns' },
      { label: 'erp.nav.vendors', to: '/purchasing/vendors' },
    ],
  },

  {
    label: 'erp.nav.manufacturing',
    icon: Factory,
    children: [
      { label: 'erp.nav.bom', to: '/manufacturing/bom' },
      { label: 'erp.nav.production_orders', to: '/manufacturing/production' },
      { label: 'erp.nav.work_centers', to: '/manufacturing/work-centers' },
    ],
  },

  {
    label: 'erp.nav.sales',
    icon: TrendingUp,
    children: [
      { label: 'erp.nav.quotations', to: '/sales/quotations' },
      { label: 'erp.nav.sales_orders', to: '/sales/orders' },
      { label: 'erp.nav.sales_invoices', to: '/sales/invoices' },
      { label: 'erp.nav.sales_returns', to: '/sales/returns' },
      { label: 'erp.nav.customers', to: '/sales/customers' },
    ],
  },

  {
    label: 'erp.nav.accounting',
    icon: Calculator,
    children: [
      { label: 'erp.nav.accounting_dashboard', to: '/accounting' },
      { label: 'erp.nav.chart_of_accounts', to: '/accounting/chart-of-accounts' },
      { label: 'erp.nav.journal_entries', to: '/accounting/journal-entries' },
      { label: 'erp.nav.bank_accounts', to: '/accounting/bank-accounts' },
      { label: 'erp.nav.bank_transactions', to: '/accounting/bank-transactions' },
      { label: 'erp.nav.bank_transfers', to: '/accounting/bank-transfers' },
      { label: 'erp.nav.vendor_payments', to: '/accounting/vendor-payments' },
      { label: 'erp.nav.customer_payments', to: '/accounting/customer-payments' },
      { label: 'erp.nav.revenue', to: '/accounting/revenue' },
      { label: 'erp.nav.expenses', to: '/accounting/expenses' },
      { label: 'erp.nav.debit_notes', to: '/accounting/debit-notes' },
      { label: 'erp.nav.credit_notes', to: '/accounting/credit-notes' },
      { label: 'erp.nav.fixed_assets', to: '/accounting/fixed-assets' },
      { label: 'erp.nav.prepaid_expenses', to: '/accounting/prepaid-expenses' },
      { label: 'erp.nav.budgets', to: '/accounting/budgets' },
      { label: 'erp.nav.vat_return', to: '/accounting/vat-return' },
      { label: 'erp.nav.year_end', to: '/accounting/year-end' },
      { label: 'erp.nav.aging', to: '/accounting/aging' },
      { label: 'erp.nav.bank_reconciliation', to: '/accounting/bank-reconciliation' },
      { label: 'erp.nav.fx_revaluation', to: '/accounting/fx-revaluation' },
      { label: 'erp.nav.recurring_journals', to: '/accounting/recurring-journals' },
      { label: 'erp.nav.reports', to: '/accounting/reports' },
      { label: 'erp.nav.accounting_setup', to: '/accounting/setup' },
    ],
  },

  {
    label: 'erp.nav.hr',
    icon: Users,
    children: [
      { label: 'erp.nav.employees', to: '/employees' },
      { label: 'erp.nav.payroll', to: '/payroll/runs' },
      { label: 'erp.nav.leaves', to: '/payroll/leaves' },
      { label: 'erp.nav.attendance', to: '/payroll/attendance' },
    ],
  },

  {
    label: 'erp.nav.settings',
    icon: SettingsIcon,
    children: [
      { label: 'erp.nav.company', to: '/settings/company' },
      { label: 'erp.nav.branches', to: '/settings/branches' },
      { label: 'erp.nav.users', to: '/settings/users', requireRoles: ['company_admin'] },
    ],
  },

  { label: 'erp.nav.profile', to: '/profile', icon: UserCog },
];

// Extracted so ComingSoonPage / breadcrumbs can reuse the icon set.
export const MODULE_ICONS = {
  products: Package,
  inventory: Boxes,
  purchasing: ShoppingCart,
  manufacturing: Factory,
  sales: TrendingUp,
  accounting: Calculator,
  employees: Users,
  company: Building2,
  settings: SettingsIcon,
};
