
'use client';

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Project } from '@/lib/db';

interface ProjectsByManagerChartProps {
    projects: Project[];
}

export function ProjectsByManagerChart({ projects }: ProjectsByManagerChartProps) {
    const data = React.useMemo(() => {
        const managerCounts: { [key: string]: number } = {};
        projects.forEach(p => {
            managerCounts[p.manager] = (managerCounts[p.manager] || 0) + 1;
        });
        return Object.entries(managerCounts).map(([manager, count]) => ({
            name: manager,
            projects: count,
        })).sort((a, b) => b.projects - a.projects);
    }, [projects]);
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Projects by Project Managers</CardTitle>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} />
                        <Tooltip
                             contentStyle={{
                                backgroundColor: 'hsl(var(--background))',
                                borderColor: 'hsl(var(--border))',
                            }}
                        />
                        <Bar dataKey="projects" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </CardContent>
        </Card>
    );
}
