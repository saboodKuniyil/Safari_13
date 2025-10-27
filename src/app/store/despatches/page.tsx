
import { DespatchesList } from "@/components/store/despatches-list";
import { getDespatches, getTasks, getProducts, getProjects } from '@/lib/db';
import type { Despatch } from "@/lib/db";
import type { Task } from "@/components/project-management/tasks-list";
import type { Product } from "@/components/purchase/products-list";
import type { Project } from "@/components/project-management/projects-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

async function fetchData() {
  const [despatches, tasks, products, projects] = await Promise.all([
    getDespatches(),
    getTasks(),
    getProducts(),
    getProjects()
  ]);
  return { despatches, tasks, products, projects };
}

export default async function DespatchesPage() {
  const { despatches, tasks, products, projects } = await fetchData();

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Despatches</h1>
        <Button asChild variant="outline" size="sm">
            <Link href="/store?tab=despatches">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back to Store
            </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Despatch Log</CardTitle>
            <CardDescription>A history of all materials despatched for jobs.</CardDescription>
        </CardHeader>
        <CardContent>
            <DespatchesList data={despatches} tasks={tasks} products={products} projects={projects} />
        </CardContent>
      </Card>
    </div>
  );
}
