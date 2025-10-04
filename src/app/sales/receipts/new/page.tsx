
import { ReceivePaymentForm } from "@/components/sales/receive-payment-form";
import { getCustomers, getInvoices, getAccounts, getVendors, getEmployees } from "@/lib/db";
import type { Customer, Invoice, Account, Vendor, Employee } from "@/lib/db";

async function getData() {
    const [customers, invoices, accounts, vendors, employees] = await Promise.all([
        getCustomers(),
        getInvoices(),
        getAccounts(),
        getVendors(),
        getEmployees(),
    ]);
    return { customers, invoices, accounts, vendors, employees };
}


export default async function NewPaymentPage() {
    const { customers, invoices, accounts, vendors, employees } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <ReceivePaymentForm 
                customers={customers} 
                invoices={invoices} 
                accounts={accounts} 
                vendors={vendors}
                employees={employees}
            />
        </main>
    )
}
