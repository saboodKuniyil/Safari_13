

import { getCustomers, getProducts, getProjects, getEstimations } from "@/lib/db";
import { CreateQuotationForm } from "@/components/sales/create-quotation-form";
import type { Customer, Product, Project, Estimation } from "@/lib/db";

async function getData() {
    const [customers, products, projects, estimations] = await Promise.all([
        getCustomers(),
        getProducts(),
        getProjects(),
        getEstimations(),
    ]);
    return { customers, products, projects, estimations };
}


export default async function NewQuotationPage() {
    const { customers, products, projects, estimations } = await getData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateQuotationForm 
                customers={customers} 
                products={products} 
                projects={projects}
                estimations={estimations}
            />
        </main>
    )
}
