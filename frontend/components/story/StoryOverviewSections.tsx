import Link from 'next/link';

export function StoryOverviewSections({ content, lang }: { content: any; lang: string }) {
  const chapters = Object.values(content.chapters) as Array<{
    slug: string;
    tag: string;
    title: string;
    summary: string;
    image: string;
  }>;

  return (
    <div className="space-y-16 md:space-y-24">
      <section className="max-w-3xl mx-auto">
        <h2 className="font-serif text-2xl md:text-4xl text-ariwatch-black mb-6">
          {content.manifesto.heading}
        </h2>
        <div className="space-y-6 text-ariwatch-gray text-base md:text-lg leading-[2.1]">
          {content.manifesto.paragraphs.map((paragraph: string) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-8 text-center">
          {content.pillarsTitle}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {content.pillars.map((pillar: { num: string; title: string; body: string }) => (
            <div key={pillar.num} className="border border-gray-200 p-6 bg-white">
              <span className="text-xs font-bold tracking-widest text-ariwatch-red block mb-3">
                {pillar.num}
              </span>
              <h3 className="font-bold text-sm text-ariwatch-black mb-2 leading-6">{pillar.title}</h3>
              <p className="text-xs text-gray-600 leading-6">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ariwatch-cream border border-gray-100 p-6 sm:p-10 md:p-12">
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-8 text-center">
          {content.processTitle}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {content.processSteps.map((item: { step: string; title: string; body: string }) => (
            <div key={item.step} className="bg-white border border-gray-100 p-5">
              <span className="text-[11px] font-bold tracking-widest text-ariwatch-red uppercase block mb-2">
                {item.step}
              </span>
              <h3 className="font-bold text-sm text-ariwatch-black mb-2">{item.title}</h3>
              <p className="text-xs text-gray-600 leading-6">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="text-center mb-10">
          <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-3">
            {content.chaptersTitle}
          </h2>
          <p className="text-sm text-ariwatch-gray max-w-xl mx-auto leading-7">
            {content.chaptersIntro}
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {chapters.map(chapter => (
            <Link
              key={chapter.slug}
              href={`/${lang}/story/${chapter.slug}`}
              className="group border border-gray-200 hover:border-ariwatch-black transition-colors bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-gray-100 overflow-hidden">
                <img
                  src={chapter.image}
                  alt={chapter.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <span className="text-[10px] font-bold tracking-widest text-ariwatch-red uppercase mb-2">
                  {chapter.tag}
                </span>
                <h3 className="font-serif text-xl md:text-2xl text-ariwatch-black mb-3 group-hover:text-ariwatch-red transition-colors">
                  {chapter.title}
                </h3>
                <p className="text-sm text-gray-600 leading-7">{chapter.summary}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-gray-200 pt-12 text-center">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {content.companyProfile.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-4">
          {content.companyProfile.title}
        </h2>
        <p className="text-sm md:text-base text-ariwatch-gray max-w-2xl mx-auto leading-8 mb-8">
          {content.companyProfile.body}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/${lang}/story/company`} className="bg-ariwatch-black text-white px-6 py-3 text-xs font-bold">
            {content.companyProfile.ctaStory}
          </Link>
          <Link href={`/${lang}/support`} className="border border-ariwatch-black px-6 py-3 text-xs font-bold">
            {content.companyProfile.ctaGuide}
          </Link>
          <Link href={`/${lang}/blog`} className="border border-gray-300 px-6 py-3 text-xs font-bold">
            {content.companyProfile.ctaJournal}
          </Link>
          <Link href={`/${lang}/concierge`} className="border border-gray-300 px-6 py-3 text-xs font-bold">
            {content.companyProfile.ctaConcierge}
          </Link>
        </div>
      </section>
    </div>
  );
}
