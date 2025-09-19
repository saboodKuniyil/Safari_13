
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
import { Logo } from '@/components/logo';
import { LogOut, Settings, Dot } from 'lucide-react';
import { DashboardSidebarItems } from '@/components/layout/dashboard-sidebar-items';
import Image from 'next/image';

export function DashboardLayout({ children, companyProfile }: { children: React.ReactNode, companyProfile: any }) {

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className='p-4'>
            <div className="flex items-center gap-2">
                {companyProfile?.logoUrl ? (
                    <Image src={companyProfile.logoUrl} alt={companyProfile.companyName} width={40} height={40} className="h-10 w-auto object-contain rounded-md" data-ai-hint="logo company" />
                ) : (
                    <Logo className="h-10 w-10" companyName={companyProfile?.companyName} />
                )}
                <span className="text-xl font-semibold">{companyProfile?.companyName}</span>
            </div>
        </SidebarHeader>
        <SidebarContent>
          <DashboardSidebarItems />
        </SidebarContent>
        <SidebarFooter className='p-4 space-y-2'>
            <Button variant="outline" className="w-full justify-between bg-transparent hover:bg-sidebar-accent">
                Configure Features
                <Settings />
            </Button>
            <Button variant="outline" className="w-full bg-sidebar-accent hover:bg-sidebar-accent/80">
                <Dot className="text-blue-500 animate-pulse" />
                TAKE A LIVE PRODUCT TOUR
            </Button>
        </SidebarFooter>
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
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
