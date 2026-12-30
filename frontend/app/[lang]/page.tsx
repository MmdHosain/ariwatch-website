import { getDictionary } from "../dictionaries";
import { HeroSection } from "../../components/home/HeroSection";
import { BuyingPathsSection } from "../../components/home/BuyingPathsSection";
import { BrandMarquee } from "../../components/home/BrandMarquee";
import { CategorySpotlight } from "../../components/home/CategorySpotlight";
import { HighCopyShowcase } from "../../components/home/HighCopyShowcase";
import { CustomOrderBanner } from "../../components/home/CustomOrderBanner";
import { CategorisedLookbook } from "../../components/home/CategorisedLookbook";
import { EditorialSlider } from "../../components/home/EditorialSlider";
import { ShopByBrandBanner } from "../../components/home/ShopByBrandBanner";
import { BrandStoryTeaser } from "../../components/home/BrandStoryTeaser";
import { SaleOffers } from "../../components/home/SaleOffers";
import { InstagramPosts } from "../../components/home/InstagramPosts";
import { watchService } from "../../services/watch.service";
import { getStorefrontSettings } from "../../services/store-settings";
import { getStorefrontMediaFiles } from "../../services/storefront-media";
import { homeJsonLd, homeMetadata, safeJsonLd } from "../../services/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  return homeMetadata(requestedLang === "en" ? "en" : "fa");
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  const dict = await getDictionary(lang);
  const [watches, settings, mediaFiles] = await Promise.all([watchService.getAll(), getStorefrontSettings(), getStorefrontMediaFiles()]);
  const isFa = lang === 'fa';
  const sf = settings.storefront;
  const socialUrls = [
    sf.footer.showInstagram ? sf.footer.instagramUrl : '',
    sf.footer.showTelegram ? sf.footer.telegramUrl : '',
    sf.footer.showBale ? sf.footer.baleUrl : '',
    sf.footer.showRubika ? sf.footer.rubikaUrl : '',
  ].filter(Boolean);

  return (
    <div className="flex flex-col w-full">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(homeJsonLd(lang, socialUrls)) }} />
      <HeroSection lang={lang} dict={dict} isFa={isFa} heroStyle={settings.heroStyle} config={sf.hero} mediaFiles={mediaFiles} />
      <div className="relative z-10 bg-white shadow-[0_-25px_60px_rgba(0,0,0,0.3)]">
        <BuyingPathsSection lang={lang} dict={dict} isFa={isFa} config={sf.buyingPaths} />
        {sf.spotlights.showSaleOffers && <SaleOffers watches={watches} lang={lang} dict={dict} />}
        <section className="max-w-[1440px] mx-auto px-6 md:px-12 py-16 md:py-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center bg-[#f8f8f8] p-8 md:p-14">
            <div data-reveal="media" className="aspect-[4/5] w-full overflow-hidden bg-[#f4f4f4]">
              <img src="/images/editorial-portrait.jpg" alt={isFa ? "استایل ساعت‌های آری‌واچ" : "ARIWATCH Editorial Style"} className="w-full h-full object-cover" />
            </div>
            <div data-reveal="up" data-reveal-delay="1" className={isFa ? "text-right" : "text-left"} dir={isFa ? "rtl" : "ltr"}>
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-ariwatch-red mb-3">
                {isFa ? "انتخاب کلکسیونرها" : "COLLECTOR'S CHOICE"}
              </p>
              <h2 className="text-3xl md:text-4xl font-serif text-ariwatch-black mb-5 leading-tight">
                {isFa ? "اصالت و دقت در هر جزئیات" : "Precision & Craft in Every Detail"}
              </h2>
              <p className="text-sm md:text-base text-ariwatch-gray leading-relaxed mb-8">
                {isFa ? "ساعت‌هایی که برای استایل روزمره و موقعیت‌های خاص طراحی شده‌اند؛ ترکیبی از ظرافت کلاسیک و مهندسی مدرن." : "Timepieces crafted for both everyday elegance and defining moments, uniting classic proportions with modern engineering."}
              </p>
              <a href={`/${lang}/watches`} className="inline-block bg-ariwatch-black text-white px-8 py-3.5 text-xs font-bold tracking-[0.18em] uppercase hover:bg-ariwatch-red transition-colors">
                {isFa ? "مشاهده ساعت‌ها" : "EXPLORE WATCHES"}
              </a>
            </div>
          </div>
        </section>
        <EditorialSlider lang={lang} dict={dict} isFa={isFa} config={sf.editorial} mediaFiles={mediaFiles} />
        <CategorisedLookbook lang={lang} dict={dict} isFa={isFa} config={sf.lookbook} mediaFiles={mediaFiles} />
        {sf.spotlights.showOriginalSpotlight && <CategorySpotlight lang={lang} dict={dict} isFa={isFa} config={sf.spotlights} />}
        {sf.spotlights.showHighCopyShowcase && <HighCopyShowcase lang={lang} dict={dict} isFa={isFa} config={sf.spotlights} />}
        {sf.spotlights.showCustomOrderBanner && <CustomOrderBanner lang={lang} dict={dict} isFa={isFa} />}
        {sf.spotlights.showShopByBrand && <ShopByBrandBanner lang={lang} dict={dict} />}
        {sf.spotlights.showBrandMarquee && <BrandMarquee lang={lang} dict={dict} isFa={isFa} />}
        <BrandStoryTeaser lang={lang} dict={dict} isFa={isFa} config={sf.storyGrid} mediaFiles={mediaFiles} />
        {sf.spotlights.showInstagram && <InstagramPosts lang={lang} />}
      </div>
    </div>
  );
}
