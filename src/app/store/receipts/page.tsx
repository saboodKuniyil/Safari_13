
import { GoodsReceivedList } from "@/components/store/goods-received-list";
import { getGoodsReceivedNotes, getBills } from '@/lib/db';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

async function fetchData() {
    const [grns, bills] = await Promise.all([
        getGoodsReceivedNotes(),
        getBills()
    ]);
    return { grns, bills };
}

export default async function GoodsReceivedPage() {
  const { grns, bills } = await fetchData();

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
       <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Goods Received Notes</h1>
         <Button asChild variant="outline" size="sm">
            <Link href="/store?tab=receipts">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back to Store
            </Link>
        </Button>
      </div>
       <Card>
        <CardHeader>
            <CardTitle>GRN List</CardTitle>
            <CardDescription>A log of all goods received from vendors.</CardDescription>
        </CardHeader>
        <CardContent>
             <GoodsReceivedList data={grns} bills={bills} />
        </CardContent>
       </Card>
    </div>
  );
}
