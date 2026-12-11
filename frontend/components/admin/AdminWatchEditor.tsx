"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Watch } from "../../types";
import { watchService } from "../../services/watch.service";
import { WatchForm } from "./WatchForm";

export function AdminWatchEditor({ lang, dict, watchId }: { lang: string; dict: any; watchId?: string }) {
  const isFa = lang === "fa";
  const [watch, setWatch] = useState<Watch | null>(null);
  const [loading, setLoading] = useState(Boolean(watchId));
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!watchId) return;
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    watchService.getByIdAdmin(watchId)
      .then((item) => {
        if (!active) return;
        if (!item) setNotFound(true);
        else setWatch(item);
      })
      .catch(() => {
        if (active) setError(isFa ? "بارگذاری محصول انجام نشد. دوباره تلاش کنید." : "Could not load the product. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [watchId, isFa]);

  if (loading) return <p role="status" className="p-4 text-gray-500">{isFa ? "در حال بارگذاری…" : "Loading…"}</p>;
  if (error || notFound) {
    return (
      <div>
        <p role="alert" className="text-gray-600">{error || (isFa ? "این محصول پیدا نشد." : "This product could not be found.")}</p>
        <Link href={`/${lang}/admin`} className="inline-block mt-5 text-sm text-ariwatch-red underline">{isFa ? "بازگشت به محصولات" : "Back to products"}</Link>
      </div>
    );
  }
  return <WatchForm key={watch?.id || "new"} lang={lang} dict={dict} initialData={watch} />;
}
