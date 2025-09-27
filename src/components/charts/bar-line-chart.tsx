
'use client';

import { BarChart, Bar, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, ComposedChart } from 'recharts';

interface BarLineChartProps {
    data: {
        name: string;
        totalIncome: number;
        totalExpenses: number;
        netProfit: number;
    }[];
}

export function BarLineChart({ data }: BarLineChartProps) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                <Legend iconSize={10} />
                <Bar dataKey="totalIncome" name="Total Income" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalExpenses" name="Total Expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="netProfit" name="Net Profit" stroke="hsl(var(--foreground))" strokeWidth={2} dot={false} />
            </ComposedChart>
        </ResponsiveContainer>
    );
}

    