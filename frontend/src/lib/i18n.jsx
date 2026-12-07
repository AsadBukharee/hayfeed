import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const LANGS = [
  { code: "en", label: "English", short: "EN", dir: "ltr" },
  { code: "ur", label: "اردو", short: "UR", dir: "rtl" },
  { code: "ar", label: "العربية", short: "AR", dir: "rtl" },
];

const STORAGE_KEY = "hay_lang";

const dict = {
  "nav.marketplace": { en: "Marketplace", ur: "مارکیٹ", ar: "السوق" },
  "nav.categories": { en: "Categories", ur: "اقسام", ar: "الفئات" },
  "nav.export": { en: "Export", ur: "برآمدات", ar: "التصدير" },
  "nav.sellers": { en: "For Sellers", ur: "فروخت کنندگان کے لیے", ar: "للبائعين" },
  "nav.about": { en: "About", ur: "ہمارے بارے", ar: "حول" },

  "header.dashboard": { en: "Dashboard", ur: "ڈیش بورڈ", ar: "لوحة التحكم" },
  "header.signout": { en: "Sign out", ur: "سائن آؤٹ", ar: "تسجيل الخروج" },
  "header.signin": { en: "Sign in", ur: "سائن ان", ar: "تسجيل الدخول" },
  "header.join": { en: "Join hayfeed.pk", ur: "hayfeed.pk میں شامل ہوں", ar: "انضم إلى hayfeed.pk" },
  "header.joinShort": { en: "Join", ur: "شامل ہوں", ar: "انضم" },
  "header.cart": { en: "Cart", ur: "ٹوکری", ar: "السلة" },
  "header.menu": { en: "Menu", ur: "مینو", ar: "القائمة" },
  "header.signedInAs": { en: "Signed in as {name}", ur: "بطور {name} سائن ان", ar: "تسجيل الدخول باسم {name}" },
  "header.language": { en: "Change language", ur: "زبان تبدیل کریں", ar: "تغيير اللغة" },

  "footer.colMarketplace": { en: "Marketplace", ur: "مارکیٹ", ar: "السوق" },
  "footer.colHay": { en: "hayfeed.pk", ur: "hayfeed.pk", ar: "hayfeed.pk" },
  "footer.browseAll": { en: "Browse all fodder", ur: "تمام چارا دیکھیں", ar: "تصفّح كل الأعلاف" },
  "footer.exportWholesale": { en: "Export & wholesale", ur: "برآمدات اور تھوک", ar: "التصدير والجملة" },
  "footer.sellerPlans": { en: "Seller plans", ur: "فروخت کنندگان کے پلان", ar: "خطط البائعين" },
  "footer.aboutUs": { en: "About us", ur: "ہمارے بارے", ar: "من نحن" },
  "footer.contact": { en: "Contact", ur: "رابطہ", ar: "اتصل" },
  "footer.becomeSeller": { en: "Become a seller", ur: "فروخت کنندہ بنیں", ar: "كن بائعا" },
  "footer.getInTouch": { en: "Get in touch", ur: "ہم سے رابطہ کریں", ar: "تواصل معنا" },
  "footer.location": { en: "Lahore, Punjab, Pakistan", ur: "لاہور، پنجاب، پاکستان", ar: "لاهور، البنجاب، باكستان" },
  "footer.sendMessage": { en: "Send us a message", ur: "ہمیں پیغام بھیجیں", ar: "أرسل لنا رسالة" },
  "footer.tagline": {
    en: "Pakistan's dedicated marketplace for hay, silage and crop residues — built for the farmers, traders and exporters who feed the country.",
    ur: "پاکستان کا چارہ، سائلیج اور فصل کی باقیات کے لیے مخصوص بازار — ملک کو کھلانے والے کاشتکاروں، تاجروں اور برآمد کنندگان کے لیے۔",
    ar: "سوق باكستان المخصّص للتبن والعلف السيلاجي ومخلفات المحاصيل — مصمّم للمزارعين والتجار والمصدّرين الذين يطعمون البلاد.",
  },
  "footer.copyright": {
    en: "© {year} hayfeed.pk — Agricultural Hay & Fodder Marketplace.",
    ur: "© {year} hayfeed.pk — زراعتی چارہ و خشک گھاس کا بازار۔",
    ar: "© {year} hayfeed.pk — سوق التبن والأعلاف الزراعية.",
  },
  "footer.legal": {
    en: "Buyer and seller terms · Privacy · Verification policy",
    ur: "خریدار و فروخت کنندہ شرائط · رازداری · تصدیق کی پالیسی",
    ar: "شروط المشتري والبائع · الخصوصية · سياسة التحقق",
  },

  "home.freshFloor": { en: "Fresh on the floor", ur: "تازہ بازار میں", ar: "جديد في السوق" },
  "home.latestListings": { en: "Latest fodder listings", ur: "تازہ ترین چارہ فہرستیں", ar: "أحدث قوائم الأعلاف" },
  "home.viewAll": { en: "View all listings", ur: "تمام فہرستیں دیکھیں", ar: "عرض كل القوائم" },

  "hero.eyebrow": { en: "Pakistan's fodder marketplace", ur: "پاکستان کا چارہ بازار", ar: "سوق الأعلاف الباكستاني" },
  "hero.titlePre": { en: "The harvest finds", ur: "یہاں سے فصل کو", ar: "يجد المحصول" },
  "hero.titleEm": { en: "its buyer", ur: "اپنا خریدار", ar: "مشتريه" },
  "hero.titlePost": { en: "here.", ur: "ملتا ہے", ar: "هنا." },
  "hero.subtitle": {
    en: "Alfalfa, wheat straw, rice straw, silage and crop residues — sourced from verified growers across Punjab and Sindh. Order online, or talk to the farmer directly.",
    ur: "برسیم، گندم کی بھوس، چاول کی بھوس، سائلیج اور فصل کی باقیات — پنجاب اور سندھ بھر کے تصدیق شدہ کاشتکاروں سے۔ آن لائن آرڈر کریں، یا براہِ راست کاشتکار سے بات کریں۔",
    ar: "البرسيم وقش القمح وقش الأرز والعلف السيلاجي ومخلفات المحاصيل — من مزارعين موثّقين في البنجاب والسند. اطلب عبر الإنترنت أو تحدّث إلى المزارع مباشرة.",
  },
  "hero.placeholder": {
    en: "Search alfalfa, wheat straw, silage…",
    ur: "برسیم، گندم کی بھوس، سائلیج تلاش کریں…",
    ar: "ابحث عن البرسيم وقش القمح والعلف السيلاجي…",
  },
  "hero.allCategories": { en: "All categories", ur: "تمام اقسام", ar: "كل الفئات" },
  "hero.search": { en: "Search", ur: "تلاش", ar: "بحث" },
  "hero.verifiedSellers": { en: "Verified sellers", ur: "تصدیق شدہ فروخت کنندگان", ar: "بائعون موثّقون" },
  "hero.whatsapp": { en: "WhatsApp direct", ur: "براہِ راست واٹس ایپ", ar: "واتساب مباشرة" },
  "hero.delivery": { en: "Nationwide delivery", ur: "ملک بھر میں ترسیل", ar: "توصيل في جميع أنحاء البلاد" },

  "categories.eyebrow": { en: "What we trade", ur: "ہم کیا تجارت کرتے ہیں", ar: "ما نتاجر فيه" },
  "categories.title": { en: "Feed for every herd", ur: "ہر ریوڑ کے لیے چارہ", ar: "علف لكل قطيع" },
  "categories.all": { en: "All categories", ur: "تمام اقسام", ar: "كل الفئات" },

  "how.eyebrow": { en: "Two ways to trade", ur: "تجارت کے دو طریقے", ar: "طريقتان للتداول" },
  "how.title": { en: "Buy the way that suits your farm", ur: "اپنے فارم کے مطابق خریدیں", ar: "اشترِ بالطريقة التي تناسب مزرعتك" },
  "how.body": {
    en: "Every listing lets you place an order online or speak to the seller directly — no forced checkout, no hidden broker.",
    ur: "ہر فہرست آپ کو آن لائن آرڈر دینے یا براہِ راست فروخت کنندہ سے بات کرنے کی سہولت دیتی ہے — نہ زبردستی چیک آؤٹ، نہ پوشیدہ دلال۔",
    ar: "كل قائمة تتيح لك الطلب عبر الإنترنت أو التحدّث مع البائع مباشرة — لا إلزام بالدفع ولا وسيط خفي.",
  },
  "how.buyLabel": { en: "Buy online", ur: "آن لائن خریدیں", ar: "اشترِ عبر الإنترنت" },
  "how.buyTitle": { en: "Order the way you shop", ur: "جیسے خریدتے ہیں ویسے آرڈر کریں", ar: "اطلب كما تتسوق" },
  "how.buy1": { en: "Choose bale size, quantity and packaging", ur: "بال کا سائز، مقدار اور پیکنگ منتخب کریں", ar: "اختر حجم الباقة والكمية والتغليف" },
  "how.buy2": { en: "See delivery charges before you pay", ur: "ادائیگی سے پہلے ترسیل کے چارجز دیکھیں", ar: "اطّلع على رسوم التوصيل قبل الدفع" },
  "how.buy3": { en: "Track every order from confirmation to delivery", ur: "تصدیق سے ترسیل تک ہر آرڈر کی نگرانی کریں", ar: "تابِع كل طلب من التأكيد حتى التوصيل" },
  "how.dealLabel": { en: "Deal direct", ur: "براہِ راست معاہدہ", ar: "تعامل مباشر" },
  "how.dealTitle": { en: "Talk to the farmer first", ur: "پہلے کاشتکار سے بات کریں", ar: "تحدّث إلى المزارع أولاً" },
  "how.deal1": { en: "WhatsApp or call the seller directly", ur: "فروخت کنندہ کو براہِ راست واٹس ایپ یا کال کریں", ar: "راسل البائع أو اتصل به مباشرة عبر واتساب" },
  "how.deal2": { en: "Negotiate price, quantity and transport", ur: "قیمت، مقدار اور ٹرانسپورٹ پر بات چیت کریں", ar: "فاوض على السعر والكمية والنقل" },
  "how.deal3": { en: "Request a sample before you commit", ur: "پخت کرنے سے پہلے نمونہ مانگیں", ar: "اطلب عينة قبل الالتزام" },
  "how.browse": { en: "Browse the marketplace", ur: "مارکیٹ دیکھیں", ar: "تصفّح السوق" },
  "how.plans": { en: "See seller plans", ur: "فروخت کنندگان کے پلان دیکھیں", ar: "اطّلع على خطط البائعين" },

  "trust.eyebrow": { en: "The verified program", ur: "تصدیقی پروگرام", ar: "برنامج التحقق" },
  "trust.titlePre": { en: "Trust is the one thing", ur: "اعتماد وہ ایک چیز ہے", ar: "الثقة هي الشيء الوحيد" },
  "trust.titleEm": { en: "we won't trade", ur: "جس کا سودا نہیں کریں گے", ar: "الذي لن نتاجر به" },
  "trust.body": {
    en: "Fodder is bought on faith — weight, moisture, freshness. hayfeed.pk verifies sellers and keeps their track record public, so you know who you are dealing with before money moves.",
    ur: "چارہ اعتماد پر خریدا جاتا ہے — وزن، نمی، تازگی۔ hayfeed.pk فروخت کنندگان کی تصدیق کرتا ہے اور ان کا ریکارڈ عوامی رکھتا ہے، تاکہ پیسہ ہاتھ بدلنے سے پہلے آپ جان سکیں کہ آپ کس سے معاملہ کر رہے ہیں۔",
    ar: "يُشترى العلف بالثقة — الوزن والرطوبة والطراوة. تتحقق hayfeed.pk من البائعين وتُبقي سجلهم علنياً، لتعرف مع من تتعامل قبل أن تنتقل الأموال.",
  },
  "trust.badge": { en: "Verified seller badge", ur: "تصدیق شدہ فروخت کنندہ بیج", ar: "شارة البائع الموثّق" },
  "trust.badgeNote": { en: "Clearly separate from a Premium plan badge", ur: "پریمیم پلان بیج سے واضح طور پر الگ", ar: "منفصلة بوضوح عن شارة الخطة المميزة" },
  "trust.p1Title": { en: "Phone verified", ur: "فون تصدیق شدہ", ar: "هاتف موثّق" },
  "trust.p1Body": { en: "Every seller confirms a working mobile number before a listing goes live.", ur: "ہر فروخت کنندہ فہرست لائیو ہونے سے پہلے کام کرنے والا موبائل نمبر تصدیق کرتا ہے۔", ar: "يؤكّد كل بائع رقم هاتف يعمل قبل نشر القائمة." },
  "trust.p2Title": { en: "Business reviewed", ur: "کاروبار کا جائزہ", ar: "مراجعة العمل" },
  "trust.p2Body": { en: "Farm or business details are checked by our team, with documents where provided.", ur: "فارم یا کاروبار کی تفصیلات ہماری ٹیم چیک کرتی ہے، جہاں دستاویزات فراہم کی گئی ہوں۔", ar: "تتحقق فريقنا من تفاصيل المزرعة أو العمل، مع المستندات عند توفّرها." },
  "trust.p3Title": { en: "Rated by buyers", ur: "خریداروں کی درجہ بندی", ar: "تقييم المشترين" },
  "trust.p3Body": { en: "Only buyers with a completed order can leave a verified purchase review.", ur: "صرف مکمل آرڈر والے خریدار تصدیق شدہ خرید کا جائزہ دے سکتے ہیں۔", ar: "فقط المشتريون الذين أكملوا طلباً يمكنهم ترك مراجعة شراء موثّقة." },

  "export.eyebrow": { en: "Export desk", ur: "برآمدات ڈیسک", ar: "مكتب التصدير" },
  "export.title": { en: "Fodder for the world, sourced from Punjab", ur: "دنیا کے لیے چارہ، پنجاب سے", ar: "علف للعالم من البنجاب" },
  "export.body": {
    en: "Browse export-ready lots with bale weights, moisture specifications and container volumes stated up front. Send a bulk enquiry and the exporter answers directly.",
    ur: "بال کے وزن، نمی کی تفصیلات اور کنٹینر کا حجم واضح طور پر بتائے گئے برآمدی لٹس دیکھیں۔ تھوک استفسار بھیجیں اور برآمد کنندہ براہِ راست جواب دیتا ہے۔",
    ar: "تصفّح كميات التصدير الجاهزة مع أوزان الباقات ومواصفات الرطوبة وحجم الحاويات مذكورة مسبقاً. أرسل استفساراً بالجملة ويجيب المصدّر مباشرة.",
  },
  "export.li1": { en: "Bulk & container pricing", ur: "تھوک اور کنٹینر قیمت", ar: "أسعار الجملة والحاويات" },
  "export.li2": { en: "Sample requests", ur: "نمونے کی درخواست", ar: "طلبات العينات" },
  "export.li3": { en: "Export-ready sellers", ur: "برآمدی لحاظ سے تیار فروخت کنندگان", ar: "بائعون جاهزون للتصدير" },
  "export.li4": { en: "Direct exporter contact", ur: "براہِ راست برآمد کنندہ رابطہ", ar: "اتصال مباشر بالمصدّر" },
  "export.enter": { en: "Enter the export desk", ur: "برآمدات ڈیسک میں داخل ہوں", ar: "ادخل مكتب التصدير" },

  "seller.eyebrow": { en: "For growers, traders & exporters", ur: "کاشتکاروں، تاجروں اور برآمد کنندگان کے لیے", ar: "للمزارعين والتجار والمصدّرين" },
  "seller.title": { en: "Your bales, in front of every buyer in the country", ur: "آپ کے بال، ملک کے ہر خریدار کے سامنے", ar: "بالاعاتك أمام كل مشترٍ في البلاد" },
  "seller.body": {
    en: "List your harvest, set your own bale price and minimum order, and let buyers order online or call you straight from the listing.",
    ur: "اپنی فصل فہرست کریں، اپنی بال قیمت اور کم سے کم آرڈر مقرر کریں، اور خریداروں کو آن لائن آرڈر دینے یا فہرست سے براہِ راست کال کرنے دیں۔",
    ar: "اعرض محصولك، وحدّد سعر بالاتك والحد الأدنى للطلب، ودع المشترين يطلبون عبر الإنترنت أو يتصلون بك مباشرة من القائمة.",
  },
  "seller.start": { en: "Start selling", ur: "فروخت شروع کریں", ar: "ابدأ البيع" },
  "seller.compare": { en: "Compare plans", ur: "پلان موازنہ کریں", ar: "قارن الخطط" },
  "seller.perk1": { en: "2 months free for every new seller", ur: "ہر نئے فروخت کنندہ کے لیے ۲ مہینے مفت", ar: "شهران مجاناً لكل بائع جديد" },
  "seller.perk2": { en: "Unlimited enquiries from buyers", ur: "خریداروں کے لامحدود استفسارات", ar: "استفسارات غير محدودة من المشترين" },
  "seller.perk3": { en: "Verified badge once approved", ur: "منظوری کے بعد تصدیقی بیج", ar: "شارة التحقق بعد الموافقة" },
  "seller.perk4": { en: "Plans from Basic to Premium", ur: "بیسک سے پریمیم تک پلان", ar: "خطط من الأساسي إلى المميز" },

  "hero.live": { en: "Live", ur: "لائیو", ar: "مباشر" },
  "stats.eyebrow": { en: "The marketplace in motion", ur: "حرکت میں بازار", ar: "السوق في حركة" },
  "stats.sellers": { en: "Verified sellers", ur: "تصدیق شدہ فروخت کنندگان", ar: "بائعون موثّقون" },
  "stats.listings": { en: "Live listings", ur: "لائیو فہرستیں", ar: "قوائم مباشرة" },
  "stats.provinces": { en: "Provinces covered", ur: "صوبے", ar: "محافظات مغطاة" },
  "stats.orders": { en: "Orders delivered", ur: "تسلیم شدہ آرڈرز", ar: "طلبات تم تسليمها" },
  "stats.tagline": {
    en: "Real growers, real buyers — trading every day across Pakistan.",
    ur: "حقیقی کاشتکار، حقیقی خریدار — پاکستان بھر میں ہر روز تجارت۔",
    ar: "مزارعون حقيقيون ومشترون حقيقيون — يتاجرون كل يوم في أنحاء باكستان.",
  },
};

function detect() {
  if (typeof window === "undefined") return "en";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && LANGS.some((l) => l.code === stored)) return stored;
  } catch {
    /* ignore */
  }
  const langs = (navigator.languages || [navigator.language || ""]).map((l) => (l || "").toLowerCase());
  for (const l of langs) {
    if (l.startsWith("ur")) return "ur";
    if (l.startsWith("ar")) return "ar";
    if (l.startsWith("en")) return "en";
  }
  return "en";
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    setLangState(detect());
  }, []);

  useEffect(() => {
    const meta = LANGS.find((x) => x.code === lang) || LANGS[0];
    const root = document.documentElement;
    root.lang = lang;
    root.dir = meta.dir;
    root.classList.toggle("lang-ur", lang === "ur");
    root.classList.toggle("lang-ar", lang === "ar");
    root.classList.toggle("lang-en", lang === "en");
  }, [lang]);

  const setLang = useCallback((code) => {
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback(
    (id, vars) => {
      const entry = dict[id];
      let s = (entry && (entry[lang] || entry.en)) || id;
      if (vars) {
        for (const k of Object.keys(vars)) {
          s = s.split(`{${k}}`).join(vars[k]);
        }
      }
      return s;
    },
    [lang]
  );

  const meta = LANGS.find((x) => x.code === lang) || LANGS[0];
  return (
    <LanguageContext.Provider value={{ lang, setLang, dir: meta.dir, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(LanguageContext);
  if (!ctx) return { lang: "en", setLang: () => {}, dir: "ltr", t: (id) => id };
  return ctx;
}

export function useT() {
  return useI18n().t;
}