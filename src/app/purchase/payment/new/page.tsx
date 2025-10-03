
import { VendorPaymentForm } from "@/components/purchase/vendor-payment-form";
import { getVendors, getBills, getAccounts } from "@/lib/db";
import type { Vendor, Bill, Account } from "@/lib/db";

async function getData() {
    const [vendors, bills, accounts] = await Promise.all([
        getVendors(),
        getBills(),
        getAccounts(),
    ]);
    return { vendors, bills, accounts };
}


export default async function NewVendorPaymentPage() {
    const { vendors, bills, accounts } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <VendorPaymentForm vendors={vendors} bills={bills} accounts={accounts} />
        </main>
    )
}
