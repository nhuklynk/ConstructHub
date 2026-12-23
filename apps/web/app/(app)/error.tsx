"use client";

import Link from "next/link";
import { ErrorNote } from "@/components/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { useT } from "@/hooks/use-t";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="text-2xl font-semibold">{t("error.pageTitle")}</h1>
      <ErrorNote>{t("error.pageText")}</ErrorNote>
      <div className="flex gap-2">
        <Button onClick={() => retry()}>{t("common.retry")}</Button>
        <Link href="/projects" className={buttonVariants({ variant: "outline" })}>
          {t("error.backToProjects")}
        </Link>
      </div>
    </div>
  );
}
