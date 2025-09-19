
import { BalanceSheet } from '@/components/reports/balance-sheet';
import { getBalanceSheetData } from '@/app/reports/actions';

export default async function BalanceSheetPage() {
  const data = await getBalanceSheetData({ asOf: new Date().toISOString() });
  
  return <BalanceSheet initialData={data} />;
}
