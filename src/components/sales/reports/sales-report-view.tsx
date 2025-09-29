'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Printer } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { addDays, format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import { getSalesSummary, getSalesByCustomerReport, getSalesByProductReport, type SalesSummary, type SalesByCustomer, type SalesByProduct } from '@/app/accounting/reports/sales-summary/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DollarSign, FileText, ShoppingBag, BarChart, Receipt } from 'lucide-react';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '@/components/ui/table';
import type { Invoice, Payment, Customer, Product } from '@/lib/db';
import ReactDOMServer from 'react-dom/server';
import { SalesSummaryPrintLayout } from './sales-summary-print-layout';

interface SalesReportViewProps {
    initialInvoices: Invoice[];
    initialPayments: Payment[];
    customers: Customer[];
    products: Product[];
}

export function SalesReportView({ initialInvoices, initialPayments, customers, products }: SalesReportViewProps) {
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: startOfMonth(new Date()),
        to: new Date(),
    });
    const [summary, setSummary] = React.useState<SalesSummary | null>(null);
    const [salesByCustomer, setSalesByCustomer] = React.useState<SalesByCustomer[]>([]);
    const [salesByProduct, setSalesByProduct] = React.useState<SalesByProduct[]>([]);

    const [isLoading, setIsLoading] = React.useState(false);
    const { currency, companyProfile } = useModules();
    
    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const handleFetchReport = React.useCallback(async () => {
        if (!date?.from || !date?.to) return;
        setIsLoading(true);
        const fromDate = format(date.from, 'yyyy-MM-dd');
        const toDate = format(date.to, 'yyyy-MM-dd');

        const [summaryData, customerData, productData] = await Promise.all([
            getSalesSummary({ from: fromDate, to: toDate }),
            getSalesByCustomerReport({ from: fromDate, to: toDate }),
            getSalesByProductReport({ from: fromDate, to: toDate }),
        ]);

        setSummary(summaryData);
        setSalesByCustomer(customerData);
        setSalesByProduct(productData);

        setIsLoading(false);
    }, [date]);

    // Fetch report on initial load
    React.useEffect(() => {
        handleFetchReport();
    }, [handleFetchReport]);

    const handlePrint = () => {
        if (!summary || !salesByCustomer || !salesByProduct || !date?.from) return;
        const printWindow = window.open('', '_blank', 'height=800,width=800');
        if (printWindow) {
            const printContent = ReactDOMServer.renderToString(
                <SalesSummaryPrintLayout
                    summary={summary}
                    salesByCustomer={salesByCustomer}
                    salesByProduct={salesByProduct}
                    fromDate={format(date.from, 'PPP')}
                    toDate={date.to ? format(date.to, 'PPP') : ''}
                    companyProfile={companyProfile}
                    currency={currency}
                />
            );
            printWindow.document.write(printContent);
            printWindow.document.close();
            printWindow.focus();
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div>
                        <CardTitle>Sales Performance</CardTitle>
                        <CardDescription>Analyze your sales data for the selected period.</CardDescription>
                    </div>
                     <div className="flex gap-2 items-center">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button id="date" variant={"outline"} className={cn("w-[300px] justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date?.from ? (date.to ? (<>{format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}</>) : (format(date.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="end">
                                <Calendar initialFocus mode="range" defaultMonth={date?.from} selected={date} onSelect={setDate} numberOfMonths={2} />
                            </PopoverContent>
                        </Popover>
                         <Button onClick={handleFetchReport} disabled={isLoading}>
                            {isLoading ? 'Generating...' : 'Generate Report'}
                        </Button>
                        <Button variant="outline" size="icon" onClick={handlePrint} disabled={!summary}>
                            <Printer className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <Tabs defaultValue="summary" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="summary">Summary</TabsTrigger>
                        <TabsTrigger value="by_customer">By Customer</TabsTrigger>
                        <TabsTrigger value="by_product">By Product</TabsTrigger>
                    </TabsList>
                    <TabsContent value="summary" className="space-y-4">
                         {isLoading ? <Skeleton className="h-24 w-full" /> : (
                            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total Sales</CardTitle><DollarSign className="h-4 w-4 text-muted-foreground" /></CardHeader>
                                    <CardContent><div className="text-2xl font-bold">{formatCurrency(summary?.totalSales ?? 0)}</div></CardContent>
                                </Card>
                                 <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Invoices</CardTitle><FileText className="h-4 w-4 text-muted-foreground" /></CardHeader>
                                    <CardContent><div className="text-2xl font-bold">{summary?.totalInvoices ?? 0}</div></CardContent>
                                </Card>
                                 <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Payments Received</CardTitle><Receipt className="h-4 w-4 text-muted-foreground" /></CardHeader>
                                    <CardContent><div className="text-2xl font-bold">{summary?.totalReceipts ?? 0}</div></CardContent>
                                </Card>
                                 <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Average Sale</CardTitle><BarChart className="h-4 w-4 text-muted-foreground" /></CardHeader>
                                    <CardContent><div className="text-2xl font-bold">{formatCurrency(summary?.averageSaleValue ?? 0)}</div></CardContent>
                                </Card>
                            </div>
                         )}
                    </TabsContent>
                    <TabsContent value="by_customer">
                        {isLoading ? <Skeleton className="h-64 w-full" /> : (
                            <Table>
                                <TableHeader><TableRow><TableHead>Customer</TableHead><TableHead>Invoices</TableHead><TableHead className="text-right">Total Sales</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {salesByCustomer.map(c => (
                                        <TableRow key={c.customerId}><TableCell>{c.customerName}</TableCell><TableCell>{c.invoiceCount}</TableCell><TableCell className="text-right">{formatCurrency(c.totalSales)}</TableCell></TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </TabsContent>
                    <TabsContent value="by_product">
                         {isLoading ? <Skeleton className="h-64 w-full" /> : (
                             <Table>
                                <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Quantity Sold</TableHead><TableHead className="text-right">Total Revenue</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {salesByProduct.map(p => (
                                        <TableRow key={p.productId}><TableCell>{p.productName}</TableCell><TableCell>{p.quantitySold}</TableCell><TableCell className="text-right">{formatCurrency(p.totalRevenue)}</TableCell></TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                         )}
                    </TabsContent>
                 </Tabs>
            </CardContent>
        </Card>
    );
}
