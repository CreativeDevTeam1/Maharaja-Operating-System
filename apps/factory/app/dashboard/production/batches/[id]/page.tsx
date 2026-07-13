import { ProductionBatchesPage } from "@/features/production-batches/ui/production-batches-page";

export default async function ProductionBatchDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionBatchesPage initialBatchId={id} />;
}
