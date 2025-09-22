
import { BalanceSheetReport } from "@/components/accounting/reports/balance-sheet-report";

export default async function BalanceSheetPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <BalanceSheetReport />
    </main>
  );
}
