
import { BillsList } from "@/components/purchase/bills-list";

export default async function BillsPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Bills</h1>
      </div>
      <BillsList />
    </main>
  );
}
