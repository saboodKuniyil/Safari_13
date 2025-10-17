
'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { ProfitAndLossData } from '@/app/reports/actions';

interface ProfitAndLossPrintLayoutProps {
    data: ProfitAndLossData;
    fromDate: string;
    toDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function ProfitAndLossPrintLayout({ data, fromDate, toDate, companyProfile, currency }: ProfitAndLossPrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };

    const totalCogs = data.openingStock + data.totalCostOfGoodsSold - data.closingStock;

    return (
        <html>
            <head>
                <title>Profit and Loss - {fromDate} to {toDate}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    .section { margin-top: 20px; }
                    .section-title { font-size: 1.2em; font-weight: bold; margin-bottom: 10px; border-bottom: 2px solid #333; padding-bottom: 5px; }
                    .item-row { display: flex; justify-content: space-between; padding: 5px 0; }
                    .item-row-sub { display: flex; justify-content: space-between; padding: 5px 0 5px 20px; }
                    .total-row { display: flex; justify-content: space-between; font-weight: bold; border-top: 1px solid #AAA; margin-top: 5px; padding-top: 5px; }
                    .grand-total { font-size: 1.2em; border-top: 2px solid #333; border-bottom: 4px double #333; margin-top: 10px; padding: 10px 0; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Profit and Loss Statement</p>
                        <p>For the period from {fromDate} to {toDate}</p>
                    </div>

                    <div className="section">
                        <h3 className="section-title">Revenue</h3>
                        {data.revenues.map(item => (
                            <div key={item.accountId} className="item-row">
                                <span>{item.accountName}</span>
                                <span>{formatCurrency(item.balance)}</span>
                            </div>
                        ))}
                        <div className="total-row">
                            <span>Total Revenue</span>
                            <span>{formatCurrency(data.totalRevenue)}</span>
                        </div>
                    </div>

                     <div className="section">
                        <h3 className="section-title">Cost of Goods Sold</h3>
                        <div className="item-row-sub">
                            <span>Opening Stock</span>
                            <span>{formatCurrency(data.openingStock)}</span>
                        </div>
                         {data.costOfGoodsSold.map(item => (
                            <div key={item.accountId} className="item-row-sub">
                                <span>{item.accountName}</span>
                                <span>{formatCurrency(item.balance)}</span>
                            </div>
                        ))}
                        <div className="item-row-sub">
                            <span>Closing Stock</span>
                            <span>({formatCurrency(data.closingStock)})</span>
                        </div>
                        <div className="total-row">
                            <span>Total COGS</span>
                            <span>{formatCurrency(totalCogs)}</span>
                        </div>
                    </div>

                    <div className="total-row grand-total" style={{borderBottom: 'none', marginTop: '20px'}}>
                        <span>Gross Profit</span>
                        <span>{formatCurrency(data.grossProfit)}</span>
                    </div>

                     <div className="section">
                        <h3 className="section-title">Operating Expenses</h3>
                         {data.expenses.map(item => (
                            <div key={item.accountId} className="item-row">
                                <span>{item.accountName}</span>
                                <span>{formatCurrency(item.balance)}</span>
                            </div>
                        ))}
                        <div className="total-row">
                            <span>Total Expenses</span>
                            <span>{formatCurrency(data.totalExpenses)}</span>
                        </div>
                    </div>
                    
                    <div className="total-row grand-total" style={{marginTop: '20px'}}>
                        <span>Net Income</span>
                        <span>{formatCurrency(data.netIncome)}</span>
                    </div>
                </div>
            </body>
        </html>
    );
}
