
import { ProductsList } from "@/components/products/products-list";
import { getProducts as fetchProducts, getProductCategories } from '@/lib/db';
import type { Product, ProductCategory } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

async function getData() {
    const [products, categories] = await Promise.all([
        fetchProducts(),
        getProductCategories(),
    ]);
    return { products, categories };
}

export default async function ProductsPage() {
  const { products, categories } = await getData();

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Products</h1>
             <Button asChild variant="outline" size="sm">
                <Link href="/purchase/dashboard?tab=products">
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Purchase
                </Link>
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Products</CardTitle>
                <CardDescription>Browse and manage all products in your inventory.</CardDescription>
            </CardHeader>
            <CardContent>
                <ProductsList data={products} categories={categories} />
            </CardContent>
        </Card>
    </div>
  );
}

    