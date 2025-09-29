'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { LedgerEntry } from '@/app/reports/actions';

interface AccountLedgerPrintLayoutProps {
    accountName: string;
    accountId: string;
    entries: LedgerEntry[];
    openingBalance: number;
    fromDate: string;
    toDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function AccountLedgerPrintLayout({ accountName, accountId, entries, openingBalance, fromDate, toDate, companyProfile, currency }: AccountLedgerPrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };
    
    const closingBalance = entries.length > 0 ? entries[entries.length - 1].balance : openingBalance;

    return (
        <html>
            <head>
                <title>Ledger - {accountName}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 210mm; min-height: 297mm; padding: 20mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    .subheader { text-align: center; margin-bottom: 20px; font-size: 1.1em; font-weight: bold; }
                    table { width: 100%; border-collapse: collapse; font-size: 0.9em; }
                    th, td { padding: 8px; text-align: left; border-bottom: 1px solid #EEE; }
                    thead th { background-color: #F9F9F9; font-weight: bold; color: #333; }
                    .text-right { text-align: right; }
                    .font-mono { font-family: monospace; }
                    tfoot tr, .opening-balance-row { font-weight: bold; }
                    .opening-balance-row td { border-bottom: 1px solid #CCC; }
                    tfoot tr td { border-top: 2px solid #333; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Account Ledger</p>
                        <p>For the period from {fromDate} to {toDate}</p>
                    </div>
                     <div className="subheader">
                        {accountName} ({accountId})
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th style={{width: '15%'}}>Date</th>
                                <th>Narration</th>
                                <th className="text-right" style={{width: '15%'}}>Debit</th>
                                <th className="text-right" style={{width: '15%'}}>Credit</th>
                                <th className="text-right" style={{width: '20%'}}>Balance</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="opening-balance-row">
                                <td colSpan={4}>Opening Balance</td>
                                <td className="text-right font-mono">{formatCurrency(openingBalance)}</td>
                            </tr>
                            {entries.map((entry, index) => (
                                <tr key={index}>
                                    <td>{entry.date}</td>
                                    <td>{entry.narration}</td>
                                    <td className="text-right font-mono">{entry.debit ? formatCurrency(entry.debit) : '-'}</td>
                                    <td className="text-right font-mono">{entry.credit ? formatCurrency(entry.credit) : '-'}</td>
                                    <td className="text-right font-mono">{formatCurrency(entry.balance)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                             <tr>
                                <td colSpan={4}>Closing Balance</td>
                                <td className="text-right font-mono">{formatCurrency(closingBalance)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </body>
        </html>
    );
}
