import Link from 'next/link';

export function GuideCareAndFaq({ guide, lang }: { guide: any; lang: string }) {
  const { care, faqs } = guide;

  return (
    <div className="space-y-16 md:space-y-20 mt-16 md:mt-20">
      <section id="care" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {care.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-6">
          {care.title}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {care.items.map((item: { title: string; body: string }) => (
            <div key={item.title} className="border border-gray-200 p-5 bg-white">
              <h3 className="font-bold text-sm text-ariwatch-black mb-2">{item.title}</h3>
              <p className="text-xs text-gray-600 leading-6">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {faqs.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-6">
          {faqs.title}
        </h2>
        <div className="divide-y divide-gray-200 border-y border-gray-200">
          {faqs.items.map((item: { q: string; a: string }) => (
            <div key={item.q} className="py-5">
              <h3 className="text-sm md:text-base font-bold text-ariwatch-black mb-2 leading-7">
                {item.q}
              </h3>
              <p className="text-sm text-ariwatch-gray leading-8">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ariwatch-cream border border-gray-100 p-8 md:p-10 text-center">
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-3">
          {faqs.ctaTitle}
        </h2>
        <p className="text-sm text-gray-600 max-w-xl mx-auto leading-7 mb-7">
          {faqs.ctaBody}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/${lang}/concierge`} className="bg-ariwatch-black text-white px-6 py-3 text-xs font-bold">
            {faqs.ctaConcierge}
          </Link>
          <Link href={`/${lang}/blog`} className="border border-ariwatch-black px-6 py-3 text-xs font-bold">
            {faqs.ctaJournal}
          </Link>
          <Link href={`/${lang}/watches?category=original`} className="border border-gray-300 bg-white px-6 py-3 text-xs font-bold">
            {faqs.ctaWatches}
          </Link>
        </div>
      </section>
    </div>
  );
}
