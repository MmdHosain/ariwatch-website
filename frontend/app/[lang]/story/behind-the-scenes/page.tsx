import { getDictionary } from '../../../dictionaries';
import { pageMetadata } from '../../../../services/seo';
import { StoryArticleView } from '../../../../components/story/StoryArticleView';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);
  const chapter = dict.storyContent.chapters.behindTheScenes;
  return pageMetadata(lang, '/story/behind-the-scenes', `${chapter.title} | Ariwatch`, chapter.summary);
}

export default async function BehindTheScenesPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);
  return <StoryArticleView content={dict.storyContent} chapterKey="behindTheScenes" lang={lang} />;
}
