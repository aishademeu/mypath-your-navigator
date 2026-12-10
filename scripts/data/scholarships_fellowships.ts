import { OpportunityContract } from './types';

export const SCHOLARSHIPS_FELLOWSHIPS: OpportunityContract[] = [
  {
    id: "rise-global-initiative-2027",
    slug: "rise-global-initiative-2027",
    title: {
      ru: "Глобальная программа Rise для подростков 15–17 лет",
      kk: "15–17 жастағы жасөспірімдерге арналған Rise жаһандық бағдарламасы",
      en: "Rise Global Initiative for Young Leaders (Ages 15–17)"
    },
    organization: "Schmidt Futures & The Rhodes Trust",
    category: "scholarship",
    directions: ["leadership", "social_sciences", "stem", "entrepreneurship"],
    description: {
      ru: "Масштабная всемирная инициатива, находящая многообещающих подростков (15–17 лет) и поддерживающая их на протяжении всей жизни. Финалисты получают пожизненную поддержку: финансирование обучения в университете, менторство, участие в глобальном саммите, гранты на социальные и научные проекты.",
      kk: "15–17 жастағы дарынды жастарды өмір бойы қолдайтын жаһандық бастама. Жеңімпаздар университетте тегін оқу, жеке тәлімгерлік, әлемдік саммитке қатысу және ғылыми/әлеуметтік жобаларына қаржылық гранттар алады.",
      en: "Global talent program by Schmidt Futures and Rhodes Trust that finds brilliant young people (ages 15–17) and supports them for life. Finalists receive lifelong benefits including university scholarships, mentorship, tech packages, and project funding."
    },
    summary: {
      ru: "Пожизненная поддержка для подростков 15–17 лет: университетские гранты, менторство и саммит за рубежом.",
      kk: "15–17 жастағы жастарға өмір бойғы қолдау: ЖОО гранттары, тәлімгерлік және халықаралық саммит.",
      en: "Lifelong opportunity program for ages 15–17 offering university scholarships, mentorship, and funding."
    },
    requirements_checklist: {
      ru: ["Возраст строго 15–17 лет на дату отбора", "Создание индивидуального проекта (Rise Individual Project) для решения реальной проблемы", "Прохождение заданий и видео-интервью в приложении"],
      kk: ["Іріктеу күніне сәйкес жасы қатаң 15–17 аралығында болу", "Өзекті мәселені шешуге бағытталған жеке жоба (Rise Individual Project) жасау", "Қосымшадағы тапсырмалар мен бейнесұхбатты орындау"],
      en: ["Ages 15–17 as of cycle criteria", "Completion of an individual project addressing a real community need", "Peer evaluations and video submissions via app"]
    },
    official_url: "https://www.risefortheworld.org",
    source_url: "https://www.risefortheworld.org",
    cost_type: "fully_funded",
    cost_amount: null,
    cost_currency: null,
    format: "hybrid",
    location: "Global / Residential Summit",
    min_grade: 9,
    max_grade: 11,
    min_age: 15,
    max_age: 17,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для граждан любой страны мира.",
    language_requirements: ["en"],
    deadline_type: "unknown",
    deadline_date: null,
    cycle_year: 2027,
    status: "needs_review",
    translation_source: "human",
    verified_at: "2026-12-10T00:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "The claimed Jan 15, 2027 deadline and guaranteed lifelong benefits could not be confirmed from current official cycle information. Keep needs_review pending confirmation of the next cycle, eligibility and exact benefits."
  },
  {
    id: "uwc-international-scholarships-2027",
    slug: "uwc-international-scholarships-2027",
    title: {
      ru: "Стипендии колледжей объединенного мира UWC (United World Colleges)",
      kk: "UWC (United World Colleges) біріккен әлем колледждерінің стипендиялары",
      en: "United World Colleges (UWC) International Diploma Scholarships"
    },
    organization: "UWC International / UWC Kazakhstan National Committee",
    category: "scholarship",
    directions: ["leadership", "humanities", "social_sciences", "stem"],
    description: {
      ru: "Двухгодичная программа международного бакалавриата (IB Diploma) в 18 международных колледжах UWC по всему миру (Великобритания, Канада, Италия, Сингапур, Армения и др.). Национальный комитет UWC в Казахстане ежегодно отбирает школьников 16–18 лет и распределяет полные и частичные стипендии на обучение и проживание.",
      kk: "Әлемнің 18 еліндегі UWC колледждерінде 2 жылдық IB дипломы бойынша оқу бағдарламасы. Қазақстандағы UWC ұлттық комитеті 16–18 жастағы оқушыларды іріктеп, оқу мен жатақханаға толық және ішінара гранттар бөледі.",
      en: "Two-year pre-university International Baccalaureate (IB) diploma program across 18 UWC colleges globally (UK, Canada, Italy, Singapore, Armenia, etc.). The UWC Kazakhstan National Committee awards need-based full and partial scholarships."
    },
    summary: {
      ru: "Полные и частичные стипендии на 2-летнее обучение по программе IB в международных колледжах UWC.",
      kk: "Әлемдегі 18 UWC колледжінде 2 жылдық IB бағдарламасы бойынша тегін оқу гранттары.",
      en: "Need-based full and partial scholarships for 2-year IB diploma studies across 18 UWC international colleges."
    },
    requirements_checklist: {
      ru: ["Возраст 16–18 лет на момент начала обучения", "Гражданство Казахстана или статус резидента", "Академическая успеваемость, общественная активность и прохождение интервью"],
      kk: ["Оқу басталатын уақытта 16–18 жаста болу", "Қазақстан азаматы немесе резиденті болу", "Жақсы оқу үлгерімі, қоғамдық белсенділік және сұхбат кезеңінен өту"],
      en: ["Ages 16–18 at entry", "Citizen or permanent resident of Kazakhstan", "Demonstrated community engagement and panel interview"]
    },
    official_url: "https://www.uwc.org",
    source_url: "https://kz.uwc.org",
    cost_type: "fully_funded",
    cost_amount: null,
    cost_currency: null,
    format: "offline",
    location: "Global Campuses (18 Countries)",
    min_grade: 10,
    max_grade: 11,
    min_age: 16,
    max_age: 18,
    eligibility_countries: ["KZ"],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Отбор для школьников Казахстана проходит через UWC Kazakhstan.",
    language_requirements: ["en"],
    deadline_type: "fixed",
    deadline_date: "2026-11-15",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по официальному порталу kz.uwc.org. Дедлайн приема анкет в ноябре."
  },
  {
    id: "the-diana-award-2027",
    slug: "the-diana-award-2027",
    title: {
      ru: "Международная премия имени принцессы Дианы (The Diana Award)",
      kk: "Диана ханшайым атындағы халықаралық сыйлық (The Diana Award)",
      en: "The Diana Award for Young Changemakers"
    },
    organization: "The Diana Award Foundation",
    category: "fellowship",
    directions: ["leadership", "social_sciences"],
    description: {
      ru: "Самая престижная гуманитарная награда в мире для молодых людей в возрасте от 9 до 25 лет за их вклад в развитие общества и волонтерство. Кандидаты выдвигаются третьими лицами (учителями, наставниками) за бескорыстное служение обществу и социальные проекты.",
      kk: "9 бен 25 жас аралығындағы жастардың қоғамға қосқан үлесі мен еріктілік қызметі үшін берілетін әлемдегі ең беделді марапаттардың бірі. Кандидаттарды мұғалімдер немесе тәлімгерлер ұсынады.",
      en: "The most prestigious accolade a young person aged 9–25 can receive for their social action or humanitarian work. Established in memory of Diana, Princess of Wales, candidates must be nominated by professionals who know them in a personal or work capacity."
    },
    summary: {
      ru: "Престижная всемирная награда для юных лидеров и волонтеров за реальные социальные изменения.",
      kk: "Қоғамдық өзгерістерге үлес қосқан жас көшбасшылар мен еріктілерге арналған беделді әлемдік марапат.",
      en: "Prestigious global award recognizing inspirational young changemakers and humanitarians aged 9–25."
    },
    requirements_checklist: {
      ru: ["Возраст от 9 до 25 лет", "Номинация от профессионального наставника (учителя, руководителя НПО, не родственника)", "Подтвержденная социальная или волонтерская деятельность длительностью от 12 месяцев"],
      kk: ["9 бен 25 жас аралығы", "Кәсіби тәлімгерден (мұғалімнен, туыс емес тұлғадан) ұсыныс-номинация", "Кемінде 12 ай бойы расталған әлеуметтік немесе еріктілік белсенділік"],
      en: ["Ages 9–25", "Nominated by a professional (non-family member)", "Sustained social or humanitarian impact of 12+ months"]
    },
    official_url: "https://diana-award.org.uk",
    source_url: "https://diana-award.org.uk",
    cost_type: "free",
    cost_amount: null,
    cost_currency: null,
    format: "online",
    location: "Global / United Kingdom",
    min_grade: 7,
    max_grade: 12,
    min_age: 13,
    max_age: 18,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для кандидатов из любых стран мира.",
    language_requirements: ["en"],
    deadline_type: "annual_estimate",
    deadline_date: "2027-08-01",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по diana-award.org.uk."
  },
  {
    id: "ashoka-young-changemakers-2027",
    slug: "ashoka-young-changemakers-2027",
    title: {
      ru: "Сеть молодых социальных инноваторов Ashoka Young Changemakers",
      kk: "Ashoka Young Changemakers жас әлеуметтік инноваторлар желісі",
      en: "Ashoka Young Changemakers Global Network"
    },
    organization: "Ashoka: Innovators for the Public",
    category: "fellowship",
    directions: ["leadership", "social_sciences", "entrepreneurship"],
    description: {
      ru: "Глобальная сеть и сообщество подростков-лидеров (до 20 лет), основавших собственные действующие инициативы, общественные движения или социальные предприятия. Члены сообщества получают доступ к международным саммитам, СМИ и грантодателям.",
      kk: "Өздерінің әлеуметтік бастамаларын немесе қоғамдық қозғалыстарын құрған жасөспірім көшбасшыларға арналған жаһандық желі. Қатысушылар халықаралық саммиттерге және гранттарға қол жеткізеді.",
      en: "Global network of teen changemakers (under 20) who have launched active social initiatives, community ventures, or campaigns. Members access global visibility, peer cohorts, and mentorship from social entrepreneurs."
    },
    summary: {
      ru: "Международное сообщество подростков, создавших свои социальные проекты и общественные инициативы.",
      kk: "Өздерінің әлеуметтік жобаларын бастаған жас көшбасшыларға арналған халықаралық қауымдастық.",
      en: "Global fellowship for teen social entrepreneurs who have launched initiatives addressing social issues."
    },
    requirements_checklist: {
      ru: ["Возраст до 20 лет", "Основатель или сооснователь действующего социального проекта с доказанным воздействием", "Сформированная команда единомышленников"],
      kk: ["20 жасқа дейін", "Нақты нәтижесі бар әлеуметтік жобаның негізін қалаушы немесе бірлескен жетекшісі", "Бірлесіп жұмыс істейтін команданың болуы"],
      en: ["Under 20 years old", "Founder or co-founder of an active social venture", "Demonstrated team leadership and local impact"]
    },
    official_url: "https://www.ashoka.org",
    source_url: "https://www.ashoka.org/en-us/program/ashoka-young-changemakers",
    cost_type: "free",
    cost_amount: null,
    cost_currency: null,
    format: "hybrid",
    location: "Global",
    min_grade: 8,
    max_grade: 12,
    min_age: 13,
    max_age: 18,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для кандидатов по всему миру.",
    language_requirements: ["en"],
    deadline_type: "rolling",
    deadline_date: null,
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по официальному сайту Ashoka."
  },
  {
    id: "afs-global-stem-academies-2027",
    slug: "afs-global-stem-academies-2027",
    title: {
      ru: "Глобальные стипендиальные STEM-академии AFS",
      kk: "AFS жаһандық STEM-академияларының тегін стипендиялары",
      en: "AFS Global STEM Academies Full Scholarships"
    },
    organization: "AFS Intercultural Programs & bp",
    category: "scholarship",
    directions: ["stem", "environmental_science", "leadership"],
    description: {
      ru: "Полностью финансируемая стипендиальная программа для школьников 15–17,5 лет со всего мира. Включает 12-недельный интерактивный онлайн-курс по устойчивому развитию и технологиям, а также полностью оплачиваемую 4-недельную выездную академию в Египте, Бразилии, Индии, Европе или США.",
      kk: "15–17,5 жастағы оқушыларға арналған толық тегін стипендиялық бағдарлама. 12 апталық онлайн курс және Египет, Бразилия, Үндістан немесе АҚШ-та 4 апталық оқу лагерін қамтиды. Барлық шығындар төленеді.",
      en: "Fully funded global scholarship program for students ages 15–17.5. Combines a 12-week virtual curriculum on sustainability and STEM with a fully funded 4-week in-person academy in Egypt, Brazil, India, Europe, or the USA."
    },
    summary: {
      ru: "100% оплачиваемая программа в области STEM и климата: 12 недель онлайн + 4 недели лагеря за рубежом.",
      kk: "STEM және экология бойынша 100% тегін бағдарлама: 12 апта онлайн + шетелде 4 апталық тәжірибе лагері.",
      en: "Fully funded STEM scholarship: 12-week virtual curriculum followed by a 4-week abroad academy."
    },
    requirements_checklist: {
      ru: ["Возраст от 15 до 17,5 лет на момент старта", "Интерес к STEM, экологии и устойчивому развитию", "Владение английским языком для обучения и общения"],
      kk: ["Бағдарлама басталғанда 15 пен 17,5 жас аралығында болу", "STEM, экология және тұрақты дамуға қызығушылық", "Оқуға қажетті ағылшын тілін меңгеру"],
      en: ["Ages 15 to 17.5 at start", "Strong interest in STEM and sustainability", "Proficient English for international collaboration"]
    },
    official_url: "https://afs.org/global-stem/",
    source_url: "https://afs.org/global-stem/",
    cost_type: "fully_funded",
    cost_amount: null,
    cost_currency: null,
    format: "hybrid",
    location: "Global / Egypt, Brazil, USA, etc.",
    min_grade: 9,
    max_grade: 11,
    min_age: 15,
    max_age: 17,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для школьников из более чем 15 стран, включая Казахстан.",
    language_requirements: ["en"],
    deadline_type: "fixed",
    deadline_date: "2027-01-15",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по afs.org. Полное покрытие перелета, проживания и обучения спонсором bp."
  },
  {
    id: "civics-unplugged-fellowship-2027",
    slug: "civics-unplugged-fellowship-2027",
    title: {
      ru: "Стипендиальная программа гражданских инноваций Civics Unplugged",
      kk: "Civics Unplugged азаматтық инновациялар стипендиялық бағдарламасы",
      en: "Civics Unplugged Civic Innovation Fellowship"
    },
    organization: "Civics Unplugged",
    category: "fellowship",
    directions: ["leadership", "social_sciences"],
    description: {
      ru: "Бесплатная 6-месячная онлайн-программа для старшеклассников, обучающая лидерству, цифровой демократии и созданию устойчивых общественных проектов. Выпускники становятся пожизненными стипендиатами (Civics Fellows) с доступом к микрогрантам и менторам.",
      kk: "Жоғары сынып оқушыларына арналған көшбасшылықты, цифрлық дағдыларды және пайдалы қоғамдық жобаларды үйрететін 6 айлық тегін онлайн бағдарлама. Түлектер гранттар мен менторларға қол жеткізеді.",
      en: "Free 6-month digital leadership fellowship for high school students globally. Fellows learn systems thinking, democratic innovation, and civic entrepreneurship, unlocking lifetime access to project funding and mentors."
    },
    summary: {
      ru: "Бесплатная 6-месячная онлайн-программа по лидерству и социальным проектам для старшеклассников.",
      kk: "Жоғары сыныптарға арналған көшбасшылық және әлеуметтік жобалар бойынша 6 айлық тегін онлайн бағдарлама.",
      en: "Free 6-month leadership and civic entrepreneurship fellowship for high schoolers with microgrant funding."
    },
    requirements_checklist: {
      ru: ["Учащийся 9–12 классов (14–18 лет)", "Стремление развивать общественные инициативы", "Готовность посвящать 2–3 часа в неделю виртуальным сессиям"],
      kk: ["9–12 сынып оқушысы (14–18 жас)", "Қоғамдық бастамаларды дамытуға ниет", "Аптасына 2–3 сағат онлайн сессияларға қатысуға дайындық"],
      en: ["High school student (grades 9–12)", "Passion for civic innovation and leadership", "Commitment of 2–3 hours weekly for virtual cohort sessions"]
    },
    official_url: "https://www.civicsunplugged.org",
    source_url: "https://www.civicsunplugged.org",
    cost_type: "free",
    cost_amount: null,
    cost_currency: null,
    format: "online",
    location: "Global / Online",
    min_grade: 9,
    max_grade: 12,
    min_age: 14,
    max_age: 18,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для школьников по всему миру.",
    language_requirements: ["en"],
    deadline_type: "fixed",
    deadline_date: "2026-12-01",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по civicsunplugged.org."
  },
  {
    id: "world-science-scholars-2027",
    slug: "world-science-scholars-2027",
    title: {
      ru: "Международная стипендия World Science Scholars для юных математиков",
      kk: "Жас математиктерге арналған World Science Scholars халықаралық стипендиясы",
      en: "World Science Scholars Elite Mathematics Fellowship"
    },
    organization: "World Science Festival",
    category: "fellowship",
    directions: ["mathematics", "physics", "stem"],
    description: {
      ru: "Высокоселективная бесплатная двухгодичная онлайн-программа для математически одаренных старшеклассников со всего мира. Стипендиаты изучают применение высшей математики в квантовой физике, нейробиологии и астрономии под руководством всемирно признанных ученых (Брайан Грин и др.).",
      kk: "Дарынды жоғары сынып оқушыларына арналған екі жылдық тегін онлайн бағдарлама. Қатысушылар жоғары математиканы кванттық физика, нейробиология және астрономияда қолдануды әлемдік ғалымдардан үйренеді.",
      en: "Highly selective, free 2-year virtual program for mathematically talented high schoolers globally. Scholars explore advanced mathematics applied to cutting-edge disciplines such as quantum theory and neuroscience under Nobel laureates and world-renowned scientists."
    },
    summary: {
      ru: "Двухгодичная программа по высшей математике и квантовой физике с мировыми учеными для одаренных школьников.",
      kk: "Дарынды оқушыларға арналған кванттық физика мен жоғары математикадан екі жылдық тегін бағдарлама.",
      en: "Elite 2-year fellowship for mathematically gifted high schoolers learning from leading world scientists."
    },
    requirements_checklist: {
      ru: ["Возраст 14–17 лет", "Выдающиеся математические способности (победы в олимпиадах или портфолио решений)", "Рекомендательное письмо преподавателя математики"],
      kk: ["14 пен 17 жас аралығы", "Ерекше математикалық қабілет (олимпиадалық жетістіктер немесе есептер портфолиосы)", "Математика мұғалімінің ұсыныс хаты"],
      en: ["Ages 14–17", "Profound mathematical aptitude (competition record or math portfolio)", "Math teacher recommendation"]
    },
    official_url: "https://worldsciencescholars.com",
    source_url: "https://worldsciencescholars.com",
    cost_type: "free",
    cost_amount: null,
    cost_currency: null,
    format: "online",
    location: "Global / Online",
    min_grade: 8,
    max_grade: 11,
    min_age: 14,
    max_age: 17,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто по всему миру без платы за обучение.",
    language_requirements: ["en"],
    deadline_type: "annual_estimate",
    deadline_date: "2027-04-15",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по worldsciencescholars.com. Обучение полностью бесплатное."
  },
  {
    id: "three-dot-dash-global-teen-leader-2027",
    slug: "three-dot-dash-global-teen-leader-2027",
    title: {
      ru: "Глобальная лидерская программа Three Dot Dash (Global Teen Leaders)",
      kk: "Three Dot Dash (Global Teen Leaders) жаһандық көшбасшылық бағдарламасы",
      en: "Three Dot Dash Global Teen Leader Initiative"
    },
    organization: "We Are Family Foundation",
    category: "fellowship",
    directions: ["leadership", "social_sciences", "entrepreneurship"],
    description: {
      ru: "Международная программа, ежегодно отбирающая около 30 выдающихся подростков (13–19 лет) со всего мира, решающих фундаментальные проблемы мира через социальные проекты. Включает полностью оплачиваемый недельный саммит Just Peace Summit в Нью-Йорке и круглогодичное менторство.",
      kk: "Әлемнің түкпір-түкпірінен өз жобалары арқылы адамзат мәселелерін шешіп жүрген 13–19 жастағы 30 жасөспірімді таңдайтын бағдарлама. Нью-Йорктегі бір апталық тегін саммит пен жыл бойғы тәлімгерлікті қамтиды.",
      en: "Prestigious initiative selecting roughly 30 exceptional teenage leaders (ages 13–19) from around the world addressing basic human needs through innovative social action. Includes an all-expenses-paid Just Peace Summit in New York City and year-round executive mentoring."
    },
    summary: {
      ru: "Полностью оплачиваемый недельный саммит в Нью-Йорке и менторство для подростков с социальными проектами.",
      kk: "Әлеуметтік жобасы бар жасөспірімдерге арналған Нью-Йорктегі тегін саммит және тәлімгерлік бағдарлама.",
      en: "All-expenses-paid leadership summit in New York City and mentorship for young social innovators."
    },
    requirements_checklist: {
      ru: ["Возраст от 13 до 19 лет", "Основатель или руководитель действующего проекта с измеримым социальным эффектом", "Номинация от аккредитованной организации или наставника"],
      kk: ["13 пен 19 жас аралығы", "Нақты әлеуметтік пайда әкелген жобаның негізін қалаушысы немесе жетекшісі", "Ұйымнан немесе тәлімгерден ұсыныс"],
      en: ["Ages 13–19", "Founder/lead of an active venture addressing basic human needs", "Nominated by a qualified nominator"]
    },
    official_url: "https://www.threedotdash.org",
    source_url: "https://www.threedotdash.org",
    cost_type: "fully_funded",
    cost_amount: null,
    cost_currency: null,
    format: "offline",
    location: "New York City, USA",
    min_grade: 8,
    max_grade: 12,
    min_age: 13,
    max_age: 19,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для подростков любых стран, перелет и проживание оплачиваются фондом.",
    language_requirements: ["en"],
    deadline_type: "fixed",
    deadline_date: "2026-11-15",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по threedotdash.org. Номинации на текущий сезон принимаются осенью."
  },
  {
    id: "rotary-youth-exchange-2027",
    slug: "rotary-youth-exchange-2027",
    title: {
      ru: "Программа международного школьного обмена Rotary Youth Exchange",
      kk: "Rotary Youth Exchange халықаралық мектеп алмасу бағдарламасы",
      en: "Rotary Youth Exchange International Program"
    },
    organization: "Rotary International",
    category: "exchange",
    directions: ["leadership", "humanities", "social_sciences"],
    description: {
      ru: "Международная академическая программа долгосрочного (один учебный год) и краткосрочного культурного обмена для школьников 15–19 лет. Участники проживают в принимающих семьях за рубежом, учатся в местной школе и представляют культуру своей страны.",
      kk: "15–19 жастағы оқушыларға арналған бір жылдық немесе қысқа мерзімді халықаралық мәдени алмасу бағдарламасы. Қатысушылар шетелдік отбасыларда тұрып, жергілікті мектепте білім алады.",
      en: "Global cultural and academic exchange program for secondary school students ages 15–19. Offers long-term (academic year) and short-term exchanges where students live with host families, attend local high schools, and build cross-cultural diplomacy."
    },
    summary: {
      ru: "Годичная учеба и проживание в семье в более чем 100 странах мира через клубы Rotary.",
      kk: "Rotary клубтары арқылы әлемнің 100-ден астам еліндегі мектептерде 1 жыл тегін оқу бағдарламасы.",
      en: "Academic year exchange program living with host families in 100+ countries sponsored by Rotary clubs."
    },
    requirements_checklist: {
      ru: ["Возраст 15–19 лет", "Хорошая успеваемость и лидерский потенциал", "Спонсорство местного Ротари-клуба и собеседование"],
      kk: ["15 пен 19 жас аралығы", "Жақсы оқу үлгерімі және көшбасшылық қабілет", "Жергілікті Ротари-клубтың қолдауы және сұхбаттан өту"],
      en: ["Ages 15–19", "Demonstrated leadership and academic record", "Sponsorship by local Rotary Club and family interview"]
    },
    official_url: "https://www.rotary.org/en/our-programs/youth-exchanges",
    source_url: "https://www.rotary.org/en/our-programs/youth-exchanges",
    cost_type: "paid",
    cost_amount: 1500,
    cost_currency: "USD",
    format: "offline",
    location: "100+ Countries Worldwide",
    min_grade: 9,
    max_grade: 12,
    min_age: 15,
    max_age: 19,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Доступно через региональные клубы Ротари.",
    language_requirements: ["en"],
    deadline_type: "annual_estimate",
    deadline_date: "2026-12-15",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по rotary.org. Обучение и жилье предоставляются бесплатно, оплачивается страховка и перелет."
  },
  {
    id: "yygs-financial-aid-scholarship-2027",
    slug: "yygs-financial-aid-scholarship-2027",
    title: {
      ru: "Стипендии на обучение в Йельском университете (YYGS Need-Based Aid)",
      kk: "Йель университетіндегі жазғы оқуға арналған толық гранттар (YYGS Need-Based Aid)",
      en: "Yale Young Global Scholars (YYGS) Need-Based Full Tuition Scholarships"
    },
    organization: "Yale University",
    category: "scholarship",
    directions: ["humanities", "social_sciences", "stem", "leadership"],
    description: {
      ru: "Йельский университет выделяет более $3 млн на полные и частичные стипендии для талантливых школьников со всего мира, поступающих на двухнедельную интенсивную летнюю программу YYGS. Стипендия покрывает 100% стоимости обучения, проживания на кампусе Йеля и при необходимости авиаперелет.",
      kk: "Йель университеті екі апталық YYGS жазғы қарқынды бағдарламасына түсетін әлемнің дарынды оқушыларына 100% оқу, тұру және ұшу билеттерін өтейтін қайтарымсыз стипендиялар береді.",
      en: "Yale University awards over $3 million annually in need-based financial aid covering 100% of tuition, room, board, and travel for talented high school students admitted to the Yale Young Global Scholars (YYGS) summer sessions."
    },
    summary: {
      ru: "100% покрытие стоимости обучения и проживания в Йельском университете для одаренных школьников с фин. потребностью.",
      kk: "Қаржылық мұқтаждығы бар дарынды оқушылар үшін Йель университетінде 100% тегін жазғы оқу гранты.",
      en: "Need-based 100% full tuition and travel scholarships to attend Yale Young Global Scholars at Yale."
    },
    requirements_checklist: {
      ru: ["Ученик 10 или 11 класса (16–18 лет)", "Отличная успеваемость и знание английского языка", "Заполнение финансовой анкеты с документами о доходах семьи"],
      kk: ["10 немесе 11 сынып оқушысы (16–18 жас)", "Үздік үлгерім және ағылшын тілін еркін меңгеру", "Отбасы табысын растайтын құжаттарды тапсыру"],
      en: ["Current high school sophomore or junior (ages 16–18)", "Academic excellence and English proficiency", "Financial aid application with family income statements"]
    },
    official_url: "https://globalscholars.yale.edu",
    source_url: "https://globalscholars.yale.edu/how-to-apply/tuition-financial-aid",
    cost_type: "fully_funded",
    cost_amount: null,
    cost_currency: null,
    format: "offline",
    location: "New Haven, CT, USA (Yale Campus)",
    min_grade: 10,
    max_grade: 11,
    min_age: 16,
    max_age: 18,
    eligibility_countries: [],
    excluded_countries: [],
    citizenship_rule: "open",
    citizenship_note: "Открыто для школьников из всех стран мира, включая Казахстан.",
    language_requirements: ["en"],
    deadline_type: "fixed",
    deadline_date: "2027-01-10",
    cycle_year: 2027,
    status: "active",
    translation_source: "human",
    verified_at: "2026-11-01T10:00:00Z",
    verified_by: "MyPath Verification Team",
    verification_note: "Верифицировано по официальному порталу Yale globalscholars.yale.edu."
  }
];
