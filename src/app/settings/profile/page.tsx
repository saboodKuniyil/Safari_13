
import { ProfileSettings } from "@/components/settings/profile-settings";
import { getCompanyProfile, getCurrencies, getAppSettings } from '@/lib/db';
import type { CompanyProfile } from "@/lib/db";
import { CurrencyManagement } from "@/components/settings/currency-management";
import type { Currency } from "@/components/settings/currency-management";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Building, CircleDollarSign } from "lucide-react";

async function fetchData() {
  const [profile, currencies, appSettings] = await Promise.all([
    getCompanyProfile(),
    getCurrencies(),
    getAppSettings(),
  ]);
  const defaultCurrency = appSettings.currency;
  return { profile, currencies, defaultCurrency };
}

export default async function ProfileSettingsPage() {
  const { profile, currencies, defaultCurrency } = await fetchData();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Profile & Currency</h1>
      </div>
       <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">
              <Building className="mr-2 h-4 w-4" />
              Company Profile
            </TabsTrigger>
            <TabsTrigger value="currency">
              <CircleDollarSign className="mr-2 h-4 w-4" />
              Currency
            </TabsTrigger>
          </TabsList>
          <TabsContent value="profile">
             <ProfileSettings profile={profile} />
          </TabsContent>
          <TabsContent value="currency">
             <CurrencyManagement data={currencies} defaultCurrency={defaultCurrency} />
          </TabsContent>
        </Tabs>
    </main>
  );
}
