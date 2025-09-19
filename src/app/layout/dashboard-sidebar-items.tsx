

'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarGroup,
  SidebarGroupLabel
} from '@/components/ui/sidebar';
import { Box, Calendar, LayoutDashboard, Briefcase, ShoppingCart, Home, Package, FileText, Landmark, Truck, CheckSquare, AlertTriangle, ClipboardList, Settings, ChevronsRight, CircleDollarSign, Heart, Wallet, User, ClipboardSignature, PenSquare, Building, Users as UsersIcon, ShieldCheck, DollarSign, FileSignature, ShoppingBag, Blocks, Database, Scale, BookOpen, Warehouse, Building2, Timer, Ruler, Receipt, Handshake, BarChart, Banknote } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useModules } from '@/context/modules-context';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight } from 'lucide-react';

export function DashboardSidebarItems() {
  const pathname = usePathname();
  const { isProjectManagementEnabled, isPurchaseModuleEnabled, isCrmEnabled, isPayrollEnabled, isUserManagementEnabled, isSalesModuleEnabled, isAccountingEnabled, isStoreEnabled } = useModules();
  
  const isAccountingOpen = pathname.startsWith('/accounting');

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={pathname === '/'}>
          <Link href="/">
            <Home />
            Home
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
      {isAccountingEnabled && (
         <SidebarMenuItem>
            <Collapsible defaultOpen={isAccountingOpen}>
              <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full justify-between pr-2">
                      <div className="flex items-center gap-2">
                          <Scale />
                          Accounting
                      </div>
                      <ChevronRight className={`h-4 w-4 transition-transform data-[state=open]:rotate-90`} />
                  </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/items')}>
                      <Link href="/accounting/purchases"><Package />Items</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/inventory')}>
                      <Link href="/store/dashboard"><Warehouse />Inventory</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/sales')}>
                      <Link href="/accounting/sales"><DollarSign />Sales</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/purchases')}>
                      <Link href="/accounting/purchases"><ShoppingCart />Purchases</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/payroll/daily-entry')}>
                      <Link href="/payroll/daily-entry"><Timer />Time Tracking</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/chart-of-accounts')}>
                      <Link href="/accounting/chart-of-accounts"><Landmark />Banking</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                    <SidebarMenuSubButton asChild isActive={pathname.startsWith('/accounting/reports')}>
                        <Link href="/accounting/reports"><BarChart />Reports</Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuItem>
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
         </SidebarMenuItem>
      )}

      {isCrmEnabled && (
         <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname.startsWith('/crm')}>
              <Link href="/crm/dashboard">
                <Heart />
                CRM
              </Link>
            </SidebarMenuButton>
         </SidebarMenuItem>
      )}

      {isProjectManagementEnabled && (
        <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname.startsWith('/project-management')}>
              <Link href="/project-management/dashboard">
                <Briefcase />
                Project Management
              </Link>
            </SidebarMenuButton>
         </SidebarMenuItem>
      )}

      <SidebarGroup className="mt-auto">
        <SidebarGroupLabel>APPS</SidebarGroupLabel>
        <SidebarGroupContent>
             {isPayrollEnabled && (
                <SidebarMenuItem>
                    <SidebarMenuButton asChild isActive={pathname.startsWith('/payroll')}>
                    <Link href="/payroll/dashboard">
                        <Wallet />
                        Payroll
                    </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            )}
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarMenu>
  );
}
