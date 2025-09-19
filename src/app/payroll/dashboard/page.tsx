

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getEmployees, getPositions, getWorkHoursPreferences } from "@/lib/db";
import type { Employee, Position, WorkHoursSettings } from "@/lib/db";
import { Home, User, ClipboardSignature, PenSquare, Settings, Banknote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import EmployeesPage from "../employees/page";
import PositionsPage from "../positions/page";
import DailyPayrollEntryPage from "../daily-entry/page";
import PayrollSettingsPage from "../settings/page";
import MonthlySalaryPage from "../monthly-salary/page";

export default async function PayrollDashboardPage() {
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Payroll</h1>
      </div>
       <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList>
             <TabsTrigger value="dashboard">
              <Home className="mr-2 h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="employees">
              <User className="mr-2 h-4 w-4" />
              Employees
            </TabsTrigger>
            <TabsTrigger value="positions">
              <ClipboardSignature className="mr-2 h-4 w-4" />
              Positions
            </TabsTrigger>
            <TabsTrigger value="daily-entry">
              <PenSquare className="mr-2 h-4 w-4" />
              Daily Entry
            </TabsTrigger>
            <TabsTrigger value="monthly-salary">
              <Banknote className="mr-2 h-4 w-4" />
              Monthly Salary
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <Card>
              <CardContent className="pt-6">
                <p>Welcome to the Payroll Dashboard.</p>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="employees">
            <EmployeesPage />
          </TabsContent>
          <TabsContent value="positions">
            <PositionsPage />
          </TabsContent>
           <TabsContent value="daily-entry">
            <DailyPayrollEntryPage />
          </TabsContent>
          <TabsContent value="monthly-salary">
            <MonthlySalaryPage />
          </TabsContent>
          <TabsContent value="settings">
            <PayrollSettingsPage />
          </TabsContent>
        </Tabs>
    </main>
  );
}
