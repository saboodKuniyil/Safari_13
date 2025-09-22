
import { ProfitAndLossReport } from "@/components/accounting/reports/profit-and-loss-report";

export default async function ProfitAndLossPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <ProfitAndLossReport />
    </main>
  );
}
