import { getDictionary } from "../../dictionaries";
import { AdminAccess } from "../../../components/admin/AdminAccess";
import { AdminNavigation, AdminSection } from "../../../components/admin/AdminNavigation";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  const dict = await getDictionary(lang);
  const isFa = lang === "fa";

  return (
    <AdminAccess lang={lang} dict={dict}>
      <div className="min-h-[70vh] bg-gray-50 flex flex-col md:flex-row">
        <aside className="w-full md:w-56 md:shrink-0 bg-ariwatch-black text-white p-5 flex flex-col gap-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="w-9 h-9 bg-ariwatch-red flex items-center justify-center font-serif text-lg shrink-0">A</div>
            <div className="min-w-0">
              <h2 className="font-serif tracking-widest text-sm">{isFa ? "مدیریت" : "ADMIN"}</h2>
              <p className="text-[11px] text-gray-400 truncate">{dict.admin.dashboard}</p>
            </div>
          </div>
          <AdminNavigation lang={lang} />
        </aside>
        <section className="min-w-0 flex-1 p-4 md:p-8"><AdminSection lang={lang}>{children}</AdminSection></section>
      </div>
    </AdminAccess>
  );
}
