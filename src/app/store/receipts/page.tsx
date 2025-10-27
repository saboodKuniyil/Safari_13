
import { GoodsReceivedList } from "@/components/store/goods-received-list";
import { getGoodsReceivedNotes, getBills } from '@/lib/db';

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
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Goods Received Notes</h1>
      </div>
      <GoodsReceivedList data={grns} bills={bills} />
    </div>
  );
}
