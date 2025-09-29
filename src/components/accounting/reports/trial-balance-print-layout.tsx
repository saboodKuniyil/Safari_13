'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { TrialBalanceData } from '@/app/reports/actions';

interface TrialBalancePrintLayoutProps {
    data: TrialBalanceData;
    asOfDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function TrialBalancePrintLayout({ data, asOfDate, companyProfile, currency }: TrialBalancePrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };

    return (
        <html>
            <head>
                <title>Trial Balance - {asOfDate}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    table { width: 100%; border-collapse: collapse; font-size: 0.9em; }
                    th, td { padding: 8px; text-align: left; border-bottom: 1px solid #EEE; }
                    thead th { background-color: #F9F9F9; font-weight: bold; color: #333; }
                    .text-right { text-align: right; }
                    .font-mono { font-family: monospace; }
                    tfoot tr { font-weight: bold; border-top: 2px solid #333; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Trial Balance</p>
                        <p>As of {asOfDate}</p>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Account Code</th>
                                <th>Account Name</th>
                                <th className="text-right">Debit</th>
                                <th className="text-right">Credit</th>
                            </tr>
                        </thead>
                        <tbody>
                        {data.accounts.map((acc) => (
                            <tr key={acc.id}>
                                <td className="font-mono">{acc.id}</td>
                                <td>{acc.name}</td>
                                <td className="text-right font-mono">{formatCurrency(acc.debit)}</td>
                                <td className="text-right font-mono">{formatCurrency(acc.credit)}</td>
                            </tr>
                        ))}
                        </tbody>
                        <tfoot>
                             <tr>
                                <td colSpan={2}>Totals</td>
                                <td className="text-right font-mono">{formatCurrency(data.totalDebits)}</td>
                                <td className="text-right font-mono">{formatCurrency(data.totalCredits)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </body>
        </html>
    );
}
