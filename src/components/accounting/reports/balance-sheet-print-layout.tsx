
'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { BalanceSheetData } from '@/app/reports/actions';

interface BalanceSheetPrintLayoutProps {
    data: BalanceSheetData;
    asOfDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function BalanceSheetPrintLayout({ data, asOfDate, companyProfile, currency }: BalanceSheetPrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };

    return (
        <html>
            <head>
                <title>Balance Sheet - {asOfDate}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    table { width: 100%; border-collapse: collapse; font-size: 0.9em; }
                    th, td { padding: 8px; text-align: left; }
                    .report-container { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
                    .section-title { font-size: 1.2em; font-weight: bold; margin-bottom: 10px; border-bottom: 2px solid #333; padding-bottom: 5px; }
                    .category-title { font-weight: bold; color: #555; }
                    .item-row { display: flex; justify-content: space-between; }
                    .total-row { display: flex; justify-content: space-between; font-weight: bold; border-top: 1px solid #AAA; margin-top: 5px; padding-top: 5px; }
                    .grand-total { font-size: 1.1em; border-top: 2px solid #333; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Balance Sheet</p>
                        <p>As of {asOfDate}</p>
                    </div>

                    <div className="report-container">
                        <div>
                             <h3 className="section-title">Assets</h3>
                            <div className="space-y-2">
                                {data.assets.current.length > 0 && <h4 className="category-title">Current Assets</h4>}
                                {data.assets.current.map(item => (
                                    <div key={item.accountId} className="item-row">
                                        <span>{item.accountName}</span>
                                        <span>{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                {data.assets.fixed.length > 0 && <h4 className="category-title">Fixed Assets</h4>}
                                {data.assets.fixed.map(item => (
                                    <div key={item.accountId} className="item-row">
                                        <span>{item.accountName}</span>
                                        <span>{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="total-row grand-total">
                                <span>Total Assets</span>
                                <span>{formatCurrency(data.assets.total)}</span>
                            </div>
                        </div>

                        <div>
                            <h3 className="section-title">Liabilities & Equity</h3>
                             <div className="space-y-2">
                                {data.liabilities.current.length > 0 && <h4 className="category-title">Current Liabilities</h4>}
                                {data.liabilities.current.map(item => (
                                    <div key={item.accountId} className="item-row">
                                        <span>{item.accountName}</span>
                                        <span>{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                {data.liabilities.longTerm.length > 0 && <h4 className="category-title">Long-Term Liabilities</h4>}
                                {data.liabilities.longTerm.map(item => (
                                    <div key={item.accountId} className="item-row">
                                        <span>{item.accountName}</span>
                                        <span>{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                 <div className="total-row">
                                    <span>Total Liabilities</span>
                                    <span>{formatCurrency(data.liabilities.total)}</span>
                                </div>

                                {data.equity.items.length > 0 && <h4 className="category-title">Equity</h4>}
                                {data.equity.items.map(item => (
                                    <div key={item.accountId} className="item-row">
                                        <span>{item.accountName}</span>
                                        <span>{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                 <div className="total-row">
                                    <span>Total Equity</span>
                                    <span>{formatCurrency(data.equity.total)}</span>
                                </div>
                            </div>
                            <div className="total-row grand-total">
                                <span>Total Liabilities & Equity</span>
                                <span>{formatCurrency(data.totalLiabilitiesAndEquity)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </body>
        </html>
    );
}
