
'use server';

import { getInvoices, getPayments } from '@/lib/db';
import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import type { Invoice, Payment } from '@/lib/db';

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
    const allPayments = await getPayments();
    
    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));
    
    const invoicesInPeriod = allInvoices.filter(inv => {
        const invDate = parseISO(inv.invoiceDate);
        return isWithinInterval(invDate, { start: startDate, end: endDate });
    });

    const paymentsInPeriod = allPayments.filter(rec => {
        const recDate = parseISO(rec.paymentDate);
        return isWithinInterval(recDate, { start: startDate, end: endDate });
    });

    return { invoicesInPeriod, paymentsInPeriod };
}


export async function getSalesSummary({ from, to }: { from: string, to: string }): Promise<SalesSummary> {
    const { invoicesInPeriod, paymentsInPeriod } = await getSalesDataForPeriod(from, to);

    const invoiceTotal = invoicesInPeriod.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const receiptTotal = paymentsInPeriod.reduce((sum, rec) => sum + rec.amount, 0);
    
    // In a proper accounting system, we might only count invoices OR cash sales (receipts without invoices).
    // For this summary, we will sum both to represent total sales activity.
    const totalSales = invoiceTotal; // Only counting invoices as sales for this report. Receipts are collections.
    const totalTransactions = invoicesInPeriod.length;

    return {
        totalSales,
        totalInvoices: invoicesInPeriod.length,
        totalReceipts: paymentsInPeriod.length,
        averageSaleValue: totalTransactions > 0 ? totalSales / totalTransactions : 0,
    };
}


export async function getSalesByCustomerReport({ from, to }: { from: string, to: string }): Promise<SalesByCustomer[]> {
    const { invoicesInPeriod } = await getSalesDataForPeriod(from, to);

    const salesMap: { [key: string]: { totalSales: number, invoiceCount: number, customerName: string } } = {};
    
    invoicesInPeriod.forEach(inv => {
        const key = inv.customer; // Using customer name as key, not ID
        if (!salesMap[key]) {
            salesMap[key] = { totalSales: 0, invoiceCount: 0, customerName: key };
        }
        salesMap[key].totalSales += inv.totalAmount;
        salesMap[key].invoiceCount += 1;
    });
    
    return Object.values(salesMap).map(data => ({
        customerId: data.customerName, // Simplified
        customerName: data.customerName,
        totalSales: data.totalSales,
        invoiceCount: data.invoiceCount,
    })).sort((a,b) => b.totalSales - a.totalSales);
}

export async function getSalesByProductReport({ from, to }: { from: string, to: string }): Promise<SalesByProduct[]> {
    const { invoicesInPeriod } = await getSalesDataForPeriod(from, to);

    const productMap: { [key: string]: { quantitySold: number, totalRevenue: number, productName: string } } = {};

    const allItems = invoicesInPeriod.flatMap(inv => inv.items);

    allItems.forEach(item => {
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


    