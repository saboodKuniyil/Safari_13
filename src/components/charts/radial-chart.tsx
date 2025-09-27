
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface RadialChartProps {
    value: number;
    label: string;
    target?: number;
    budget?: number;
    balance?: number;
    color: string;
}

export function RadialChart({ value, label, target, budget, balance, color }: RadialChartProps) {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    }
    
    return (
        <Card className="flex flex-col">
            <CardHeader className="items-center pb-0">
                <CardTitle className="text-sm font-medium text-center text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex items-center justify-center p-0">
                 <ResponsiveContainer width="100%" height={200}>
                    <RadialBarChart 
                        innerRadius="80%" 
                        outerRadius="100%" 
                        data={[{ value: value }]} 
                        startAngle={90} 
                        endAngle={-270}
                    >
                        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                        <RadialBar background dataKey="value" angleAxisId={0} fill={color} cornerRadius={10} />
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold fill-foreground">
                            {value.toFixed(target ? 1 : 0)}%
                        </text>
                        {target && (
                            <text x="50%" y="65%" textAnchor="middle" className="text-xs fill-muted-foreground">
                                Target: {target.toFixed(1)}%
                            </text>
                        )}
                    </RadialBarChart>
                </ResponsiveContainer>
            </CardContent>
             {(budget !== undefined && balance !== undefined) && (
                <div className="text-xs text-center pb-4">
                    <p>Budget: {formatCurrency(budget)}</p>
                    <p>Balance: {formatCurrency(balance)}</p>
                </div>
            )}
        </Card>
    )
}

    