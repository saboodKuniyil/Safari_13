
'use client';

import * as React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Task } from '@/lib/db';

interface ProjectsByPriorityChartProps {
    tasks: Task[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export function ProjectsByPriorityChart({ tasks }: ProjectsByPriorityChartProps) {
     const data = React.useMemo(() => {
        const priorityCounts: { [key: string]: number } = { low: 0, medium: 0, high: 0 };
        tasks.forEach(p => {
            priorityCounts[p.priority] = (priorityCounts[p.priority] || 0) + 1;
        });
        return Object.entries(priorityCounts).map(([priority, count]) => ({
            name: priority.charAt(0).toUpperCase() + priority.slice(1),
            value: count,
        }));
    }, [tasks]);
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Projects by Priority</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                   <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={100}
                            innerRadius={70}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip 
                            contentStyle={{
                                backgroundColor: 'hsl(var(--background))',
                                borderColor: 'hsl(var(--border))',
                            }}
                        />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
