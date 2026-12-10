import catalog from "../../data/opportunities.json";
import type { Opportunity, Category } from "@/lib/opportunities";

export type OpportunityLanguage = "en" | "ru" | "kk";

type LocalizedValue = Partial<Record<OpportunityLanguage, string>>;
type LocalizedList = Partial<Record<OpportunityLanguage, string[]>>;

type CatalogRecord = {
  id: string;
  organization?: string;
  title?: LocalizedValue;
  description?: LocalizedValue;
  requirements_checklist?: LocalizedList;
  category?: string;
};

const CATEGORY_MAP: Record<string, Category> = {
  scholarship: "Scholarships",
  internship: "Internships",
  research: "Research",
  fellowship: "Research",
  competition: "Competitions",
  hackathon: "Competitions",
  leadership: "Leadership Programs",
  exchange: "Leadership Programs",
  entrepreneurship: "Projects",
  course: "Projects",
  summer_school: "Summer Programs",
  summer_program: "Summer Programs",
  summer_programs: "Summer Programs",
  volunteering: "Volunteering",
  project: "Projects",
  projects: "Projects",
  courses: "Projects",
};


const FIELD_LABELS: Record<string, Partial<Record<OpportunityLanguage, string>>> = {

  sustainable_development: { ru: "Устойчивое развитие", kk: "Тұрақты даму" },
  english_language: { ru: "Английский язык", kk: "Ағылшын тілі" },
  language_learning: { ru: "Изучение языков", kk: "Тіл үйрену" },
  networking: { ru: "Профессиональные связи", kk: "Кәсіби байланыстар" },
  advocacy: { ru: "Адвокация", kk: "Адвокация" },
  sciences: { ru: "Естественные науки", kk: "Жаратылыстану ғылымдары" },
  policy: { ru: "Государственная политика", kk: "Мемлекеттік саясат" },


  academic_preparation: { ru: "Академическая подготовка", kk: "Академиялық дайындық" },
  civic_engagement: { ru: "Гражданское участие", kk: "Азаматтық қатысу" },
  construction: { ru: "Строительство", kk: "Құрылыс" },
  cultural_immersion: { ru: "Погружение в культуру", kk: "Мәдени ортаға ену" },
  development_economics: { ru: "Экономика развития", kk: "Даму экономикасы" },
  earth_science: { ru: "Науки о Земле", kk: "Жер туралы ғылымдар" },
  economic_development: { ru: "Экономическое развитие", kk: "Экономикалық даму" },
  environmental_science: { ru: "Науки об окружающей среде", kk: "Қоршаған орта туралы ғылым" },
  european_culture: { ru: "Европейская культура", kk: "Еуропа мәдениеті" },
  fully_funded: { ru: "Полное финансирование", kk: "Толық қаржыландыру" },
  geology: { ru: "Геология", kk: "Геология" },
  girls_education: { ru: "Образование девочек", kk: "Қыздардың білімі" },
  global_issues: { ru: "Глобальные проблемы", kk: "Жаһандық мәселелер" },
  global_policy: { ru: "Глобальная политика", kk: "Жаһандық саясат" },
  guidance: { ru: "Наставничество и поддержка", kk: "Бағыт-бағдар және қолдау" },
  industry_experience: { ru: "Опыт работы в отрасли", kk: "Саладағы тәжірибе" },
  intellectual_property: { ru: "Интеллектуальная собственность", kk: "Зияткерлік меншік" },
  intercultural: { ru: "Межкультурный обмен", kk: "Мәдениетаралық байланыс" },
  international_education: { ru: "Международное образование", kk: "Халықаралық білім" },
  invention: { ru: "Изобретательство", kk: "Өнертапқыштық" },
  online_impact: { ru: "Онлайн-проекты с общественным эффектом", kk: "Онлайн қоғамдық жобалар" },
  online_learning: { ru: "Онлайн-обучение", kk: "Онлайн оқу" },
  peacebuilding: { ru: "Миротворчество", kk: "Бейбітшілік орнату" },
  personal_development: { ru: "Личностное развитие", kk: "Жеке даму" },
  postgraduate_study: { ru: "Послевузовское обучение", kk: "Жоғары оқу орнынан кейінгі білім" },
  problem_solving: { ru: "Решение проблем", kk: "Мәселелерді шешу" },
  product_design: { ru: "Продуктовый дизайн", kk: "Өнім дизайны" },
  professional_development: { ru: "Профессиональное развитие", kk: "Кәсіби даму" },
  regional_cooperation: { ru: "Региональное сотрудничество", kk: "Өңірлік ынтымақтастық" },
  synthetic_biology: { ru: "Синтетическая биология", kk: "Синтетикалық биология" },
  teamwork: { ru: "Командная работа", kk: "Командалық жұмыс" },
  undergraduate_study: { ru: "Бакалавриат", kk: "Бакалавриат" },
  work_readiness: { ru: "Подготовка к работе", kk: "Еңбекке дайындық" },

  ai: { ru: "Искусственный интеллект", kk: "Жасанды интеллект" },
  algorithms: { ru: "Алгоритмы", kk: "Алгоритмдер" },
  artificial_intelligence: { ru: "Искусственный интеллект", kk: "Жасанды интеллект" },
  arts: { ru: "Искусство", kk: "Өнер" },
  astronomy: { ru: "Астрономия", kk: "Астрономия" },
  biology: { ru: "Биология", kk: "Биология" },
  biotechnology: { ru: "Биотехнологии", kk: "Биотехнология" },
  business: { ru: "Бизнес", kk: "Бизнес" },
  certificates: { ru: "Сертификаты", kk: "Сертификаттар" },
  chemistry: { ru: "Химия", kk: "Химия" },
  civic_education: { ru: "Гражданское образование", kk: "Азаматтық білім" },
  community_service: { ru: "Общественная деятельность", kk: "Қоғамдық қызмет" },
  competitive_programming: { ru: "Спортивное программирование", kk: "Спорттық бағдарламалау" },
  computer_science: { ru: "Информатика", kk: "Информатика" },
  conservation: { ru: "Охрана природы", kk: "Табиғатты қорғау" },
  creative: { ru: "Творчество", kk: "Шығармашылық" },
  culture: { ru: "Культура", kk: "Мәдениет" },
  cybersecurity: { ru: "Кибербезопасность", kk: "Киберқауіпсіздік" },
  data_science: { ru: "Наука о данных", kk: "Деректер ғылымы" },
  debate: { ru: "Дебаты", kk: "Пікірсайыс" },
  design: { ru: "Дизайн", kk: "Дизайн" },
  diplomacy: { ru: "Дипломатия", kk: "Дипломатия" },
  ecology: { ru: "Экология", kk: "Экология" },
  economics: { ru: "Экономика", kk: "Экономика" },
  engineering: { ru: "Инженерия", kk: "Инженерия" },
  entrepreneurship: { ru: "Предпринимательство", kk: "Кәсіпкерлік" },
  environment: { ru: "Окружающая среда", kk: "Қоршаған орта" },
  exchange: { ru: "Обменные программы", kk: "Алмасу бағдарламалары" },
  film: { ru: "Кино", kk: "Кино" },
  finance: { ru: "Финансы", kk: "Қаржы" },
  financial_literacy: { ru: "Финансовая грамотность", kk: "Қаржылық сауаттылық" },
  global_health: { ru: "Глобальное здравоохранение", kk: "Жаһандық денсаулық сақтау" },
  hackathon: { ru: "Хакатоны", kk: "Хакатондар" },
  human_rights: { ru: "Права человека", kk: "Адам құқықтары" },
  humanities: { ru: "Гуманитарные науки", kk: "Гуманитарлық ғылымдар" },
  innovation: { ru: "Инновации", kk: "Инновациялар" },
  international_relations: { ru: "Международные отношения", kk: "Халықаралық қатынастар" },
  investing: { ru: "Инвестиции", kk: "Инвестициялар" },
  languages: { ru: "Языки", kk: "Тілдер" },
  leadership: { ru: "Лидерство", kk: "Көшбасшылық" },
  linguistics: { ru: "Лингвистика", kk: "Лингвистика" },
  logic: { ru: "Логика", kk: "Логика" },
  machine_learning: { ru: "Машинное обучение", kk: "Машиналық оқыту" },
  math: { ru: "Математика", kk: "Математика" },
  mathematics: { ru: "Математика", kk: "Математика" },
  media: { ru: "Медиа", kk: "Медиа" },
  medicine: { ru: "Медицина", kk: "Медицина" },
  mentorship: { ru: "Наставничество", kk: "Тәлімгерлік" },
  music: { ru: "Музыка", kk: "Музыка" },
  physics: { ru: "Физика", kk: "Физика" },
  programming: { ru: "Программирование", kk: "Бағдарламалау" },
  public_health: { ru: "Общественное здравоохранение", kk: "Қоғамдық денсаулық сақтау" },
  public_speaking: { ru: "Публичные выступления", kk: "Көпшілік алдында сөйлеу" },
  research: { ru: "Исследования", kk: "Зерттеулер" },
  robotics: { ru: "Робототехника", kk: "Робототехника" },
  sat_prep: { ru: "Подготовка к SAT", kk: "SAT емтиханына дайындық" },
  scholarship: { ru: "Стипендии", kk: "Стипендиялар" },
  science: { ru: "Наука", kk: "Ғылым" },
  social_entrepreneurship: { ru: "Социальное предпринимательство", kk: "Әлеуметтік кәсіпкерлік" },
  social_impact: { ru: "Социальное влияние", kk: "Әлеуметтік ықпал" },
  social_innovation: { ru: "Социальные инновации", kk: "Әлеуметтік инновациялар" },
  social_sciences: { ru: "Социальные науки", kk: "Әлеуметтік ғылымдар" },
  stem: { ru: "STEM", kk: "STEM" },
  sustainability: { ru: "Устойчивое развитие", kk: "Тұрақты даму" },
  technology: { ru: "Технологии", kk: "Технологиялар" },
  volunteering: { ru: "Волонтёрство", kk: "Волонтерлік" },
  water_resources: { ru: "Водные ресурсы", kk: "Су ресурстары" },
  women_in_tech: { ru: "Женщины в технологиях", kk: "Технологиядағы әйелдер" },
  writing: { ru: "Письмо и тексты", kk: "Жазу" },
  youth_participation: { ru: "Участие молодёжи", kk: "Жастардың қатысуы" },
};

export function localizeOpportunityField(value: string, language: OpportunityLanguage): string {
  const key = value.trim().toLowerCase().replace(/[ -]+/g, "_");
  const translated = FIELD_LABELS[key]?.[language];
  if (translated) return translated;
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const catalogRecords = catalog as CatalogRecord[];
const byId = new Map(catalogRecords.map((record) => [record.id, record]));
const byEnglishTitle = new Map(
  catalogRecords.map((record) => [record.title?.en?.trim().toLowerCase() ?? "", record]),
);

function localizedText(
  value: LocalizedValue | undefined,
  language: OpportunityLanguage,
  fallback: string,
): string {
  return value?.[language]?.trim() || value?.en?.trim() || fallback;
}

function localizedList(
  value: LocalizedList | undefined,
  language: OpportunityLanguage,
  fallback: string[],
): string[] {
  const translated = value?.[language];
  if (translated?.length) return translated;
  const english = value?.en;
  return english?.length ? english : fallback;
}

/** Applies curated RU/KK/EN copy without changing stable IDs or eligibility data. */
export function localizeOpportunity(
  opportunity: Opportunity,
  language: OpportunityLanguage,
): Opportunity {
  const record =
    byId.get(opportunity.localizationId ?? "") ??
    byId.get(opportunity.id) ??
    byEnglishTitle.get(opportunity.title.trim().toLowerCase());
  const normalizedCategory = opportunity.category
    .trim()
    .toLowerCase()
    .replace(/[ -]+/g, "_");
  const category = CATEGORY_MAP[normalizedCategory] ?? opportunity.category;
  if (!record) {
    return {
      ...opportunity,
      category,
    };
  }

  return {
    ...opportunity,
    title: localizedText(record.title, language, opportunity.title),
    description: localizedText(record.description, language, opportunity.description),
    requirements: localizedList(
      record.requirements_checklist,
      language,
      opportunity.requirements,
    ),
    category: (CATEGORY_MAP[record.category ?? ""] ?? category) as Category,
  };
}

export function localizeOpportunities(
  opportunities: Opportunity[],
  language: OpportunityLanguage,
): Opportunity[] {
  return opportunities.map((opportunity) => localizeOpportunity(opportunity, language));
}

export function localizeCountry(value: string, language: OpportunityLanguage): string {
  const normalized = value.trim();
  if (normalized.toLowerCase() === "kazakhstan") {
    return language === "ru" ? "Казахстан" : language === "kk" ? "Қазақстан" : "Kazakhstan";
  }
  if (/^[A-Z]{2}$/.test(normalized)) {
    try {
      const locale = language === "ru" ? "ru-RU" : language === "kk" ? "kk-KZ" : "en";
      return new Intl.DisplayNames([locale], { type: "region" }).of(normalized) ?? normalized;
    } catch {
      return normalized;
    }
  }
  return normalized;
}

export function localizeMatchBadge(value: string, language: OpportunityLanguage): string {
  const labels: Record<string, Record<OpportunityLanguage, string>> = {
    Explore: { en: "Explore", ru: "Изучить", kk: "Зерттеу" },
    "Check Eligibility": { en: "Check eligibility", ru: "Проверь требования", kk: "Талаптарды тексер" },
    "Top Fit": { en: "Top fit", ru: "Отличное совпадение", kk: "Өте жақсы сәйкестік" },
    Recommended: { en: "Recommended", ru: "Рекомендуем", kk: "Ұсынылады" },
  };
  return labels[value]?.[language] ?? value;
}

export function localizeMatchReason(value: string, language: OpportunityLanguage): string {
  const exact: Record<string, Record<OpportunityLanguage, string>> = {
    "Addresses causes you care about": {
      en: "Addresses causes you care about",
      ru: "Связано с темами, которые тебе важны",
      kk: "Саған маңызды мәселелермен байланысты",
    },
    "Strong signal for university applications": {
      en: "Strong signal for university applications",
      ru: "Усилит твою заявку в университет",
      kk: "Университетке өтініміңді күшейтеді",
    },
    "Matches your goal to compete": {
      en: "Matches your goal to compete",
      ru: "Соответствует твоей цели участвовать в конкурсах",
      kk: "Байқауларға қатысу мақсатыңа сай",
    },
    "Matches your goal to build": {
      en: "Matches your goal to build",
      ru: "Поможет воплотить проект в жизнь",
      kk: "Жоба жасау мақсатыңа сай",
    },
    "Includes mentorship": {
      en: "Includes mentorship",
      ru: "Предусмотрено наставничество",
      kk: "Тәлімгерлік қарастырылған",
    },
    "Matches your preferred opportunity type": {
      en: "Matches your preferred opportunity type",
      ru: "Соответствует выбранному типу возможностей",
      kk: "Таңдаған мүмкіндік түріне сай",
    },
    "Hands-on skill building": {
      en: "Hands-on skill building",
      ru: "Практическое развитие навыков",
      kk: "Дағдыларды тәжірибе арқылы дамыту",
    },
    "A broad, high-signal opportunity worth considering": {
      en: "A broad, high-signal opportunity worth considering",
      ru: "Перспективная возможность, которую стоит рассмотреть",
      kk: "Қарастыруға тұрарлық перспективалы мүмкіндік",
    },
  };
  if (value.startsWith("Aligns with your interest in ")) {
    const interests = value
      .slice("Aligns with your interest in ".length)
      .split(" & ")
      .map((interest) => localizeOpportunityField(interest, language))
      .join(language === "ru" ? " и " : language === "kk" ? " және " : " & ");
    return language === "ru"
      ? `Соответствует твоим интересам: ${interests}`
      : language === "kk"
        ? `Қызығушылықтарыңа сай: ${interests}`
        : value;
  }
  return exact[value]?.[language] ?? value;
}
