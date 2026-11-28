import type { Dict } from './en'

// Arabic strings. Same keys as en.ts (the type enforces it).
export const ar: Dict = {
  app: { name: 'مرصد', short: 'أمازون · نون', tagline: 'متاجرك على أمازون ونون تحت عينك من مكان واحد' },
  common: {
    save: 'حفظ', saving: 'جارٍ الحفظ…', cancel: 'إلغاء', delete: 'حذف', edit: 'تعديل', add: 'إضافة', close: 'إغلاق',
    search: 'بحث', clear: 'مسح', refresh: 'تحديث', loading: 'جارٍ التحميل…', retry: 'حاول مرة أخرى', back: 'رجوع',
    next: 'التالي', confirm: 'تأكيد', copy: 'نسخ', copied: 'تم النسخ', all: 'الكل', optional: 'اختياري',
    notSet: 'غير محدد', open: 'فتح', view: 'عرض', table: 'جدول', chart: 'رسم بياني', yes: 'نعم', no: 'لا',
    of: 'من', page: 'صفحة {page} من {pages}', prev: 'السابق', more: 'المزيد', unknownError: 'حدث خطأ. {detail}',
    saved: 'تم الحفظ', deleted: 'تم الحذف', required: 'مطلوب', skipToContent: 'انتقل إلى المحتوى', guide: 'استرشادي',
    on: 'تشغيل', off: 'إيقاف', done: 'تم', remove: 'إزالة', results: '{n} نتيجة'
  },
  nav: {
    overview: 'نظرة عامة', dashboard: 'لوحة المتابعة', products: 'المنتجات', orders: 'الطلبات', import: 'استيراد التقارير',
    tools: 'الأدوات', prices: 'مراقبة الأسعار', calculator: 'حاسبة الربح', writer: 'كاتب المنتجات',
    settings: 'الإعدادات', alerts: 'التنبيهات', language: 'English', theme: 'المظهر', main: 'التنقل الرئيسي'
  },
  marketplace: { amazon: 'أمازون', noon: 'نون' },
  country: { EG: 'مصر', SA: 'السعودية', AE: 'الإمارات' },
  storeName: '{marketplace} {country}',
  orderStatus: { pending: 'قيد التنفيذ', shipped: 'تم الشحن', delivered: 'تم التسليم', cancelled: 'ملغي', returned: 'مرتجع' },
  listingStatus: { active: 'نشط', inactive: 'غير نشط', issue: 'يحتاج مراجعة' },
  checkStatus: { ok: 'تم العثور على السعر', no_price: 'لا يوجد سعر في الصفحة', unavailable: 'غير متوفر', blocked: 'حجبه الموقع', error: 'تعذر التحميل' },
  fulfilment: {
    amazon: { marketplace: 'FBA', merchant: 'FBM' },
    noon: { marketplace: 'FBN', merchant: 'FBP' },
    help: { marketplace: 'المنصة تشحن', merchant: 'أنت تشحن' }
  },
  range: { today: 'اليوم', '7d': 'آخر 7 أيام', '30d': 'آخر 30 يومًا', '90d': 'آخر 90 يومًا', thisMonth: 'هذا الشهر', lastMonth: 'الشهر الماضي', custom: 'مخصص', from: 'من', to: 'إلى', label: 'الفترة' },
  dashboard: {
    title: 'لوحة المتابعة', subtitle: 'أداء كل متاجرك جنبًا إلى جنب',
    sales: 'المبيعات', orders: 'الطلبات', aov: 'متوسط الطلب', products: 'المنتجات النشطة', units: 'الوحدات المباعة',
    vsPrevious: '{change} مقارنة بالفترة السابقة', noPrevious: 'لا توجد بيانات سابقة للمقارنة', vsPreviousShort: 'مقارنة بالفترة السابقة',
    mixedCurrency: 'الإجماليات تجمع أكثر من عملة، لذلك تظهر المبيعات لكل متجر على حدة.',
    storeFilter: 'المتاجر', allStores: 'كل المتاجر', totals: 'الإجماليات',
    storeCard: { orders: 'الطلبات', sales: 'المبيعات', aov: 'متوسط الطلب', products: 'المنتجات النشطة', statuses: 'الطلبات حسب الحالة', off: 'هذا المتجر متوقف من الإعدادات.' },
    ordersChartTitle: 'الطلبات لكل متجر', ordersChartCaption: 'طلبات كل متجر في كل فترة', otherStores: 'متاجر أخرى',
    chartTitle: 'المبيعات لكل متجر', chartEmpty: 'لا توجد مبيعات في هذه الفترة.', chartCaption: 'مبيعات كل متجر في كل فترة',
    lowStock: 'مخزون منخفض', lowStockEmpty: 'لا يوجد منتج مخزونه منخفض.', lowStockLine: 'متبقٍ {qty} · التنبيه عند {threshold}',
    topProducts: 'الأكثر مبيعًا', topEmpty: 'لا توجد مبيعات في هذه الفترة بعد.', unitsSold: 'بيع {n}',
    emptyTitle: 'لا توجد طلبات بعد', emptyBody: 'استورد تقرير الطلبات من أمازون أو نون لتظهر بياناتك هنا.',
    importCta: 'استيراد تقرير', demoCta: 'تحميل بيانات تجريبية'
  },
  products: {
    title: 'المنتجات', subtitle: 'منتج واحد في كل المتاجر التي يُباع فيها',
    new: 'منتج جديد', searchLabel: 'البحث في المنتجات', searchPlaceholder: 'الاسم أو SKU أو ASIN',
    stats: { total: 'المنتجات', active: 'نشطة', issues: 'تحتاج مراجعة', out: 'نفد المخزون', low: 'مخزون منخفض' },
    filter: { store: 'المتجر', status: 'الحالة', stock: 'المخزون', anyStatus: 'كل الحالات', anyStock: 'كل المخزون', low: 'مخزون منخفض', out: 'نفد المخزون' },
    col: { product: 'المنتج', stock: 'المخزون', price: 'السعر', status: 'الحالة', competitor: 'أقل سعر منافس', actions: 'إجراءات' },
    qty: '{n} في المخزون', noListing: 'غير معروض', watches: 'مراقبة {n} صفحات',
    emptyTitle: 'لا توجد منتجات بعد', emptyBody: 'أضف منتجًا يدويًا، أو استورد تقرير المخزون وستُنشأ المنتجات تلقائيًا.',
    noResultsTitle: 'لا توجد منتجات مطابقة', noResultsBody: 'جرّب اسمًا أو SKU آخر، أو امسح عوامل التصفية.',
    deleteTitle: 'حذف {name}؟', deleteBody: 'ستُحذف عروضه وسجل أسعاره ومسوداته المحفوظة. الطلبات تبقى كما هي.',
    deleted: 'تم حذف المنتج', write: 'كتابة العرض', calc: 'الربح'
  },
  editor: {
    newTitle: 'منتج جديد', editTitle: 'تعديل المنتج',
    tabs: { details: 'التفاصيل', stores: 'المتاجر', prices: 'مراقبة الأسعار' },
    nameAr: 'الاسم بالعربية', nameEn: 'الاسم بالإنجليزية', nameHint: 'اسم واحد على الأقل.', sku: 'SKU الخاص بك', skuHint: 'رمزك الخاص لهذا المنتج، نفسه في كل المتاجر.',
    brand: 'العلامة التجارية', category: 'الفئة', cost: 'تكلفة الوحدة', costHint: 'تكلفة الوحدة الواحدة عليك قبل رسوم المنصة.',
    lowStock: 'التنبيه عند انخفاض المخزون إلى', lowStockHint: 'اتركه فارغًا لاستخدام القيمة الافتراضية من الإعدادات ({n}).', notes: 'ملاحظات',
    soldHere: 'يُباع في هذا المتجر', externalId: { amazon: 'ASIN', noon: 'SKU نون' }, sellerSku: 'SKU في هذا المتجر',
    sellerSkuHint: 'اتركه فارغًا إذا كان نفس SKU الخاص بك.', url: 'رابط صفحة المنتج', urlHint: 'يُستخدم لفحص السعر مباشرة.',
    price: 'سعرك', quantity: 'الكمية', fulfilment: 'من يشحن', status: 'الحالة', issueNote: 'ما الذي يحتاج مراجعة',
    errors: { name: 'أضف اسمًا بالعربية أو الإنجليزية.', sku: 'أضف SKU الخاص بك.', skuTaken: 'هذا الـ SKU مستخدم لمنتج آخر.', url: 'الصق رابطًا كاملًا يبدأ بـ https://', urlHost: 'استخدم رابطًا من {host}.', price: 'أدخل سعرًا مثل 299 أو 299.50.', number: 'أدخل رقمًا صحيحًا.', externalTaken: 'هذا المعرّف مستخدم لمنتج آخر في هذا المتجر.' },
    watchOwn: 'افحص سعري في الصفحة', watchOwnHint: 'يقرأ السعر المعروض في رابط صفحة المنتج أعلاه.',
    competitors: 'صفحات المنافسين', competitorsHint: 'الصق روابط نفس المنتج عند بائعين آخرين على أمازون أو نون.',
    addCompetitor: 'إضافة منافس', competitorLabel: 'اسم مختصر (اختياري)', competitorUrl: 'الرابط',
    saved: 'تم حفظ المنتج', unsaved: 'لديك تغييرات غير محفوظة.'
  },
  orders: {
    title: 'الطلبات', subtitle: 'كل الطلبات من التقارير التي استوردتها',
    searchPlaceholder: 'رقم الطلب أو SKU', status: 'الحالة', fulfilment: 'الشحن',
    col: { order: 'الطلب', date: 'التاريخ', store: 'المتجر', status: 'الحالة', fulfilment: 'الشحن', items: 'القطع', total: 'الإجمالي' },
    emptyTitle: 'لا توجد طلبات', emptyBody: 'استورد تقرير الطلبات، أو وسّع الفترة الزمنية.',
    detail: 'الطلب {id}', items: 'المنتجات', qty: 'الكمية', unitPrice: 'سعر الوحدة', subtotal: 'المجموع الفرعي', unmatched: 'غير مرتبط بمنتج'
  },
  import: {
    title: 'استيراد التقارير', subtitle: 'أدخل الطلبات والمخزون من الملفات التي تتيحها أمازون ونون للتنزيل',
    step1: 'اختر المتجر ونوع الملف', step2: 'راجع الأعمدة', step3: 'تم',
    store: 'المتجر', kind: 'نوع الملف', kinds: { orders: 'تقرير الطلبات', inventory: 'تقرير المخزون / العروض' },
    howAmazonOrders: 'من Amazon Seller Central نزّل تقرير الطلبات (التقارير ← تقارير الطلبات). تعمل ملفات .txt المفصولة بعلامة Tab وملفات .csv.',
    howAmazonInventory: 'من Amazon Seller Central نزّل تقرير المخزون أو العروض. تعمل ملفات .txt المفصولة بعلامة Tab وملفات .csv.',
    howNoonOrders: 'من بوابة البائعين في نون صدّر طلباتك كملف CSV أو Excel.',
    howNoonInventory: 'من بوابة البائعين في نون صدّر منتجاتك أو مخزونك كملف CSV أو Excel.',
    choose: 'اختر الملف', reading: 'جارٍ قراءة الملف…', detected: 'يبدو أنه: {name}',
    rows: '{n} صف', mapping: 'طابق كل حقل مع عمود في ملفك', field: 'الحقل', column: 'العمود في ملفك', sample: 'أول قيمة',
    notMapped: '— غير موجود في الملف —', requiredMissing: 'اختر عمودًا لكل حقل مطلوب.',
    run: 'استيراد {n} صف', running: 'جارٍ الاستيراد…',
    resultTitle: 'اكتمل الاستيراد', result: '{imported} جديد، {updated} محدَّث، {skipped} تم تخطيه', productsCreated: 'أُنشئ {n} منتجًا جديدًا من أرقام SKU في الملف.',
    errorsTitle: 'صفوف تم تخطيها', rowError: 'الصف {row}: {message}', again: 'استيراد ملف آخر',
    recent: 'آخر عمليات الاستيراد', recentEmpty: 'لم يتم استيراد أي ملف بعد.', sameFile: 'استيراد نفس الملف مرة أخرى يحدّث الصفوف ولا يكررها أبدًا.',
    fields: {
      orderId: 'رقم الطلب', date: 'تاريخ الطلب', status: 'حالة الطلب', sku: 'SKU', externalId: 'ASIN / SKU نون', title: 'اسم المنتج',
      quantity: 'الكمية', itemPrice: 'سعر القطعة', total: 'إجمالي الطلب', currency: 'العملة', fulfilment: 'جهة الشحن', price: 'السعر', listingStatus: 'حالة العرض'
    }
  },
  prices: {
    title: 'مراقبة الأسعار', subtitle: 'أسعارك وأسعار منافسيك كما تظهر في صفحات المنتجات',
    add: 'مراقبة صفحة', checkAll: 'افحص الكل الآن', checking: 'جارٍ فحص {done} من {total}…',
    politeNote: 'تُقرأ الصفحات واحدة تلو الأخرى بفاصل 20 ثانية تقريبًا، كما يتصفح الشخص العادي. إذا أظهر الموقع صفحة تحقق من الروبوتات، يتوقف التطبيق عن هذا الموقع ويحاول لاحقًا، ولا يتحايل على الحجب أبدًا.',
    tosNote: 'شروط استخدام أمازون ونون لا تسمح بالقراءة الآلية لصفحاتهما. فحص الأسعار بهذه الطريقة قرارك. الخيار الرسمي من أمازون هو Selling Partner API (Product Pricing) ويحتاج إلى تسجيل كمطوّر.',
    col: { product: 'المنتج', page: 'الصفحة', type: 'النوع', price: 'السعر', change: 'التغيّر', vsYou: 'مقارنة بسعرك', status: 'الحالة', checked: 'آخر فحص' },
    kind: { own: 'صفحتك', competitor: 'منافس' },
    cheaper: 'أرخص منك بـ {amount}', pricier: 'أغلى منك بـ {amount}', same: 'نفس سعرك',
    never: 'لم يُفحص بعد', paused: 'تم إيقاف {host} مؤقتًا حتى {time} بعد صفحة تحقق من الروبوتات.',
    emptyTitle: 'لا توجد صفحات مراقبة', emptyBody: 'أضف رابط صفحة منتجك أو صفحة منافس، ثم افحصها.',
    addTitle: 'مراقبة صفحة منتج', product: 'المنتج', url: 'رابط الصفحة', urlHint: 'صفحة منتج على أمازون (‎.eg أو ‎.sa أو ‎.ae) أو نون.',
    label: 'الاسم (اختياري)', labelHint: 'مثلًا اسم البائع.', kindLabel: 'صفحة من؟',
    test: 'جرّب الرابط', testing: 'جارٍ قراءة الصفحة…', testFound: 'السعر: {price}', testNone: 'لم يُعثر على سعر: {status}',
    history: 'سجل الأسعار', historyEmpty: 'لم تُسجَّل أسعار بعد.', historyCaption: 'سعر كل صفحة مراقبة عبر الوقت',
    removeTitle: 'إيقاف مراقبة هذه الصفحة؟', removeBody: 'سيُحذف سجل أسعارها.',
    schedule: 'الفحص التلقائي', scheduleOff: 'متوقف: الفحص يدويًا', scheduleEvery: 'كل {n} ساعات',
    unsupported: 'ندعم صفحات منتجات أمازون ونون فقط.', duplicate: 'هذه الصفحة مراقبة بالفعل.'
  },
  calc: {
    title: 'حاسبة الربح', subtitle: 'ما يتبقى لك من البيع بعد رسوم المنصة',
    store: 'المتجر', profile: 'ملف الرسوم', price: 'سعر البيع', cost: 'تكلفة المنتج', shipping: 'الشحن والتغليف للوحدة',
    ads: 'الإعلانات للوحدة', other: 'تكاليف أخرى للوحدة', product: 'املأ من منتج', noProduct: 'أدخل الأرقام يدويًا',
    referral: 'عمولة البيع', fixed: 'رسوم الإغلاق', fulfilment: 'رسوم التنفيذ', vat: 'ضريبة القيمة المضافة على الرسوم', totalFees: 'رسوم المنصة',
    netProfit: 'الربح للوحدة', margin: 'هامش الربح', roi: 'العائد على التكلفة', breakEven: 'سعر التعادل', costs: 'تكاليفك',
    loss: 'ستخسر عند هذا السعر.', compare: 'نفس المنتج في كل المتاجر', feesNote: 'ملفات الرسوم تقديرات تضعها أنت. طابقها مع جدول رسوم المنصة، فالرسوم تختلف حسب الفئة وتتغير بمرور الوقت.',
    editFees: 'تعديل ملفات الرسوم', enterPrice: 'أدخل سعر البيع لتظهر الأرقام.'
  },
  writer: {
    title: 'كاتب المنتجات', subtitle: 'عناوين ونقاط وأوصاف بالعربية والإنجليزية',
    noKey: 'أضف مفتاح Anthropic API في الإعدادات لاستخدام الكاتب. يبقى المفتاح مشفرًا على هذا الجهاز.', toSettings: 'افتح الإعدادات',
    product: 'ابدأ من منتج', none: 'فارغ', marketplace: 'المنصة', name: 'اسم المنتج', brand: 'العلامة التجارية', category: 'الفئة',
    features: 'ما يميز المنتج', featuresHint: 'معلومة واحدة في كل سطر: المقاس، الخامة، محتويات العلبة، لمن يناسب.',
    audience: 'من يشتريه', keywords: 'كلمات يبحث بها المشترون', tone: 'الأسلوب',
    tones: { clear: 'واضح ومباشر', premium: 'فاخر', friendly: 'ودود' },
    langs: 'اكتب باللغة', both: 'العربية والإنجليزية', arOnly: 'العربية', enOnly: 'الإنجليزية',
    generate: 'اكتب العرض', generating: 'جارٍ الكتابة…', regenerate: 'اكتب مرة أخرى',
    out: { title: 'العنوان', bullets: 'النقاط الرئيسية', description: 'الوصف', keywords: 'كلمات البحث' },
    chars: '{n} / {limit}', bytes: '{n} / {limit} بايت', overLimit: 'تجاوز الحد الاسترشادي لـ {marketplace}',
    translateTo: 'ترجم إلى {lang}', saveDraft: 'حفظ كمسودة', drafts: 'المسودات المحفوظة', draftsEmpty: 'لا توجد مسودات محفوظة بعد.',
    draftSaved: 'تم حفظ المسودة', checkNote: 'راجع كل معلومة قبل النشر. الكاتب لا يعرف إلا ما تخبره به.',
    needName: 'أضف اسم المنتج.', needFeatures: 'أضف معلومة واحدة على الأقل عن المنتج.', lang: { ar: 'العربية', en: 'الإنجليزية' },
    errors: {
      badKey: 'لم تقبل Anthropic مفتاح API. راجعه في الإعدادات.', forbidden: 'هذا المفتاح غير مسموح له باستخدام هذا النموذج.', model: 'هذا النموذج غير متاح لهذا المفتاح. اختر نموذجًا آخر من الإعدادات.',
      rateLimited: 'طلبات كثيرة في الوقت الحالي. انتظر دقيقة وحاول مرة أخرى.', overloaded: 'خوادم Anthropic مشغولة الآن. حاول بعد دقيقة.', timeout: 'استغرق الطلب وقتًا طويلًا. حاول مرة أخرى.',
      network: 'تعذر الوصول إلى Anthropic. تحقق من اتصالك بالإنترنت.', billing: 'حسابك في Anthropic يحتاج إلى رصيد أو وسيلة دفع.', refused: 'رفض النموذج كتابة هذا العرض.',
      truncated: 'وصل العرض ناقصًا. حاول مرة أخرى بمعلومات أقل.', badOutput: 'تعذرت قراءة الرد. حاول مرة أخرى.', badRequest: 'رفضت Anthropic الطلب.', noKey: 'أضف مفتاح API من الإعدادات أولًا.'
    },
    fallbackNote: 'إذا رفض النموذج طلبًا، تعيد Anthropic المحاولة تلقائيًا مرة واحدة على نموذج آخر.'
  },
  alerts: {
    title: 'التنبيهات', markAll: 'تحديد الكل كمقروء', empty: 'لا توجد تنبيهات جديدة.',
    low_stock: 'مخزون {name} منخفض في {store}: متبقٍ {qty}.',
    out_of_stock: 'نفد مخزون {name} في {store}.',
    undercut: 'منافس يبيع {name} بسعر {price}، أقل من سعرك {own}.',
    price_change: '{name}: تغيّر السعر من {from} إلى {to}.',
    blocked: 'أظهر {host} صفحة تحقق من الروبوتات. تم إيقاف فحص الأسعار هناك مؤقتًا.'
  },
  settings: {
    title: 'الإعدادات', subtitle: 'المتاجر والرسوم وفحص الأسعار والكاتب وبياناتك',
    tabs: { general: 'عام', stores: 'المتاجر', fees: 'الرسوم', prices: 'فحص الأسعار', ai: 'كاتب المنتجات', data: 'بياناتك' },
    language: 'اللغة', theme: 'المظهر', themes: { system: 'مثل جهازي', light: 'فاتح', dark: 'داكن' },
    notifications: 'إشعارات سطح المكتب', notificationsHint: 'عند انخفاض المخزون وعندما يبيع منافس بسعر أقل.',
    lowStock: 'حد التنبيه الافتراضي للمخزون', lowStockHint: 'يُستخدم عندما لا يكون للمنتج حد تنبيه خاص به.',
    undercut: 'نبّهني عندما يكون المنافس أرخص',
    storesHint: 'فعّل المتاجر التي تبيع فيها. إيقاف المتجر يخفيه مع الاحتفاظ ببياناته.',
    addStore: 'إضافة متجر', storeExists: 'هذا المتجر موجود بالفعل.',
    fees: { name: 'اسم الملف', referral: 'عمولة البيع %', minReferral: 'الحد الأدنى للعمولة', fixed: 'رسوم الإغلاق للقطعة', fulfilment: 'رسوم التنفيذ للقطعة', vat: 'ضريبة القيمة المضافة على الرسوم %', default: 'الافتراضي لهذا المتجر', add: 'إضافة ملف', example: 'القيم المبدئية أمثلة وليست رسومًا حقيقية. استبدلها بالأرقام من جدول الرسوم الخاص بك.' },
    priceSchedule: 'افحص الصفحات المراقبة تلقائيًا', priceHint: 'يعمل الفحص فقط أثناء فتح التطبيق.',
    ai: {
      key: 'مفتاح Anthropic API', keyHint: 'أنشئ مفتاحًا من console.anthropic.com. يُشفَّر باستخدام سلسلة مفاتيح جهازك ولا يغادر التطبيق إلا للاتصال بـ Anthropic.',
      set: 'حفظ المفتاح', replace: 'استبدال المفتاح', clear: 'إزالة المفتاح', test: 'اختبار المفتاح', ok: 'المفتاح يعمل.', has: 'تم حفظ مفتاح.', none: 'لم يُحفظ مفتاح.',
      noEncryption: 'لا يوجد على هذا الجهاز سلسلة مفاتيح يمكن للتطبيق استخدامها، لذلك لا يمكن حفظ المفتاح بأمان.', model: 'النموذج'
    },
    data: {
      folder: 'مجلد البيانات', backup: 'نسخ احتياطي', backupHint: 'يحفظ نسخة من كل بياناتك في ملف تختاره.', backedUp: 'تم حفظ النسخة في {path}',
      restore: 'استعادة من نسخة احتياطية', restoreHint: 'يستبدل كل شيء بالنسخة الاحتياطية ثم يعيد تحميل التطبيق.', restoreConfirm: 'استبدال كل البيانات الحالية بالنسخة الاحتياطية؟',
      demo: 'تحميل بيانات تجريبية', demoHint: 'يضيف منتجات وطلبات تجريبية لتستكشف التطبيق. احذفها بإعادة الضبط.',
      reset: 'إعادة ضبط كل شيء', resetHint: 'يحذف كل المنتجات والطلبات والصفحات المراقبة والمسودات.', resetConfirm: 'حذف كل البيانات؟ لا يمكن التراجع. خذ نسخة احتياطية أولًا إن كنت قد تحتاجها.',
      version: 'الإصدار {v}'
    }
  },
  setup: {
    title: 'مرحبًا بك في {app}', body: 'اختر المتاجر التي تبيع فيها. يمكنك تغيير ذلك لاحقًا من الإعدادات.',
    language: 'اللغة', stores: 'متاجرك', demo: 'ابدأ ببيانات تجريبية', demoHint: 'منتجات تجريبية وطلبات 60 يومًا، ليظهر في كل شاشة ما يمكن استكشافه.',
    start: 'ابدأ', needStore: 'اختر متجرًا واحدًا على الأقل.'
  },
  chart: {
    legend: 'مفتاح الرسم', date: 'التاريخ', total: 'الإجمالي', period: 'الفترة',
    perDay: 'عمود لكل يوم', perTwoDays: 'عمود لكل يومين', perFewDays: 'عمود لكل {n} أيام', perManyDays: 'عمود لكل {n} يومًا'
  }
}
