
'use client';

import * as React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InvoiceStatusChartProps {
    data: { name: string; value: number }[];
}

const COLORS = {
    draft: '#a1a1aa',
    sent: '#3b82f6',
    paid: '#22c55e',
    overdue: '#ef4444'
};


export function InvoiceStatusChart({ data }: InvoiceStatusChartProps) {
    return (
        <ResponsiveContainer width="100%" height="100%">
           <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={100}
                    innerRadius={70}
                    fill="#8884d8"
                    dataKey="value"
                    paddingAngle={5}
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#000000'} />
                    ))}
                </Pie>
                <Tooltip 
                    contentStyle={{
                        backgroundColor: 'hsl(var(--background))',
                        borderColor: 'hsl(var(--border))',
                    }}
                />
            </PieChart>
        </ResponsiveContainer>
    );
}

