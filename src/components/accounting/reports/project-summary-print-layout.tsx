'use client';

import * as React from 'react';
import type { CompanyProfile } from '@/lib/db';
import type { Currency } from '@/components/settings/currency-management';
import type { ProjectSummaryData } from '@/app/reports/actions';

interface ProjectSummaryPrintLayoutProps {
    data: ProjectSummaryData;
    fromDate: string;
    toDate: string;
    companyProfile: CompanyProfile | null;
    currency: Currency | null;
}

export function ProjectSummaryPrintLayout({ data, fromDate, toDate, companyProfile, currency }: ProjectSummaryPrintLayoutProps) {
    const formatCurrency = (amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    };

    return (
        <html>
            <head>
                <title>Project Summary - {fromDate} to {toDate}</title>
                 <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap');
                    @page { size: A4 landscape; margin: 0; }
                    body { font-family: 'PT Sans', sans-serif; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .page { width: 297mm; min-height: 210mm; padding: 15mm; margin: 0 auto; box-sizing: border-box; }
                    .header { text-align: center; margin-bottom: 20px; }
                    .header h1 { font-size: 1.5em; margin: 0; }
                    .header p { margin: 0; font-size: 0.9em; }
                    table { width: 100%; border-collapse: collapse; font-size: 0.8em; }
                    th, td { padding: 6px; text-align: left; border-bottom: 1px solid #EEE; }
                    thead th { background-color: #F9F9F9; font-weight: bold; color: #333; }
                    .text-right { text-align: right; }
                    .font-mono { font-family: monospace; }
                `}</style>
            </head>
             <body onLoad={() => setTimeout(() => window.print(), 500)}>
                <div className="page">
                    <div className="header">
                        <h1>{companyProfile?.companyName}</h1>
                        <p>Project Summary Report</p>
                        <p>For the period from {fromDate} to {toDate}</p>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Project</th>
                                <th>Customer</th>
                                <th>Tasks</th>
                                <th>Open Issues</th>
                                <th className="text-right">Budget</th>
                                <th className="text-right">Actual Cost</th>
                                <th className="text-right">Variance</th>
                                <th className="text-right">Progress</th>
                            </tr>
                        </thead>
                        <tbody>
                         {data.map((project) => (
                            <tr key={project.id}>
                                <td>{project.title}</td>
                                <td>{project.customer}</td>
                                <td>{project.taskCount}</td>
                                <td>{project.issueCount}</td>
                                <td className="text-right font-mono">{formatCurrency(project.budget)}</td>
                                <td className="text-right font-mono">{formatCurrency(project.actualCost)}</td>
                                <td className="text-right font-mono">{formatCurrency(project.variance)}</td>
                                <td className="text-right">{project.completionPercentage.toFixed(0)}%</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </body>
        </html>
    );
}
