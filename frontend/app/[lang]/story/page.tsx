import { getDictionary } from '../../dictionaries';
import { pageMetadata } from '../../../services/seo';
import { StoryOverviewSections } from '../../../components/story/StoryOverviewSections';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  return pageMetadata(
    lang,
    '/story',
    lang === 'fa' ? 'درباره ما و داستان آری‌واچ | آری‌واچ' : 'About AriWatch & Our Story | Ariwatch',
    lang === 'fa'
      ? 'آشنایی با چشم‌انداز آری‌واچ، شرکت آرش آریا راد، چهار استاندارد شفافیت و اصالت، و مسیر تامین تا تحویل بیمه‌شده.'
      : 'Learn about AriWatch, Arash Ariya Rad Company, our four transparency standards, and our journey from sourcing to insured delivery.',
  );
}

export default async function StoryPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);
  const content = dict.storyContent;

  return (
    <div className="w-full min-h-screen bg-white pt-20 md:pt-32 pb-16 md:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-12">
        <header className="text-center mb-10 md:mb-16">
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-4 block">
            {content.kicker}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif text-ariwatch-black mb-5 leading-tight">
            {content.title}
          </h1>
          <p className="text-ariwatch-gray text-sm md:text-lg max-w-2xl mx-auto leading-8">
            {content.subtitle}
          </p>
        </header>

        <div className="w-full aspect-[16/9] bg-[#f4f4f4] mb-12 md:mb-16 overflow-hidden border border-gray-100 shadow-sm">
          <img src={content.heroImage} alt={content.title} className="w-full h-full object-cover" />
        </div>

        <StoryOverviewSections content={content} lang={lang} />
      </div>
    </div>
  );
}
