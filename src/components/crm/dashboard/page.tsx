
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Users, Handshake, LayoutDashboard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CrmStats } from "@/components/dashboard/crm-stats";
import CalendarPage from "../calendar/page";
import CustomersPage from "../customers/page";
import LeadsPage from "../leads/page";
import DealsPage from "../deals/page";
import { getCustomers, getInvoices, getPayments } from "@/lib/db";

export default async function CrmDashboardPage() {
    const [customers, invoices, payments] = await Promise.all([
        getCustomers(),
        getInvoices(),
        getPayments(),
    ]);
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <div className="flex items-center justify-between space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline">CRM Dashboard</h1>
            </div>
            <Tabs defaultValue="dashboard" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                    </TabsTrigger>
                    <TabsTrigger value="calendar">
                        <Calendar className="mr-2 h-4 w-4" />
                        Calendar
                    </TabsTrigger>
                    <TabsTrigger value="customers">
                        <Users className="mr-2 h-4 w-4" />
                        Customers
                    </TabsTrigger>
                    <TabsTrigger value="leads">
                        <Users className="mr-2 h-4 w-4" />
                        Leads
                    </TabsTrigger>
                    <TabsTrigger value="deals">
                        <Handshake className="mr-2 h-4 w-4" />
                        Deals
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="dashboard">
                    <Card>
                        <CardContent className="pt-6">
                             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                <CrmStats />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="calendar">
                    <CalendarPage />
                </TabsContent>
                <TabsContent value="customers">
                    <CustomersPage />
                </TabsContent>
                <TabsContent value="leads">
                    <LeadsPage />
                </TabsContent>
                <TabsContent value="deals">
                    <DealsPage />
                </TabsContent>
            </Tabs>
        </main>
    );
}
