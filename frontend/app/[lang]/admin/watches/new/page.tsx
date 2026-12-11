import { getDictionary } from "../../../../dictionaries";
import { AdminWatchEditor } from "../../../../../components/admin/AdminWatchEditor";
import { parseWatchEditorSection } from "../../../../../components/admin/watchFormModel";

export default async function NewWatchPage({
  params,
  searchParams: searchParamsPromise,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ id?: string; section?: string }>;
}) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  const searchParams = await searchParamsPromise;
  const dict = await getDictionary(lang);
  const watchId = typeof searchParams.id === "string" && searchParams.id ? searchParams.id : undefined;
  const initialSection = parseWatchEditorSection(
    typeof searchParams.section === "string" ? searchParams.section : undefined,
  );

  return (
    <div className="max-w-[1440px] mx-auto">
      <AdminWatchEditor
        lang={lang}
        dict={dict}
        watchId={watchId}
        initialSection={initialSection}
      />
    </div>
  );
}
