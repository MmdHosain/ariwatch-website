import Link from 'next/link';

export function GuideHeroNav({ guide }: { guide: any }) {
  return (
    <header className="text-center mb-12 md:mb-16">
      <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-4">
        {guide.kicker}
      </p>
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-ariwatch-black mb-5 leading-tight">
        {guide.title}
      </h1>
      <p className="text-ariwatch-gray text-sm md:text-base max-w-2xl mx-auto leading-8 mb-8">
        {guide.subtitle}
      </p>
      <nav aria-label={guide.title} className="flex flex-wrap justify-center gap-2.5 border-y border-gray-100 py-4">
        {guide.nav.map((item: { id: string; label: string }) => (
          <Link
            key={item.id}
            href={`#${item.id}`}
            className="text-xs font-medium px-4 py-2 border border-gray-200 hover:border-ariwatch-black hover:bg-ariwatch-black hover:text-white transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
