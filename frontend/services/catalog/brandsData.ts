export interface BrandDefinition {
  slug: string;
  nameEn: string;
  nameFa: string;
  originEn: string;
  originFa: string;
  skuPrefix: string;
  matchTerms: string[];
  seoTitleFa: string;
  seoTitleEn: string;
  seoDescriptionFa: string;
  seoDescriptionEn: string;
  introFa: string;
  introEn: string;
}

export const BRAND_CATALOG: BrandDefinition[] = [
  {
    slug: 'omega', nameEn: 'Omega', nameFa: 'امگا', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'OMEGA',
    matchTerms: ['omega', 'امگا'],
    seoTitleFa: 'خرید ساعت امگا اورجینال | قیمت روز و مشاوره | آری‌واچ',
    seoTitleEn: 'Original Omega Watches | Price & Consultation | AriWatch',
    seoDescriptionFa: 'مجموعه ساعت‌های امگا اورجینال شامل اسپیدمستر مون‌واچ، سی‌مستر دایور ۳۰۰M، آکوا ترا و کانستلیشن با تضمین اصالت.',
    seoDescriptionEn: 'Explore authentic Omega watches including Speedmaster Moonwatch, Seamaster Diver 300M, Aqua Terra, and Constellation.',
    introFa: 'امگا از اصیل‌ترین برندهای سوئیسی با میراث اسپیدمستر و سی‌مستر است؛ مجموعه‌ای از مدل‌های کوآکسیال مستر کرنومتر با تضمین اصالت و امکان استعلام مستقیم.',
    introEn: 'Omega pairs historic watchmaking with Co-Axial Master Chronometer precision across Speedmaster, Seamaster, De Ville, and Constellation.',
  },
  {
    slug: 'rolex', nameEn: 'Rolex', nameFa: 'رولکس', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'ROLEX',
    matchTerms: ['rolex', 'رولکس'],
    seoTitleFa: 'خرید ساعت رولکس اورجینال | قیمت و استعلام | آری‌واچ',
    seoTitleEn: 'Original Rolex Watches | Price & Inquiry | AriWatch',
    seoDescriptionFa: 'مشاهده و استعلام قیمت ساعت‌های رولکس اورجینال از جمله سابمارینر دیت و دیت‌جاست ۴۱ میلی‌متری در آری‌واچ.',
    seoDescriptionEn: 'Discover and inquire about authentic Rolex timepieces including Submariner Date and Datejust 41 at AriWatch.',
    introFa: 'رولکس نماد ماندگاری و حفظ ارزش در دنیای ساعت‌های لوکس است؛ مدل‌های منتخب سابمارینر و دیت‌جاست با هماهنگی اختصاصی عرضه می‌شوند.',
    introEn: 'Rolex defines lasting prestige and value retention. Explore selected Submariner and Datejust references via private consultation.',
  },
  {
    slug: 'cartier', nameEn: 'Cartier', nameFa: 'کارتیه', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'CARTIER',
    matchTerms: ['cartier', 'کارتیه', 'کارتیر'],
    seoTitleFa: 'خرید ساعت کارتیه اورجینال | سانتوس دو کارتیه | آری‌واچ',
    seoTitleEn: 'Original Cartier Watches | Santos de Cartier | AriWatch',
    seoDescriptionFa: 'خرید و استعلام ساعت کارتیه اورجینال مدل‌های سانتوس لارج و مدیوم با طراحی اصیل فرانسوی و موتور سوئیسی.',
    seoDescriptionEn: 'Authentic Cartier watches featuring Santos de Cartier Large and Medium with refined French design and Swiss engineering.',
    introFa: 'کارتیه پیوند طراحی کلاسیک پاریسی و مهندسی سوئیسی است؛ کالکشن سانتوس دو کارتیه در ابعاد مدیوم و لارج با استعلام مستقیم ارائه می‌شود.',
    introEn: 'Cartier unites Parisian elegance with Swiss precision, headlined by the iconic Santos de Cartier in Medium and Large sizes.',
  },
  {
    slug: 'longines', nameEn: 'Longines', nameFa: 'لونژین', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'LONGINES',
    matchTerms: ['longines', 'لونژین'],
    seoTitleFa: 'خرید ساعت لونژین اورجینال | هایدروکانکوئست و کانکوئست | آری‌واچ',
    seoTitleEn: 'Original Longines Watches | HydroConquest & Conquest | AriWatch',
    seoDescriptionFa: 'قیمت و خرید ساعت لونژین اصل سوئیسی شامل مدل‌های اتوماتیک هایدروکانکوئست و کانکوئست با مشاوره تخصصی.',
    seoDescriptionEn: 'Shop original Swiss Longines automatic watches including HydroConquest and Conquest with specialist guidance.',
    introFa: 'لونژین با اصالتی نزدیک به دو قرن، انتخابی ایده‌آل در رده لوکس میان‌رده سوئیسی با مدل‌های محبوب هایدروکانکوئست و کانکوئست است.',
    introEn: 'Longines blends nearly two centuries of Swiss elegance with versatile automatic engineering in the HydroConquest and Conquest lines.',
  },
  {
    slug: 'tudor', nameEn: 'Tudor', nameFa: 'تودور', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'TUDOR',
    matchTerms: ['tudor', 'تودور'],
    seoTitleFa: 'خرید ساعت تودور اورجینال | بلک بی ۵۸ | آری‌واچ',
    seoTitleEn: 'Original Tudor Watches | Black Bay 58 | AriWatch',
    seoDescriptionFa: 'خرید و استعلام ساعت تودور اورجینال از جمله بلک بی ۵۸ با موتور این‌هاوس و کیفیت ساخت سوئیسی.',
    seoDescriptionEn: 'Authentic Tudor timepieces led by the Black Bay 58 with in-house manufacture caliber and Swiss reliability.',
    introFa: 'تودور با تکیه بر میراث غواصی و موتورهای اختصاصی خود، یکی از بهترین نسبت‌های ارزش به قیمت را در ساعت‌های لوکس سوئیسی ارائه می‌دهد.',
    introEn: 'Tudor delivers vintage-inspired dive aesthetics and manufacture calibers with standout value in Swiss luxury watchmaking.',
  },
  {
    slug: 'breitling', nameEn: 'Breitling', nameFa: 'برایتلینگ', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'BREITLING',
    matchTerms: ['breitling', 'برایتلینگ'],
    seoTitleFa: 'خرید ساعت برایتلینگ اورجینال | ناویتایمر B01 | آری‌واچ',
    seoTitleEn: 'Original Breitling Watches | Navitimer B01 | AriWatch',
    seoDescriptionFa: 'استعلام و خرید ساعت برایتلینگ اصل مدل ناویتایمر B01 کرنوگراف با ضمانت اصالت و مشاوره خرید.',
    seoDescriptionEn: 'Explore authentic Breitling chronographs including the iconic Navitimer B01 Chronograph 43mm.',
    introFa: 'برایتلینگ پیشگام کرنوگراف‌های هوانوردی سوئیس است؛ ناویتایمر B01 یکی از شناخته‌شده‌ترین ساعت‌های مکانیکی برای علاقه‌مندان به هوانوردی است.',
    introEn: 'Breitling stands at the forefront of Swiss aviation chronographs, led by the unmistakable Navitimer B01.',
  },
  {
    slug: 'iwc', nameEn: 'IWC', nameFa: 'آی‌دبلیوسی', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'IWC',
    matchTerms: ['iwc', 'آی دبلیو سی', 'آیدبلیوسی'],
    seoTitleFa: 'خرید ساعت IWC اورجینال | اینجنیر اتوماتیک | آری‌واچ',
    seoTitleEn: 'Original IWC Watches | Ingenieur Automatic 40 | AriWatch',
    seoDescriptionFa: 'مشاهده و استعلام ساعت آی‌دبلیوسی (IWC) اورجینال مدل اینجنیر اتوماتیک ۴۰ میلی‌متری در آری‌واچ.',
    seoDescriptionEn: 'Discover authentic IWC Schaffhausen watches including the Ingenieur Automatic 40mm at AriWatch.',
    introFa: 'IWC شاف‌هاوزن به مهندسی دقیق و طراحی‌های ماندگار شهرت دارد؛ اینجنیر اتوماتیک ۴۰ نمونه‌ای درخشان از ساعت اسپرت-لوکس یکپارچه است.',
    introEn: 'IWC Schaffhausen pairs Swiss engineering discipline with timeless integrated steel design in the Ingenieur Automatic 40.',
  },
  {
    slug: 'tag-heuer', nameEn: 'TAG Heuer', nameFa: 'تگ هویر', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'TAGHEUER',
    matchTerms: ['tag heuer', 'tagheuer', 'تگ هویر'],
    seoTitleFa: 'خرید ساعت تگ هویر اورجینال | کاررا اتوماتیک | آری‌واچ',
    seoTitleEn: 'Original TAG Heuer Watches | Carrera Date | AriWatch',
    seoDescriptionFa: 'خرید ساعت تگ هویر اصل سوئیسی مدل کاررا دیت ۳۹ میلی‌متری با ضمانت اصالت و مشاوره تخصصی.',
    seoDescriptionEn: 'Explore original TAG Heuer watches featuring the sporty and refined Carrera Date 39mm automatic.',
    introFa: 'تگ هویر نماد سرعت و ساعت‌های الهام‌گرفته از مسابقات اتومبیلرانی است؛ کالکشن کاررا ترکیبی متعادل از اسپرت و رسمی ارائه می‌دهد.',
    introEn: 'TAG Heuer channels motorsport heritage into crisp daily watches, exemplified by the versatile Carrera Date 39mm.',
  },
  {
    slug: 'rado', nameEn: 'Rado', nameFa: 'رادو', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'RADO',
    matchTerms: ['rado', 'رادو'],
    seoTitleFa: 'خرید ساعت رادو اورجینال | کاپیتان کوک | آری‌واچ',
    seoTitleEn: 'Original Rado Watches | Captain Cook Automatic | AriWatch',
    seoDescriptionFa: 'قیمت و خرید ساعت رادو اصل سوئیسی مدل کاپیتان کوک اتوماتیک ۴۲ میلی‌متری با طراحی وینتیج و سرامیکی.',
    seoDescriptionEn: 'Shop authentic Swiss Rado watches led by the Captain Cook Automatic 42mm with ceramic bezel.',
    introFa: 'رادو به پیشگامی در استفاده از سرامیک ضدخش شناخته می‌شود و کاپیتان کوک از محبوب‌ترین دایورهای مدرن-کلاسیک سوئیسی این برند است.',
    introEn: 'Rado is celebrated as a master of high-tech ceramic materials, showcased vividly in the Captain Cook Automatic.',
  },
  {
    slug: 'tissot', nameEn: 'Tissot', nameFa: 'تیسوت', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'TISSOT',
    matchTerms: ['tissot', 'تیسوت'],
    seoTitleFa: 'خرید ساعت تیسوت اورجینال | PRX پاورماتیک ۸۰ | آری‌واچ',
    seoTitleEn: 'Original Tissot Watches | PRX Powermatic 80 | AriWatch',
    seoDescriptionFa: 'خرید ساعت تیسوت اصل سوئیسی مدل PRX پاورماتیک ۸۰ با بند یکپارچه استیل و ذخیره انرژی ۸۰ ساعته.',
    seoDescriptionEn: 'Buy authentic Swiss Tissot watches including the bestselling PRX Powermatic 80 with 80-hour power reserve.',
    introFa: 'تیسوت بهترین نقطه ورود به ساعت‌های مکانیکی سوئیسی است؛ مدل PRX پاورماتیک ۸۰ با طراحی یکپارچه دهه ۷۰ در سراسر جهان پرطرفدار است.',
    introEn: 'Tissot offers an unmatched entry to Swiss automatic watchmaking, led by the globally sought-after PRX Powermatic 80.',
  },
  {
    slug: 'hamilton', nameEn: 'Hamilton', nameFa: 'همیلتون', originEn: 'Swiss Made', originFa: 'ساخت سوئیس', skuPrefix: 'HAMILTON',
    matchTerms: ['hamilton', 'همیلتون'],
    seoTitleFa: 'خرید ساعت همیلتون اورجینال | خاکی فیلد اتوماتیک | آری‌واچ',
    seoTitleEn: 'Original Hamilton Watches | Khaki Field Automatic | AriWatch',
    seoDescriptionFa: 'خرید ساعت همیلتون اصل سوئیسی مدل خاکی فیلد اتوماتیک ۳۸ میلی‌متری با اصالت نظامی و دوام بالا.',
    seoDescriptionEn: 'Discover authentic Hamilton Khaki Field Automatic 38mm watches with heritage field styling and Swiss mechanics.',
    introFa: 'همیلتون با ترکیب روحیه آمریکایی و دقت ساخت سوئیسی، در ساعت‌های فیلد مانند خاکی فیلد اتوماتیک ۳۸ یکی از محبوب‌ترین انتخاب‌های کلکسیونی است.',
    introEn: 'Hamilton combines American spirit and Swiss precision, making the Khaki Field Automatic 38 a modern everyday icon.',
  },
  {
    slug: 'seiko', nameEn: 'Seiko', nameFa: 'سیکو', originEn: 'Japan', originFa: 'ساخت ژاپن', skuPrefix: 'SEIKO',
    matchTerms: ['seiko', 'سیکو'],
    seoTitleFa: 'خرید ساعت سیکو اورجینال | پراسپکس و پریساژ | آری‌واچ',
    seoTitleEn: 'Original Seiko Watches | Prospex & Presage | AriWatch',
    seoDescriptionFa: 'خرید ساعت سیکو اصل ژاپن مدل‌های پراسپکس آلپینیست و پریساژ کوکتل تایم با موتور اتوماتیک و ضمانت اصالت.',
    seoDescriptionEn: 'Shop original Japanese Seiko automatic watches including Prospex Alpinist and Presage Cocktail Time.',
    introFa: 'سیکو با تولید کامل موتور در داخل کارخانه، در سری‌های پراسپکس و پریساژ ترکیبی استثنایی از دوام ژاپنی و صفحات چشم‌نواز ارائه می‌دهد.',
    introEn: 'Seiko builds in-house mechanical watches prized worldwide for reliability and artistry across Prospex and Presage.',
  },
  {
    slug: 'citizen', nameEn: 'Citizen', nameFa: 'سیتیزن', originEn: 'Japan', originFa: 'ساخت ژاپن', skuPrefix: 'CITIZEN',
    matchTerms: ['citizen', 'سیتیزن'],
    seoTitleFa: 'خرید ساعت سیتیزن اورجینال | تسویوسا اتوماتیک | آری‌واچ',
    seoTitleEn: 'Original Citizen Watches | Tsuyosa Automatic | AriWatch',
    seoDescriptionFa: 'خرید ساعت سیتیزن اصل ژاپنی مدل تسویوسا اتوماتیک ۴۰ میلی‌متری با طراحی یکپارچه استیل و شیشه سافایر.',
    seoDescriptionEn: 'Explore authentic Citizen Tsuyosa Automatic 40mm watches featuring integrated bracelets and sapphire crystal.',
    introFa: 'سیتیزن تسویوسا یکی از پرفروش‌ترین ساعت‌های اتوماتیک اقتصادی با ظاهر اسپرت-کلاسیک یکپارچه و شیشه سافایر است.',
    introEn: 'Citizen delivers remarkable everyday polish and value, highlighted by the integrated-bracelet Tsuyosa Automatic.',
  },
  {
    slug: 'orient', nameEn: 'Orient', nameFa: 'اورینت', originEn: 'Japan', originFa: 'ساخت ژاپن', skuPrefix: 'ORIENT',
    matchTerms: ['orient', 'اورینت'],
    seoTitleFa: 'خرید ساعت اورینت اورجینال | بامبینو ۳۸ میلی‌متری | آری‌واچ',
    seoTitleEn: 'Original Orient Watches | Bambino 38mm | AriWatch',
    seoDescriptionFa: 'خرید ساعت اورینت اصل ژاپن مدل بامبینو ۳۸ میلی‌متری کلاسیک با موتور اتوماتیک و شیشه گنبدی.',
    seoDescriptionEn: 'Shop authentic Japanese Orient Bambino 38mm automatic dress watches at AriWatch.',
    introFa: 'اورینت بامبینو محبوب‌ترین ساعت کلاسیک اتوماتیک برای شروع کلکسیون است؛ تناسب ظریف ۳۸ میلی‌متری و شیشه گنبدی آن بی‌رقیب است.',
    introEn: 'Orient Bambino 38mm is a benchmark affordable dress watch with a domed crystal and in-house automatic movement.',
  },
  {
    slug: 'casio', nameEn: 'Casio', nameFa: 'کاسیو', originEn: 'Japan', originFa: 'ساخت ژاپن', skuPrefix: 'CASIO',
    matchTerms: ['casio', 'g-shock', 'gshock', 'کاسیو'],
    seoTitleFa: 'خرید ساعت کاسیو جی‌شاک اورجینال | کاسی‌اوک GA-2100 | آری‌واچ',
    seoTitleEn: 'Original Casio G-Shock Watches | CasiOak GA-2100 | AriWatch',
    seoDescriptionFa: 'خرید ساعت کاسیو جی‌شاک اصل مدل کاسی‌اوک GA-2100 تمام مشکی با مقاومت بالا و ضمانت اصالت.',
    seoDescriptionEn: 'Buy original Casio G-Shock CasiOak GA-2100-1A1 watches built for slim everyday toughness.',
    introFa: 'کاسیو جی‌شاک کاسی‌اوک GA-2100 با قاب هشت‌ضلعی باریک و مقاومت بی‌نظیر، انتخابی محبوب برای استفاده روزمره و اسپرت است.',
    introEn: 'Casio G-Shock CasiOak GA-2100 combines a slim octagonal profile with legendary shock and water resistance.',
  },
];
