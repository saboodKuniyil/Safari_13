
import { QuotationPreferences } from "@/components/settings/quotation-preferences";
import { getAppSettings } from '@/lib/db';
import type { AppSettings } from "@/lib/db";

async function fetchAppSettings(): Promise<AppSettings> {
  return getAppSettings();
}

export default async function SalesSettingsPage() {
  const appSettings = await fetchAppSettings();
  
  return (
    <div className="space-y-6">
      <QuotationPreferences settings={appSettings} />
    </div>
  );
}
