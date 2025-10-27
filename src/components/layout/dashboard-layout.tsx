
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
import { LogOut, Settings, Dot, Menu } from 'lucide-react';
import { DashboardSidebarItems } from '@/layout/dashboard-sidebar-items';
import Image from 'next/image';
import Link from 'next/link';

export function DashboardLayout({ children, companyProfile, ...props }: { children: React.ReactNode, companyProfile: any, suppressHydrationWarning?: boolean }) {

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
    </SidebarProvider>
  );
}
