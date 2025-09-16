
import { PositionsList } from "@/components/payroll/positions-list";
import { getPositions } from "@/lib/db";
import type { Position } from "@/lib/db";

async function fetchPositions(): Promise<Position[]> {
    return getPositions();
}

export default async function PositionsPage() {
  const positions = await fetchPositions();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Positions</h1>
      </div>
      <PositionsList data={positions} />
    </main>
  );
}
