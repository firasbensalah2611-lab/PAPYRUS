"use client";
import { useEffect } from "react";
import { useT } from "@/i18n/client";
import { Button, Empty } from "@/components/ui";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => console.error(error.digest ?? "page error"), [error]);
  return <main className="wrap py-16 font-body"><Empty title={t("crash.title")} sub={t("err.GENERIC")}><Button onClick={reset}>{t("crash.retry")}</Button></Empty></main>;
}
