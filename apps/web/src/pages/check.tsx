import { PageHeader } from "@/components/page";
import { api } from "@/services/api";
import type { Sandbox } from "@/types";
import { DossierCheck } from "@/components/check/dossier-check";
import { getT } from "@/lib/i18n/server";

export default async function CheckPage() {
  const t = await getT();
  const sandbox = await api<Sandbox>("/sandbox");
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6">
      <PageHeader
        title={t("nav.dossierCheck")}
        description={t("check.description", {
          checklist: `${sandbox.template.code} v${sandbox.template.version}`,
        })}
      />
      <DossierCheck sandbox={sandbox} />
    </div>
  );
}
