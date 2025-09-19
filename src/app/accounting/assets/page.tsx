

import { AssetsList } from "@/components/accounting/assets-list";
import { getFixedAssets, getAccounts, getVendors } from '@/lib/db';
import type { FixedAsset, Account, Vendor } from "@/lib/db";

async function fetchData() {
    const [assets, accounts, vendors] = await Promise.all([
        getFixedAssets(),
        getAccounts(),
        getVendors()
    ]);
    return { assets, accounts, vendors };
}

export default async function AssetsPage() {
  const { assets, accounts, vendors } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Fixed Assets</h1>
      </div>
      <AssetsList data={assets} accounts={accounts} vendors={vendors} />
    </main>
  );
}
