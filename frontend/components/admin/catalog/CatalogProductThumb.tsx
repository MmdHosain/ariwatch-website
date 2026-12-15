"use client";

import { useState } from "react";
import { Watch } from "../../../types";
import { localMediaUrl } from "../../../services/media";
import { isValidImageReference } from "../../../services/catalog/productHealth";

export function CatalogProductThumb({ watch, isFa }: { watch: Watch; isFa: boolean }) {
  const [broken, setBroken] = useState(false);
  const src = isValidImageReference(watch.imageUrl) ? localMediaUrl(watch.imageUrl) : "";

  if (!src || broken) {
    return (
      <div
        className="w-12 h-12 rounded-md border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center shrink-0 text-[10px] text-gray-400 text-center px-1"
        title={isFa ? "بدون تصویر معتبر" : "No valid image"}
      >
        {isFa ? "بی‌تصویر" : "No img"}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={watch.name}
      onError={() => setBroken(true)}
      className="w-12 h-12 rounded-md object-cover border border-gray-200 bg-gray-50 shrink-0"
    />
  );
}
