import Link from 'next/link';

export type StoryChapterKey = 'arashKhandan' | 'melina' | 'company' | 'behindTheScenes';

export function StoryArticleView({
  content,
  chapterKey,
  lang,
}: {
  content: any;
  chapterKey: StoryChapterKey;
  lang: string;
}) {
  const fa = lang === 'fa';
  const chapter = content.chapters[chapterKey];
  const others = (Object.entries(content.chapters) as Array<[StoryChapterKey, any]>)
    .filter(([key]) => key !== chapterKey)
    .map(([, item]) => item);

  return (
    <div className="w-full min-h-screen bg-white pt-20 md:pt-32 pb-16 md:pb-24">
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 md:px-12">
        <Link
          href={`/${lang}/story`}
          className="inline-block mb-8 md:mb-12 text-xs font-bold tracking-widest text-ariwatch-gray hover:text-ariwatch-black uppercase transition-colors"
        >
          {fa ? '→ بازگشت به درباره ما' : '← Back to About AriWatch'}
        </Link>

        <header className="mb-10 md:mb-14">
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-4 block">
            {chapter.tag}
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif text-ariwatch-black leading-tight mb-4">
            {chapter.title}
          </h1>
          <p className="text-base md:text-lg text-ariwatch-gray leading-8">
            {chapter.summary}
          </p>
        </header>

        <div className="w-full aspect-[16/9] md:aspect-[21/9] bg-[#f4f4f4] mb-10 md:mb-14 overflow-hidden border border-gray-100 shadow-sm">
          <img src={chapter.image} alt={chapter.title} className="w-full h-full object-cover" />
        </div>

        <div className="space-y-6 md:space-y-7 text-ariwatch-gray text-base md:text-lg leading-[2.1] mb-12">
          {chapter.paragraphs.map((paragraph: string) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>

        <div className="bg-ariwatch-cream border border-gray-100 p-6 md:p-8 mb-12">
          <h2 className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-4">
            {fa ? 'نکات کلیدی' : 'Key Principles'}
          </h2>
          <ul className="space-y-3 text-sm md:text-base text-ariwatch-black leading-7 list-disc ps-5">
            {chapter.highlights.map((item: string) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`/${lang}${chapter.ctaHref}`} className="bg-ariwatch-black text-white px-6 py-3 text-xs font-bold">
              {chapter.ctaLabel}
            </Link>
            <Link href={`/${lang}/support`} className="border border-ariwatch-black bg-white px-6 py-3 text-xs font-bold">
              {fa ? 'راهنمای خرید' : 'BUYING GUIDE'}
            </Link>
          </div>
        </div>

        <section className="border-t border-gray-200 pt-10">
          <h2 className="font-serif text-xl md:text-2xl text-ariwatch-black mb-6">
            {fa ? 'سایر فصل‌های دنیای آری‌واچ' : 'More Chapters from AriWatch'}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {others.map((item: { slug: string; tag: string; title: string }) => (
              <Link
                key={item.slug}
                href={`/${lang}/story/${item.slug}`}
                className="border border-gray-200 hover:border-ariwatch-black transition-colors p-5 bg-white"
              >
                <span className="text-[10px] font-bold tracking-widest text-ariwatch-red uppercase block mb-2">
                  {item.tag}
                </span>
                <span className="font-serif text-base text-ariwatch-black leading-snug block">
                  {item.title}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
