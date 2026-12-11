import { getDictionary } from "../../../../dictionaries";
import { AdminWatchEditor } from "../../../../../components/admin/AdminWatchEditor";

export default async function NewWatchPage({
  params,
  searchParams: searchParamsPromise,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  const searchParams = await searchParamsPromise;
  const dict = await getDictionary(lang);
  const watchId = typeof searchParams.id === "string" && searchParams.id ? searchParams.id : undefined;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl md:text-3xl font-serif text-ariwatch-black mb-8">{watchId ? dict.admin.edit : dict.admin.addNew}</h1>
      <div className="bg-white p-6 md:p-8 rounded-md border border-gray-200">
        <AdminWatchEditor lang={lang} dict={dict} watchId={watchId} />
      </div>
    </div>
  );
}
