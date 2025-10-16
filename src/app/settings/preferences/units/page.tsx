
import { UnitsManagement } from "@/components/settings/units-management";
import { getUnits } from '@/lib/db';
import type { Unit } from "@/components/purchase/products-list";

async function fetchUnits(): Promise<Unit[]> {
  return getUnits();
}

export default async function UnitsPreferencePage() {
  const units = await fetchUnits();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Unit Preferences</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-1">
        <UnitsManagement units={units} />
      </div>
    </main>
  );
}


    