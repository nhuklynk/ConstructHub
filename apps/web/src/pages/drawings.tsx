import { PageHeader } from "@/components/page";
import { DrawingCheck } from "@/components/drawings/drawing-check";
import { getT } from "@/lib/i18n/server";

export default async function DrawingsPage() {
  const t = await getT();
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <PageHeader title={t("nav.drawingCheck")} description={t("drawing.description")} />
      <DrawingCheck />
    </div>
  );
}
