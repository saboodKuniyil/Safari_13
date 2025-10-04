
import { ReceivePaymentForm } from "@/components/sales/receive-payment-form";
import { getCustomers, getInvoices, getAccounts, getVendors, getEmployees, getPayments } from "@/lib/db";
import type { Customer, Invoice, Account, Vendor, Employee, Payment } from "@/lib/db";

async function getData() {
    const [customers, invoices, accounts, vendors, employees, allPayments] = await Promise.all([
        getCustomers(),
        getInvoices(),
        getAccounts(),
        getVendors(),
        getEmployees(),
        getPayments(),
    ]);
    return { customers, invoices, accounts, vendors, employees, allPayments };
}


export default async function NewPaymentPage() {
    const { customers, invoices, accounts, vendors, employees, allPayments } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <ReceivePaymentForm 
                customers={customers} 
                invoices={invoices} 
                accounts={accounts} 
                vendors={vendors}
                employees={employees}
                allPayments={allPayments}
            />
        </main>
    )
}
