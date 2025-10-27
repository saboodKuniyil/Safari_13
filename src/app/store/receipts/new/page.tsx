
import { CreateGrnForm } from "@/components/store/create-grn-form";
import { getBills, getProducts } from "@/lib/db";

async function getData() {
    const [bills, products] = await Promise.all([
        getBills(),
        getProducts()
    ]);
    return { bills, products };
}

export default async function NewGrnPage() {
    const { bills, products } = await getData();

    return (
        <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateGrnForm bills={bills} products={products} />
        </div>
    );
}
