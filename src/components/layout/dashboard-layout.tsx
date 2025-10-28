
'use client';

import * as React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { LogOut, Settings, Dot, Menu, PlusCircle, User, Package, Building as VendorIcon, UserPlus } from 'lucide-react';
import { DashboardSidebarItems } from '@/layout/dashboard-sidebar-items';
import Image from 'next/image';
import Link from 'next/link';
import { AddProductDialog } from '../products/add-product-dialog';
import { AddVendorDialog } from '../purchase/add-vendor-dialog';
import { AddCustomerDialog } from '../crm/add-customer-dialog';
import { AddEmployeeDialog } from '../payroll/add-employee-dialog';
import { getDepartments, getPositions, getWorkHoursPreferences } from '@/lib/db';
import type { Department, Position, WorkHoursSettings } from '@/lib/db';

export function DashboardLayout({ children, companyProfile, ...props }: { children: React.ReactNode, companyProfile: any, suppressHydrationWarning?: boolean }) {
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);
  const [isAddVendorOpen, setIsAddVendorOpen] = React.useState(false);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = React.useState(false);
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = React.useState(false);

  const [payrollData, setPayrollData] = React.useState<{
    departments: Department[],
    positions: Position[],
    workSchedules: WorkHoursSettings[]
  } | null>(null);

  const onAddEmployeeClick = async () => {
    if (!payrollData) {
      const [departments, positions, workSchedules] = await Promise.all([
        getDepartments(),
        getPositions(),
        getWorkHoursPreferences()
      ]);
      setPayrollData({ departments, positions, workSchedules });
    }
    setIsAddEmployeeOpen(true);
  }

  return (
    <SidebarProvider {...props}>
      <Sidebar>
        <SidebarHeader className='p-4'>
            <div className="flex items-center justify-center gap-2">
                 {companyProfile?.logoUrl && <Image src={companyProfile.logoUrl} alt={companyProfile.companyName} width={32} height={32} data-ai-hint="logo" />}
                <span className="text-xl font-semibold">{companyProfile?.companyName}</span>
            </div>
        </SidebarHeader>
        <SidebarContent>
          <DashboardSidebarItems />
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:h-16 md:px-6">
            <div className="flex w-full items-center">
                <div className="flex items-center gap-4 flex-1">
                    <SidebarTrigger className="md:hidden" />
                </div>
                
                <div className="flex items-center justify-end gap-4 flex-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <PlusCircle />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuLabel>Quick Create</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setIsAddProductOpen(true)}>
                          <Package className="mr-2 h-4 w-4" />
                          <span>New Product</span>
                        </DropdownMenuItem>
                         <DropdownMenuItem onSelect={() => setIsAddVendorOpen(true)}>
                          <VendorIcon className="mr-2 h-4 w-4" />
                          <span>New Vendor</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setIsAddCustomerOpen(true)}>
                          <User className="mr-2 h-4 w-4" />
                          <span>New Customer</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={onAddEmployeeClick}>
                          <UserPlus className="mr-2 h-4 w-4" />
                          <span>New Employee</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                                <Avatar>
                                <AvatarImage src="https://placehold.co/100x100.png" alt="@user" />
                                <AvatarFallback>U</AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end" forceMount>
                            <DropdownMenuLabel className="font-normal">
                                <div className="flex flex-col space-y-1">
                                    <p className="text-sm font-medium leading-none">User Name</p>
                                    <p className="text-xs leading-none text-muted-foreground">user@example.com</p>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Log out</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
        <div className="flex-1">{children}</div>
         <footer className="p-4">
            <div className="h-1 bg-primary/20 rounded-full"></div>
        </footer>
      </SidebarInset>
        {isAddProductOpen && <AddProductDialog isOpen={isAddProductOpen} setIsOpen={setIsAddProductOpen} />}
        {isAddVendorOpen && <AddVendorDialog isOpen={isAddVendorOpen} setIsOpen={setIsAddVendorOpen} />}
        {isAddCustomerOpen && <AddCustomerDialog isOpen={isAddCustomerOpen} setIsOpen={setIsAddCustomerOpen} />}
        {payrollData && <AddEmployeeDialog isOpen={isAddEmployeeOpen} setIsOpen={setIsAddEmployeeOpen} departments={payrollData.departments} positions={payrollData.positions} workSchedules={payrollData.workSchedules} />}
    </SidebarProvider>
  );
}
