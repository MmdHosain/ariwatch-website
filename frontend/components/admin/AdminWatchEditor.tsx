"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Watch } from "../../types";
import { watchService } from "../../services/watch.service";
import { WatchEditorSection } from "../../services/catalog/productHealth";
import { WatchForm } from "./WatchForm";

export function AdminWatchEditor({
  lang,
  dict,
  watchId,
  initialSection = "basics",
}: {
  lang: string;
  dict: any;
  watchId?: string;
  initialSection?: WatchEditorSection;
}) {
  const isFa = lang === "fa";
  const [watch, setWatch] = useState<Watch | null>(null);
  const [loading, setLoading] = useState(Boolean(watchId));
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!watchId) {
      setWatch(null);
      setLoading(false);
      setError("");
      setNotFound(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    setNotFound(false);
    watchService
      .getByIdAdmin(watchId)
      .then((item) => {
        if (!active) return;
        if (!item) setNotFound(true);
        else setWatch(item);
      })
      .catch(() => {
        if (active) {
          setError(
            isFa
              ? "بارگذاری محصول انجام نشد. دوباره تلاش کنید."
              : "Could not load the product. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [watchId, isFa]);

  if (loading) {
    return (
      <div role="status" className="bg-white border border-gray-200 rounded-lg p-8 text-gray-500 text-sm">
        {isFa ? "در حال بارگذاری اطلاعات محصول…" : "Loading product details…"}
      </div>
    );
  }

  if (error || notFound) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-8">
        <p role="alert" className="text-gray-700 text-sm">
          {error || (isFa ? "این محصول پیدا نشد." : "This product could not be found.")}
        </p>
        <Link
          href={`/${lang}/admin`}
          className="inline-block mt-4 text-sm font-medium text-ariwatch-red underline"
        >
          {isFa ? "بازگشت به محصولات" : "Back to products"}
        </Link>
      </div>
    );
  }

  return (
    <WatchForm
      key={watch?.id || "new"}
      lang={lang}
      dict={dict}
      initialData={watch}
      initialSection={initialSection}
    />
  );
}
