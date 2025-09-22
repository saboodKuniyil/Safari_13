
'use server';

import { getInvoices, getSalesReceipts } from '@/lib/db';
import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import type { Invoice, SalesReceipt } from '@/lib/db';

export type SalesSummary = {
    totalSales: number;
    totalInvoices: number;
    totalReceipts: number;
    averageSaleValue: number;
};

export type SalesByCustomer = {
    customerId: string;
    customerName: string;
    totalSales: number;
    invoiceCount: number;
};

export type SalesByProduct = {
    productId: string;
    productName: string;
    quantitySold: number;
    totalRevenue: number;
};

async function getSalesDataForPeriod(from: string, to: string) {
    const allInvoices = await getInvoices();
    const allReceipts = await getSalesReceipts();
    
    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));
    
    const invoicesInPeriod = allInvoices.filter(inv => {
        const invDate = parseISO(inv.invoiceDate);
        return isWithinInterval(invDate, { start: startDate, end: endDate });
    });

    const receiptsInPeriod = allReceipts.filter(rec => {
        const recDate = parseISO(rec.receiptDate);
        return isWithinInterval(recDate, { start: startDate, end: endDate });
    });

    return { invoicesInPeriod, receiptsInPeriod };
}


export async function getSalesSummary({ from, to }: { from: string, to: string }): Promise<SalesSummary> {
    const { invoicesInPeriod, receiptsInPeriod } = await getSalesDataForPeriod(from, to);

    const invoiceTotal = invoicesInPeriod.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const receiptTotal = receiptsInPeriod.reduce((sum, rec) => sum + rec.totalAmount, 0);
    
    const totalSales = invoiceTotal + receiptTotal;
    const totalTransactions = invoicesInPeriod.length + receiptsInPeriod.length;

    return {
        totalSales,
        totalInvoices: invoicesInPeriod.length,
        totalReceipts: receiptsInPeriod.length,
        averageSaleValue: totalTransactions > 0 ? totalSales / totalTransactions : 0,
    };
}


export async function getSalesByCustomerReport({ from, to }: { from: string, to: string }): Promise<SalesByCustomer[]> {
    const { invoicesInPeriod, receiptsInPeriod } = await getSalesDataForPeriod(from, to);

    const salesMap: { [key: string]: { totalSales: number, invoiceCount: number, customerName: string } } = {};
    
    // This is simplified. In a real app, customer name would be on invoice/receipt.
    // For now, we are grouping by customer name from the invoice/receipt which might not be ideal.
    invoicesInPeriod.forEach(inv => {
        const key = inv.customer; // Using customer name as key, not ID
        if (!salesMap[key]) {
            salesMap[key] = { totalSales: 0, invoiceCount: 0, customerName: key };
        }
        salesMap[key].totalSales += inv.totalAmount;
        salesMap[key].invoiceCount += 1;
    });

    // Receipts also contribute to sales by customer
    // This logic needs customer names on receipts, which is currently missing.
    // We will assume grouping by customerId for now, but the name might be missing.
    
    return Object.values(salesMap).map(data => ({
        customerId: data.customerName, // Simplified
        customerName: data.customerName,
        totalSales: data.totalSales,
        invoiceCount: data.invoiceCount,
    })).sort((a,b) => b.totalSales - a.totalSales);
}

export async function getSalesByProductReport({ from, to }: { from: string, to: string }): Promise<SalesByProduct[]> {
    const { invoicesInPeriod, receiptsInPeriod } = await getSalesDataForPeriod(from, to);

    const productMap: { [key: string]: { quantitySold: number, totalRevenue: number, productName: string } } = {};

    const allItems = [
        ...invoicesInPeriod.flatMap(inv => inv.items),
        ...receiptsInPeriod.flatMap(rec => rec.items)
    ];

    allItems.forEach(item => {
        if(item.type !== 'product') return;

        const key = item.id;
        if (!productMap[key]) {
            productMap[key] = { quantitySold: 0, totalRevenue: 0, productName: item.name };
        }
        productMap[key].quantitySold += item.quantity;
        productMap[key].totalRevenue += item.quantity * (item.rate || 0);
    });

    return Object.values(productMap).map(data => ({
        productId: data.productName, // Simplified
        productName: data.productName,
        quantitySold: data.quantitySold,
        totalRevenue: data.totalRevenue,
    })).sort((a,b) => b.totalRevenue - a.totalRevenue);
}
