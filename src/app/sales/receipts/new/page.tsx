
import { ReceivePaymentForm } from "@/components/sales/receive-payment-form";
import { getCustomers, getInvoices, getAccounts } from "@/lib/db";
import type { Customer, Invoice, Account } from "@/lib/db";

async function getData() {
    const [customers, invoices, accounts] = await Promise.all([
        getCustomers(),
        getInvoices(),
        getAccounts(),
    ]);
    return { customers, invoices, accounts };
}


export default async function NewPaymentPage() {
    const { customers, invoices, accounts } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <ReceivePaymentForm customers={customers} invoices={invoices} accounts={accounts} />
        </main>
    )
}
