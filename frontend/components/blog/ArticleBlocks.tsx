import type { Watch } from '../../types';
import type { BlogBlock } from '../../services/blog.service';
import { BlogProduct } from './BlogProduct';

function renderTextBlock(text: string, key: number) {
  const lines = text.split('\n');
  let heading: string | null = null;
  let bodyLines = lines;

  if (lines[0]?.startsWith('## ')) {
    heading = lines[0].slice(3).trim();
    bodyLines = lines.slice(1).filter(line => line.trim().length > 0);
  }

  const sections: Array<{ type: 'p' | 'ul'; items: string[] }> = [];
  for (const rawLine of bodyLines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('- ')) {
      const last = sections[sections.length - 1];
      if (last && last.type === 'ul') last.items.push(line.slice(2).trim());
      else sections.push({ type: 'ul', items: [line.slice(2).trim()] });
    } else {
      sections.push({ type: 'p', items: [line] });
    }
  }

  return (
    <div key={key} className="space-y-4">
      {heading && (
        <h2 className="font-serif text-xl md:text-2xl text-ariwatch-black pt-4 mb-1 leading-snug">
          {heading}
        </h2>
      )}
      {sections.map((section, idx) =>
        section.type === 'ul' ? (
          <ul key={idx} className="list-disc ps-6 space-y-2 text-gray-700 leading-8">
            {section.items.map((item, itemIdx) => (
              <li key={itemIdx}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={idx} className="whitespace-pre-wrap break-words text-gray-700 leading-8">
            {section.items[0]}
          </p>
        ),
      )}
    </div>
  );
}

export function ArticleBlocks({
  blocks,
  lang,
  products,
}: {
  blocks: BlogBlock[];
  lang: string;
  products: Map<string, Watch | null>;
}) {
  const fa = lang === 'fa';
  return (
    <div className="mt-10 space-y-7 leading-8 text-gray-700">
      {blocks.map((block, index) => {
        if (block.type === 'text') return renderTextBlock(block.text, index);
        const watch = products.get(block.watchId);
        return watch ? (
          <BlogProduct key={index} lang={lang} watch={watch} />
        ) : (
          <p key={index} className="text-sm text-gray-500">
            {fa ? 'این محصول اکنون در دسترس نیست.' : 'This product is currently unavailable.'}
          </p>
        );
      })}
    </div>
  );
}
