import { getDictionary } from '../../../dictionaries';
import { pageMetadata } from '../../../../services/seo';
import { StoryArticleView } from '../../../../components/story/StoryArticleView';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);
  const chapter = dict.storyContent.chapters.company;
  return pageMetadata(lang, '/story/company', `${chapter.title} | Ariwatch`, chapter.summary);
}

export default async function CompanyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);
  return <StoryArticleView content={dict.storyContent} chapterKey="company" lang={lang} />;
}
