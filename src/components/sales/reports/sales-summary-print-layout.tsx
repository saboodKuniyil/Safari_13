'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { SalesSummary, SalesByCustomer, SalesByProduct } from '@/app/accounting/reports/sales-summary/actions';

interface SalesSummaryPrintLayoutProps {
    summary: SalesSummary;
    salesByCustomer: SalesByCustomer[];
    salesByProduct: SalesByProduct[];
    fromDate: string;
    toDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function SalesSummaryPrintLayout({ summary, salesByCustomer, salesByProduct, fromDate, toDate, companyProfile, currency }: SalesSummaryPrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };

    return (
        <html>
            <head>
                <title>Sales Summary - {fromDate} to {toDate}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
                    .summary-card { border: 1px solid #EEE; padding: 10px; border-radius: 5px; }
                    .summary-card h4 { margin: 0 0 5px 0; font-size: 0.9em; color: #555; }
                    .summary-card p { margin: 0; font-size: 1.2em; font-weight: bold; }
                    h3 { font-size: 1.2em; font-weight: bold; margin-top: 30px; margin-bottom: 10px; border-bottom: 2px solid #333; padding-bottom: 5px; }
                    table { width: 100%; border-collapse: collapse; font-size: 0.9em; }
                    th, td { padding: 8px; text-align: left; border-bottom: 1px solid #EEE; }
                    thead th { background-color: #F9F9F9; font-weight: bold; color: #333; }
                    .text-right { text-align: right; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Sales Summary Report</p>
                        <p>For the period from {fromDate} to {toDate}</p>
                    </div>

                    <div className="summary-grid">
                        <div className="summary-card"><h4>Total Sales</h4><p>{formatCurrency(summary.totalSales)}</p></div>
                        <div className="summary-card"><h4>Invoices</h4><p>{summary.totalInvoices}</p></div>
                        <div className="summary-card"><h4>Payments Received</h4><p>{summary.totalReceipts}</p></div>
                        <div className="summary-card"><h4>Average Sale</h4><p>{formatCurrency(summary.averageSaleValue)}</p></div>
                    </div>

                    <h3>Sales by Customer</h3>
                    <table>
                        <thead><tr><th>Customer</th><th>Invoices</th><th className="text-right">Total Sales</th></tr></thead>
                        <tbody>
                            {salesByCustomer.map(c => (
                                <tr key={c.customerId}><td>{c.customerName}</td><td>{c.invoiceCount}</td><td className="text-right">{formatCurrency(c.totalSales)}</td></tr>
                            ))}
                        </tbody>
                    </table>

                    <h3>Sales by Product</h3>
                    <table>
                        <thead><tr><th>Product</th><th>Quantity Sold</th><th className="text-right">Total Revenue</th></tr></thead>
                        <tbody>
                            {salesByProduct.map(p => (
                                <tr key={p.productId}><td>{p.productName}</td><td>{p.quantitySold}</td><td className="text-right">{formatCurrency(p.totalRevenue)}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </body>
        </html>
    );
}
