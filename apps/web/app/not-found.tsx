import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">{t("error.notFoundTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("error.notFoundText")}</p>
      <Link href="/projects" className={buttonVariants()}>
        {t("error.backToProjects")}
      </Link>
    </main>
  );
}
