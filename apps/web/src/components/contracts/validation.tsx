"use client";

import { useState, useTransition } from "react";
import { Loader2Icon, ScanSearchIcon } from "lucide-react";
import { ErrorNote, SuccessNote } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FindingCounts, FindingList } from "@/components/findings";
import type { Dossier, Finding } from "@/types";
import { reviewDossier } from "@/services/actions";
import { useT } from "@/hooks/use-t";

/** What is wrong with the dossier: rule findings always, AI suggestions on request. */
export function ValidationCard({
  base,
  dossier,
  findings,
  canReview,
}: {
  base: string;
  dossier: Dossier;
  findings: Finding[];
  canReview: boolean;
}) {
  const t = useT();
  const [aiFindings, setAiFindings] = useState<Finding[] | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [, , projectId = "", , contractId = ""] = base.split("/");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("nav.dossierCheck")}</CardTitle>
        <CardDescription>{t("validation.description")}</CardDescription>
        {canReview && (
          <CardAction>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(undefined);
                  const result = await reviewDossier(projectId, contractId);
                  if (result.error || !result.findings) return setError(result.error ?? t("validation.analyseFailed"));
                  setAiFindings(result.findings);
                })
              }
            >
              {pending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
              {pending ? t("validation.analysing") : t("validation.analyse")}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-4">
        {error && <ErrorNote>{error}</ErrorNote>}
        {findings.length === 0 ? (
          <SuccessNote>{t("validation.clean")}</SuccessNote>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <FindingCounts findings={findings} />
            </div>
            <FindingList findings={findings} items={dossier.items} />
          </>
        )}
        {aiFindings && (
          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">{t("validation.aiTitle")}</h3>
            <p className="text-xs text-muted-foreground">
              {t("validation.aiNote")}
            </p>
            {aiFindings.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("validation.aiClean")}</p>
            ) : (
              <FindingList findings={aiFindings} items={dossier.items} />
            )}
          </section>
        )}
      </CardContent>
    </Card>
  );
}
