"use client";

import { Loader2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/hooks/use-t";
import type { DossierDocument } from "@/types";

/** Whether AI still has to finish with the document. */
export const processingActive = (doc: DossierDocument) => doc.processing === "NOT_STARTED" || doc.processing === "PROCESSING";

/** Where AI's reading stands. Once a person confirmed the document, its outcome no longer matters. */
export function ProcessingBadge({ doc }: { doc: DossierDocument }) {
  const t = useT();
  if (processingActive(doc)) {
    return (
      <Badge variant="outline">
        <Loader2Icon aria-hidden className="animate-spin" />
        {t(doc.processing === "PROCESSING" ? "document.aiReading" : "document.aiWaiting")}
      </Badge>
    );
  }
  if (doc.status === "CONFIRMED") return null;
  if (doc.processing === "PASSED") return <Badge variant="outline">{t("document.aiPassed")}</Badge>;
  if (doc.processing === "NEEDS_REVIEW") return <Badge variant="warning">{t("document.needsReview")}</Badge>;
  if (doc.processing === "FAILED") return <Badge variant="destructive">{t("document.aiFailed")}</Badge>;
  return null;
}
