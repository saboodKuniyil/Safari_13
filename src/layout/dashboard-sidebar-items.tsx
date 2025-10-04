
'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar';
import { Box, Calendar, LayoutDashboard, Briefcase, ShoppingCart, Home, Package, FileText, Landmark, Truck, CheckSquare, AlertTriangle, ClipboardList, Settings, ChevronsRight, CircleDollarSign, Heart, Wallet, User, ClipboardSignature, PenSquare, Building, Users as UsersIcon, ShieldCheck, DollarSign, FileSignature, ShoppingBag, Blocks, Database, Scale, BookOpen, Warehouse, Building2, Timer, Ruler, Receipt, Handshake, BarChart, Banknote } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useModules } from '@/context/modules-context';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';

export function DashboardSidebarItems() {
  const pathname = usePathname();
  const { isProjectManagementEnabled, isPurchaseModuleEnabled, isCrmEnabled, isPayrollEnabled, isUserManagementEnabled, isSalesModuleEnabled, isAccountingEnabled, isStoreEnabled, isReportsEnabled } = useModules();
  
  const isCrmOpen = pathname.startsWith('/crm');
  const isSalesOpen = pathname.startsWith('/sales');
  const isProjectManagementOpen = pathname.startsWith('/project-management');
  const isPurchaseOpen = pathname.startsWith('/purchase');
  const isPayrollOpen = pathname.startsWith('/payroll');
  const isAccountingOpen = pathname.startsWith('/accounting') && !pathname.startsWith('/accounting/reports');
  const isStoreOpen = pathname.startsWith('/store');
  const isSettingsOpen = pathname.startsWith('/settings') || pathname.startsWith('/modules');
  const isUserManagementOpen = pathname.startsWith('/settings/user-management');
  const isPreferencesOpen = pathname.startsWith('/settings/preferences');
  const isReportsOpen = pathname.startsWith('/accounting/reports');

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname === '/'}>
          <Link href="/">
            <LayoutDashboard />
            Dashboard
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
      {isAccountingEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isAccountingOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <Scale />
                          Accounting
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/dashboard'}>
                      <Link href="/accounting/dashboard"><Home />Dashboard</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/sales'}>
                      <Link href="/accounting/sales"><DollarSign />Sales</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/purchases'}>
                      <Link href="/accounting/purchases"><ShoppingCart />Purchases</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/expenses'}>
                      <Link href="/accounting/expenses"><DollarSign />Expenses</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/assets'}>
                      <Link href="/accounting/assets"><Landmark />Assets</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/chart-of-accounts'}>
                      <Link href="/accounting/chart-of-accounts"><ClipboardList />Chart of Accounts</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/accounting/journals'}>
                      <Link href="/accounting/journals"><BookOpen />Manual Journals</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isReportsEnabled && (
         <SidebarMenuItem>
             <Collapsible defaultOpen={isReportsOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <BarChart />
                          Reports
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/profit-and-loss'}>
                            <Link href="/accounting/reports/profit-and-loss">Profit and Loss</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/balance-sheet'}>
                            <Link href="/accounting/reports/balance-sheet">Balance Sheet</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/trial-balance'}>
                            <Link href="/accounting/reports/trial-balance">Trial Balance</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/journal'}>
                            <Link href="/accounting/reports/journal">Journal Report</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/project-summary'}>
                            <Link href="/accounting/reports/project-summary">Project Summary</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/sales-summary'}>
                            <Link href="/accounting/reports/sales-summary">Sales Summary</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/purchase-summary'}>
                            <Link href="/accounting/reports/purchase-summary">Purchase Summary</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/account-ledger'}>
                            <Link href="/accounting/reports/account-ledger">Account Ledger</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/customer-ledger'}>
                            <Link href="/accounting/reports/customer-ledger">Customer Ledger</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                     <SidebarMenuItem>
                        <SidebarMenuSubButton asChild isActive={pathname === '/accounting/reports/vendor-ledger'}>
                            <Link href="/accounting/reports/vendor-ledger">Vendor Ledger</Link>
                        </SidebarMenuSubButton>
                    </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isCrmEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isCrmOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <Heart />
                          CRM
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/crm/dashboard'}>
                      <Link href="/crm/dashboard">
                        <LayoutDashboard />
                        Dashboard
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/crm/calendar'}>
                      <Link href="/crm/calendar">
                        <Calendar />
                        Calendar
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/crm/customers')}>
                      <Link href="/crm/customers">
                        <UsersIcon />
                        Customers
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isSalesModuleEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isSalesOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <DollarSign />
                          Sales
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/sales/dashboard'}>
                      <Link href="/sales/dashboard"><Home />Dashboard</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/sales/customers'}>
                      <Link href="/sales/customers"><UsersIcon />Customers</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/sales/estimations')}>
                      <Link href="/sales/estimations"><FileSignature />Estimations</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/sales/quotations')}>
                      <Link href="/sales/quotations"><ClipboardList />Quotations</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/sales/sales-orders'}>
                      <Link href="/sales/sales-orders"><ShoppingBag />Sales Orders</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/sales/invoices'}>
                      <Link href="/sales/invoices"><FileText />Invoices</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/sales/receipts')}>
                      <Link href="/sales/receipts"><Receipt />Receive Payment</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isProjectManagementEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isProjectManagementOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <Briefcase />
                          Project Management
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/project-management/dashboard'}>
                      <Link href="/project-management/dashboard"><Home />Dashboard</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/project-management/projects')}>
                      <Link href="/project-management/projects"><Briefcase />Projects</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/project-management/tasks')}>
                      <Link href="/project-management/tasks"><CheckSquare />Tasks</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/project-management/issues')}>
                      <Link href="/project-management/issues"><AlertTriangle />Issues</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isStoreEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isStoreOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <Warehouse />
                          Store
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/store/despatches'}>
                      <Link href="/store/despatches"><Truck />Despatches</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isPurchaseModuleEnabled && (
        <SidebarMenuItem>
          <Collapsible defaultOpen={isPurchaseOpen}>
            <CollapsibleTrigger asChild>
                <SidebarMenuButton className="w-full justify-between">
                    <div className="flex items-center gap-2">
                        <ShoppingCart />
                        Purchase
                    </div>
                    <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname === '/purchase/dashboard'}>
                    <Link href="/purchase/dashboard"><Home />Dashboard</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname.startsWith('/purchase/products')}>
                    <Link href="/purchase/products"><Package />Products</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
                 <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname === '/purchase/vendors'}>
                    <Link href="/purchase/vendors"><UsersIcon />Vendors</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname === '/purchase/orders'}>
                    <Link href="/purchase/orders"><Truck />Purchase Order</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname === '/purchase/bills'}>
                    <Link href="/purchase/bills"><FileText />Bills</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuSubButton asChild isActive={pathname === '/purchase/payment'}>
                    <Link href="/purchase/payment"><Landmark />Payment</Link>
                  </SidebarMenuSubButton>
                </SidebarMenuItem>
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </SidebarMenuItem>
      )}

      {isPayrollEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isPayrollOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between">
                      <div className="flex items-center gap-2">
                          <Wallet />
                          Payroll
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/payroll/dashboard'}>
                      <Link href="/payroll/dashboard"><Home />Dashboard</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/payroll/employees'}>
                      <Link href="/payroll/employees"><User />Employees</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/payroll/positions'}>
                      <Link href="/payroll/positions"><ClipboardSignature />Positions</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/payroll/daily-entry'}>
                      <Link href="/payroll/daily-entry"><PenSquare />Daily Entry</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname === '/payroll/monthly-salary'}>
                      <Link href="/payroll/monthly-salary"><Banknote />Monthly Salary</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

       <SidebarMenuItem>
            <Collapsible defaultOpen={isSettingsOpen}>
                <CollapsibleTrigger asChild>
                    <SidebarMenuButton className="w-full justify-between">
                        <div className="flex items-center gap-2">
                            <Settings />
                            Settings
                        </div>
                        <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                    </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <SidebarMenuSub>
                         <SidebarMenuItem>
                            <SidebarMenuSubButton asChild isActive={pathname === '/modules'}>
                            <Link href="/modules">
                                <Box />
                                Modules
                            </Link>
                            </SidebarMenuSubButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuSubButton asChild isActive={pathname.startsWith('/settings/profile')}>
                                <Link href="/settings/profile">
                                    <Building />
                                    Profile
                                </Link>
                            </SidebarMenuSubButton>
                        </SidebarMenuItem>
                        {isUserManagementEnabled && (
                          <SidebarMenuItem>
                             <Collapsible defaultOpen={isUserManagementOpen}>
                                <CollapsibleTrigger asChild>
                                    <SidebarMenuSubButton className="w-full justify-between">
                                        <div className="flex items-center gap-2">
                                            <UsersIcon />
                                            User Management
                                        </div>
                                        <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                                    </SidebarMenuSubButton>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <SidebarMenuSub>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname.startsWith('/settings/user-management') && !pathname.includes('/roles')}>
                                                <Link href="/settings/user-management"><UsersIcon />Users</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname.startsWith('/settings/user-management/roles')}>
                                                <Link href="/settings/user-management/roles"><ShieldCheck />Roles & Permissions</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                    </SidebarMenuSub>
                                </CollapsibleContent>
                            </Collapsible>
                          </SidebarMenuItem>
                        )}
                         <SidebarMenuItem>
                            <SidebarMenuSubButton asChild isActive={pathname.startsWith('/settings/backup')}>
                                <Link href="/settings/backup">
                                    <Database />
                                    Backup & Restore
                                </Link>
                            </SidebarMenuSubButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <Collapsible defaultOpen={isPreferencesOpen}>
                                <CollapsibleTrigger asChild>
                                    <SidebarMenuSubButton className="w-full justify-between">
                                        <div className="flex items-center gap-2">
                                            <ChevronsRight />
                                            Preferences
                                        </div>
                                        <ChevronDown className={`h-4 w-4 transition-transform data-[state=open]:rotate-180`} />
                                    </SidebarMenuSubButton>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <SidebarMenuSub>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/dashboard'}>
                                                <Link href="/settings/preferences/dashboard"><LayoutDashboard />Dashboard</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/currency'}>
                                                <Link href="/settings/preferences/currency"><CircleDollarSign />Currency</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                         <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/department'}>
                                                <Link href="/settings/preferences/department"><Building2 />Department</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/product'}>
                                                <Link href="/settings/preferences/product"><Blocks />Product</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname.startsWith('/settings/preferences/project-management')}>
                                                <Link href="/settings/preferences/project-management"><Briefcase />Project Management</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                         <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/accounting'}>
                                                <Link href="/settings/preferences/accounting"><Scale />Accounting</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/units'}>
                                                <Link href="/settings/preferences/units"><Ruler />Units</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/quotation'}>
                                                <Link href="/settings/preferences/quotation"><ClipboardList />Quotation</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                        <SidebarMenuItem>
                                            <SidebarMenuSubButton asChild isActive={pathname === '/settings/preferences/work-hours'}>
                                                <Link href="/settings/preferences/work-hours"><Timer />Work & Leave</Link>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuItem>
                                    </SidebarMenuSub>
                                </CollapsibleContent>
                            </Collapsible>
                        </SidebarMenuItem>
                    </SidebarMenuSub>
                </CollapsibleContent>
            </Collapsible>
       </SidebarMenuItem>
    </SidebarMenu>
  );
}
