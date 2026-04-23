import { Navigate, Route, Routes } from 'react-router-dom';

// SaaS console
import { SaasOwnerRoute } from '../modules/saas-owner/guards/SaasOwnerRoute';
import { SaaSOwnerLayout } from '../modules/saas-owner/layouts/SaaSOwnerLayout';
import { LoginPage as SaaSLoginPage } from '../modules/saas-owner/pages/LoginPage';
import { DashboardPage as SaaSDashboardPage } from '../modules/saas-owner/pages/DashboardPage';
import { CompaniesListPage } from '../modules/saas-owner/pages/CompaniesListPage';
import { CompanyDetailPage } from '../modules/saas-owner/pages/CompanyDetailPage';
import { SettingsPage as SaaSSettingsPage } from '../modules/saas-owner/pages/SettingsPage';
import { BillingPage as SaaSBillingPage } from '../modules/saas-owner/pages/BillingPage';

// Company ERP
import { CompanyRoute } from '../modules/auth/guards/CompanyRoute';
import { RoleRoute } from '../modules/auth/guards/RoleRoute';
import { LoginPage as CompanyLoginPage } from '../modules/auth/pages/LoginPage';
import { ProfilePage } from '../modules/auth/pages/ProfilePage';
import { UsersPage } from '../modules/auth/pages/UsersPage';
import { MainLayout } from '../layouts/MainLayout';
import { DashboardPage as CompanyDashboardPage } from '../modules/dashboard/pages/DashboardPage';
import { CompanyProfilePage } from '../modules/company/pages/CompanyProfilePage';
import { BranchesPage } from '../modules/branch/pages/BranchesPage';
import { ComingSoonPage } from '../components/ComingSoonPage';

// Phase 5 — Products & Inventory
import { ProductsListPage } from '../modules/product/pages/ProductsListPage';
import { SystemSetupPage } from '../modules/product/pages/SystemSetupPage';
import { WarehousesPage } from '../modules/inventory/pages/WarehousesPage';
import { StockTransfersPage } from '../modules/inventory/pages/StockTransfersPage';

// Phase 6 — Purchasing
import { VendorsPage } from '../modules/purchasing/pages/VendorsPage';
import { VendorDetailPage } from '../modules/purchasing/pages/VendorDetailPage';
import { PurchaseOrdersPage } from '../modules/purchasing/pages/PurchaseOrdersPage';
import { PurchaseOrderDetailPage } from '../modules/purchasing/pages/PurchaseOrderDetailPage';
import { PurchaseInvoicesPage } from '../modules/purchasing/pages/PurchaseInvoicesPage';
import { PurchaseInvoiceDetailPage } from '../modules/purchasing/pages/PurchaseInvoiceDetailPage';
import { PurchaseReturnsPage } from '../modules/purchasing/pages/PurchaseReturnsPage';

// Phase 7 — Manufacturing
import { BomPage } from '../modules/manufacturing/pages/BomPage';
import { WorkCentersPage } from '../modules/manufacturing/pages/WorkCentersPage';
import { ProductionOrdersPage } from '../modules/manufacturing/pages/ProductionOrdersPage';

// Phase 8 — Sales
import { CustomersPage } from '../modules/sales/pages/CustomersPage';
import { CustomerDetailPage } from '../modules/sales/pages/CustomerDetailPage';
import { QuotationsPage } from '../modules/sales/pages/QuotationsPage';
import { QuotationDetailPage } from '../modules/sales/pages/QuotationDetailPage';
import { SalesOrdersPage } from '../modules/sales/pages/SalesOrdersPage';
import { SalesOrderDetailPage } from '../modules/sales/pages/SalesOrderDetailPage';
import { SalesInvoicesPage } from '../modules/sales/pages/SalesInvoicesPage';
import { SalesInvoiceDetailPage } from '../modules/sales/pages/SalesInvoiceDetailPage';
import { SalesReturnsPage } from '../modules/sales/pages/SalesReturnsPage';

// Phase 10 — Employees
import { EmployeesPage } from '../modules/employee/pages/EmployeesPage';
import { EmployeeDetailPage } from '../modules/employee/pages/EmployeeDetailPage';

// Wave 7 — Payroll & HR
import { PayrollRunsPage } from '../modules/payroll/pages/PayrollRunsPage';
import { LeaveRequestsPage } from '../modules/payroll/pages/LeaveRequestsPage';
import { AttendancePage } from '../modules/payroll/pages/AttendancePage';

// Phase 9 — Financial Accounting
import { AccountingDashboardPage } from '../modules/accounting/pages/AccountingDashboardPage';
import { ChartOfAccountsPage } from '../modules/accounting/pages/ChartOfAccountsPage';
import { JournalEntriesPage } from '../modules/accounting/pages/JournalEntriesPage';
import { BankAccountsPage } from '../modules/accounting/pages/BankAccountsPage';
import { BankTransactionsPage } from '../modules/accounting/pages/BankTransactionsPage';
import { BankTransfersPage } from '../modules/accounting/pages/BankTransfersPage';
import { VendorPaymentsPage } from '../modules/accounting/pages/VendorPaymentsPage';
import { CustomerPaymentsPage } from '../modules/accounting/pages/CustomerPaymentsPage';
import { RevenuesPage } from '../modules/accounting/pages/RevenuesPage';
import { ExpensesPage } from '../modules/accounting/pages/ExpensesPage';
import { NotesPage } from '../modules/accounting/pages/NotesPage';
import { ReportsPage } from '../modules/accounting/pages/ReportsPage';
import { AccountingSetupPage } from '../modules/accounting/pages/AccountingSetupPage';
import { YearEndPage } from '../modules/accounting/pages/YearEndPage';
import { VatReturnPage } from '../modules/accounting/pages/VatReturnPage';
import { BudgetsPage } from '../modules/accounting/pages/BudgetsPage';
import { PrepaidExpensesPage } from '../modules/accounting/pages/PrepaidExpensesPage';
import { FixedAssetsPage } from '../modules/fixed-assets/pages/FixedAssetsPage';

// Wave 4 — Tier 2 Compliance
import { FxRevaluationPage } from '../modules/accounting/pages/FxRevaluationPage';
import { BankReconciliationPage } from '../modules/accounting/pages/BankReconciliationPage';
import { AgingReportPage } from '../modules/accounting/pages/AgingReportPage';
import { RecurringJournalsPage } from '../modules/accounting/pages/RecurringJournalsPage';

/**
 * Future modules scaffolded in the nav. Each phase replaces one
 * ComingSoonPage line with its real page (see the phase map in the spec).
 */
const FUTURE_ROUTES: Array<{ path: string; phase: string }> = [];

export const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/login" replace />} />

    {/* Public auth pages */}
    <Route path="/login" element={<CompanyLoginPage />} />
    <Route path="/saas/login" element={<SaaSLoginPage />} />

    {/* SaaS Owner console (token ability: saas:admin) */}
    <Route element={<SaasOwnerRoute />}>
      <Route path="/saas" element={<SaaSOwnerLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<SaaSDashboardPage />} />
        <Route path="companies" element={<CompaniesListPage />} />
        <Route path="companies/:id" element={<CompanyDetailPage />} />
        <Route path="billing" element={<SaaSBillingPage />} />
        <Route path="settings" element={<SaaSSettingsPage />} />
      </Route>
    </Route>

    {/* Company ERP (token ability: company:user) */}
    <Route element={<CompanyRoute />}>
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<CompanyDashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings/company" element={<CompanyProfilePage />} />
        <Route path="/settings/branches" element={<BranchesPage />} />

        {/* Phase 5 — Products & Inventory */}
        <Route path="/products/items" element={<ProductsListPage />} />
        <Route path="/products/categories" element={<SystemSetupPage />} />
        <Route path="/products/warehouses" element={<WarehousesPage />} />
        <Route path="/products/stock-transfers" element={<StockTransfersPage />} />
        <Route path="/products/setup" element={<SystemSetupPage />} />

        {/* Phase 6 — Purchasing */}
        <Route path="/purchasing/vendors" element={<VendorsPage />} />
        <Route path="/purchasing/vendors/:id" element={<VendorDetailPage />} />
        <Route path="/purchasing/orders" element={<PurchaseOrdersPage />} />
        <Route path="/purchasing/orders/:id" element={<PurchaseOrderDetailPage />} />
        <Route path="/purchasing/invoices" element={<PurchaseInvoicesPage />} />
        <Route path="/purchasing/invoices/:id" element={<PurchaseInvoiceDetailPage />} />
        <Route path="/purchasing/returns" element={<PurchaseReturnsPage />} />

        {/* Phase 7 — Manufacturing */}
        <Route path="/manufacturing/bom" element={<BomPage />} />
        <Route path="/manufacturing/work-centers" element={<WorkCentersPage />} />
        <Route path="/manufacturing/production" element={<ProductionOrdersPage />} />

        {/* Phase 8 — Sales */}
        <Route path="/sales/customers" element={<CustomersPage />} />
        <Route path="/sales/customers/:id" element={<CustomerDetailPage />} />
        <Route path="/sales/quotations" element={<QuotationsPage />} />
        <Route path="/sales/quotations/:id" element={<QuotationDetailPage />} />
        <Route path="/sales/orders" element={<SalesOrdersPage />} />
        <Route path="/sales/orders/:id" element={<SalesOrderDetailPage />} />
        <Route path="/sales/invoices" element={<SalesInvoicesPage />} />
        <Route path="/sales/invoices/:id" element={<SalesInvoiceDetailPage />} />
        <Route path="/sales/returns" element={<SalesReturnsPage />} />

        {/* Phase 9 — Financial Accounting */}
        <Route path="/accounting" element={<AccountingDashboardPage />} />
        <Route path="/accounting/chart-of-accounts" element={<ChartOfAccountsPage />} />
        <Route path="/accounting/journal-entries" element={<JournalEntriesPage />} />
        <Route path="/accounting/bank-accounts" element={<BankAccountsPage />} />
        <Route path="/accounting/bank-transactions" element={<BankTransactionsPage />} />
        <Route path="/accounting/bank-transfers" element={<BankTransfersPage />} />
        <Route path="/accounting/vendor-payments" element={<VendorPaymentsPage />} />
        <Route path="/accounting/customer-payments" element={<CustomerPaymentsPage />} />
        <Route path="/accounting/revenue" element={<RevenuesPage />} />
        <Route path="/accounting/expenses" element={<ExpensesPage />} />
        <Route path="/accounting/debit-notes" element={<NotesPage kind="debit" />} />
        <Route path="/accounting/credit-notes" element={<NotesPage kind="credit" />} />
        <Route path="/accounting/fixed-assets" element={<FixedAssetsPage />} />
        <Route path="/accounting/prepaid-expenses" element={<PrepaidExpensesPage />} />
        <Route path="/accounting/fx-revaluation" element={<FxRevaluationPage />} />
        <Route path="/accounting/bank-reconciliation" element={<BankReconciliationPage />} />
        <Route path="/accounting/aging" element={<AgingReportPage />} />
        <Route path="/accounting/recurring-journals" element={<RecurringJournalsPage />} />
        <Route path="/accounting/budgets" element={<BudgetsPage />} />
        <Route path="/accounting/vat-return" element={<VatReturnPage />} />
        <Route path="/accounting/year-end" element={<YearEndPage />} />
        <Route path="/accounting/reports" element={<ReportsPage />} />
        <Route path="/accounting/setup" element={<AccountingSetupPage />} />

        {/* Phase 10 — Employees (append-only) */}
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/employees/:id" element={<EmployeeDetailPage />} />

        {/* Wave 7 — Payroll & HR */}
        <Route path="/payroll/runs" element={<PayrollRunsPage />} />
        <Route path="/payroll/leaves" element={<LeaveRequestsPage />} />
        <Route path="/payroll/attendance" element={<AttendancePage />} />

        {/* Admin-only */}
        <Route element={<RoleRoute roles={['company_admin']} />}>
          <Route path="/settings/users" element={<UsersPage />} />
        </Route>

        {/* Future modules — will be replaced phase by phase */}
        {FUTURE_ROUTES.map(({ path, phase }) => (
          <Route key={path} path={path} element={<ComingSoonPage phase={phase} />} />
        ))}
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);
