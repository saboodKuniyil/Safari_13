

import { CreateEstimationForm } from "@/components/sales/create-estimation-form";
import { getCustomers, getProducts, getEstimations, getEmployees, getPositions } from "@/lib/db";
import type { Customer, Product, Estimation, Employee, Position } from "@/lib/db";

async function getData() {
    const [customers, products, estimations, employees, positions] = await Promise.all([
        getCustomers(),
        getProducts(),
        getEstimations(),
        getEmployees(),
        getPositions()
    ]);
    return { customers, products, estimations, employees, positions };
}


export default async function NewEstimationPage() {
    const { customers, products, estimations, employees, positions } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateEstimationForm customers={customers} estimations={estimations} employees={employees} positions={positions} />
        </main>
    )
}

