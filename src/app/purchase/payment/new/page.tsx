
import { VendorPaymentForm } from "@/components/purchase/vendor-payment-form";
import { getVendors, getBills, getAccounts, getCustomers, getEmployees, getPurchasePayments } from "@/lib/db";
import type { Vendor, Bill, Account, Customer, Employee, PurchasePayment } from "@/lib/db";

async function getData() {
    const [vendors, bills, accounts, customers, employees, allPayments] = await Promise.all([
        getVendors(),
        getBills(),
        getAccounts(),
        getCustomers(),
        getEmployees(),
        getPurchasePayments(),
    ]);
    return { vendors, bills, accounts, customers, employees, allPayments };
}


export default async function NewVendorPaymentPage() {
    const { vendors, bills, accounts, customers, employees, allPayments } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <VendorPaymentForm 
                vendors={vendors} 
                bills={bills} 
                accounts={accounts}
                customers={customers}
                employees={employees}
                allPayments={allPayments}
            />
        </main>
    )
}
