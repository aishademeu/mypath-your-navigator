import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/privacy" as any)({ component: PrivacyPage });

function PrivacyPage() {
  const { lang } = useI18n();
  const content = {
    en: {
      title: "Privacy notice", draft: "DRAFT — requires review by the responsible adult/legal entity and local counsel before public launch.",
      intro: "MyPath is designed for students aged 13–18. We aim to collect only information needed to provide the student opportunity, planning, portfolio, and mentoring features.",
      sections: [
        ["Information we process", "Account details such as name, email, age range, grade, country and school; interests and goals; portfolio entries and evidence files uploaded by the student; saved opportunities, applications, tasks and progress; and messages sent to the AI Mentor. We also process security and operational logs."],
        ["Why we use it", "To operate accounts, personalize opportunity discovery, create plans, provide AI-assisted feedback, store portfolios, protect accounts, respond to support requests, and maintain service reliability."],
        ["Student control and school sharing", "A parent or school does not automatically receive access to a student's portfolio or progress. Parent access requires the student's approval. School sharing is limited to the summaries and scopes the student explicitly approves. Students can revoke sharing. Private mentor conversations and evidence files are not included in school summaries."],
        ["AI and external providers", "When an AI provider is configured, the server may send a limited prompt containing relevant profile, portfolio, or conversation context to that provider to generate a response. Provider names, retention terms, and data-processing agreements must be disclosed here before public launch. Do not upload highly sensitive information."],
        ["Files and security", "Evidence files are intended to be stored in a private bucket and accessed through short-lived signed URLs. Access controls, backups, and incident response must be verified before production launch."],
        ["Retention, export and deletion", "Students can request a copy of their data and request account deletion through available account controls. Exact retention periods, backup deletion timelines, and legal exceptions must be finalized before launch."],
        ["No sale of personal data", "MyPath does not intend to sell student personal data. Any analytics must be configured to minimize identifiers and avoid collecting private message content."],
        ["Contact and updates", "A verified support contact and the legal entity responsible for the service must be added before this notice is published as final. Material changes should be explained to users and, where required, consent should be renewed."]
      ],
      note: "This document is a product draft, not a legal compliance certification."
    },
    ru: {
      title: "Политика конфиденциальности", draft: "ЧЕРНОВИК — перед публичным запуском требуется проверка ответственным взрослым/юридическим лицом и местным юристом.",
      intro: "MyPath предназначен для учеников 13–18 лет. Мы стремимся собирать только сведения, необходимые для работы каталога возможностей, планирования, портфолио и наставничества.",
      sections: [
        ["Какие данные обрабатываются", "Данные аккаунта: имя, email, возраст, класс, страна и школа; интересы и цели; записи портфолио и загруженные учеником файлы-доказательства; сохранённые возможности, заявки, задачи и прогресс; сообщения AI-ментору. Также обрабатываются технические журналы безопасности и работы сервиса."],
        ["Зачем они нужны", "Для работы аккаунта, персонализации каталога возможностей, создания планов, AI-подсказок, хранения портфолио, защиты аккаунтов, ответов на обращения и стабильной работы сервиса."],
        ["Контроль ученика и доступ школы", "Родитель или школа не получают автоматический доступ к портфолио и прогрессу ученика. Для доступа родителя требуется согласие ученика. Школа получает только те сводки и категории данных, которые ученик явно разрешил передать. Ученик может отозвать доступ. Переписка с ментором и файлы-доказательства не входят в школьные сводки."],
        ["AI и внешние провайдеры", "Если настроен AI-провайдер, сервер может передавать ему ограниченный контекст профиля, портфолио или переписки, необходимый для ответа. До публичного запуска здесь должны быть указаны провайдеры, сроки хранения и соглашения об обработке данных. Не загружайте крайне чувствительную информацию."],
        ["Файлы и безопасность", "Файлы-доказательства должны храниться в приватном хранилище и открываться по короткоживущим подписанным ссылкам. Контроль доступа, резервное копирование и реагирование на инциденты должны быть проверены до запуска."],
        ["Хранение, экспорт и удаление", "Ученик может запросить копию своих данных и удаление аккаунта через доступные настройки. Точные сроки хранения, удаления резервных копий и юридические исключения необходимо определить до запуска."],
        ["Продажа персональных данных", "MyPath не планирует продавать персональные данные учеников. Аналитика должна минимизировать идентификаторы и не собирать содержимое приватных сообщений."],
        ["Контакты и обновления", "До публикации финальной версии необходимо добавить проверенный контакт поддержки и юридическое лицо, ответственное за сервис. Существенные изменения должны объясняться пользователям; когда требуется, согласие следует получать повторно."]
      ],
      note: "Это проект документа, а не подтверждение юридического соответствия."
    },
    kk: {
      title: "Құпиялылық саясаты", draft: "ЖОБА — жария іске қосылмас бұрын жауапты ересек адам/заңды тұлға және жергілікті заңгер тексеруі керек.",
      intro: "MyPath 13–18 жастағы оқушыларға арналған. Біз мүмкіндіктер каталогы, жоспарлау, портфолио және тәлімгерлік қызметтерін ұсынуға қажетті деректерді ғана жинауға тырысамыз.",
      sections: [
        ["Өңделетін ақпарат", "Аккаунт деректері: аты, email, жас, сынып, ел және мектеп; қызығушылықтар мен мақсаттар; портфолио жазбалары және оқушы жүктеген дәлел файлдары; сақталған мүмкіндіктер, өтінімдер, тапсырмалар мен прогресс; AI-тәлімгерге жіберілген хабарламалар. Қауіпсіздік және техникалық журналдар да өңделеді."],
        ["Деректерді пайдалану мақсаты", "Аккаунтты жүргізу, мүмкіндіктерді жекелеу, жоспар құру, AI көмегімен пікір беру, портфолионы сақтау, аккаунтты қорғау, қолдау сұрауларына жауап беру және қызметтің тұрақтылығын сақтау."],
        ["Оқушының бақылауы және мектеппен бөлісу", "Ата-ана немесе мектеп оқушының портфолиосы мен прогресіне автоматты түрде қол жеткізбейді. Ата-анаға қолжетімділік оқушының мақұлдауын талап етеді. Мектепке тек оқушы нақты рұқсат берген қорытындылар мен деректер санаттары беріледі. Оқушы рұқсатты қайтара алады. Тәлімгермен жеке хат алмасу және дәлел файлдары мектеп қорытындысына кірмейді."],
        ["AI және сыртқы провайдерлер", "AI провайдері бапталса, сервер жауап жасау үшін профиль, портфолио немесе чат контекстінің шектеулі бөлігін жібере алады. Жария іске қосылмас бұрын провайдерлер, сақтау мерзімдері және деректерді өңдеу келісімдері көрсетілуі керек. Өте құпия ақпаратты жүктемеңіз."],
        ["Файлдар және қауіпсіздік", "Дәлел файлдары жеке қоймада сақталып, қысқа мерзімді қолтаңбалы сілтемелер арқылы ашылуы тиіс. Қолжетімділікті басқару, резервтік көшіру және оқиғаға жауап беру іске қосылмас бұрын тексерілуі керек."],
        ["Сақтау, экспорт және жою", "Оқушы өз деректерінің көшірмесін және аккаунтын жоюды қолжетімді басқару құралдары арқылы сұрай алады. Сақтау мерзімдері, резервтік көшірмелерді жою уақыты және заңды ерекшеліктер іске қосылмас бұрын бекітілуі керек."],
        ["Деректерді сату", "MyPath оқушылардың жеке деректерін сатуды жоспарламайды. Аналитика жеке сәйкестендіргіштерді азайтып, жеке хабарламалардың мазмұнын жинамауы тиіс."],
        ["Байланыс және жаңартулар", "Соңғы нұсқаны жарияламас бұрын тексерілген қолдау байланысы және қызметке жауапты заңды тұлға көрсетілуі керек. Маңызды өзгерістер пайдаланушыларға түсіндіріліп, қажет болған жағдайда келісім қайта алынуы тиіс."]
      ],
      note: "Бұл — құжат жобасы, заң талаптарына сәйкестіктің кепілдігі емес."
    }
  }[lang];
  return <div className="min-h-screen bg-background"><Navbar /><main className="mx-auto max-w-4xl px-5 py-10"><h1 className="font-display text-3xl text-navy md:text-4xl">{content.title}</h1><p className="mt-3 rounded-xl border border-gold/40 bg-white p-3 text-sm text-navy/70">{content.draft}</p><p className="mt-6 text-sm leading-relaxed text-navy/70">{content.intro}</p>{content.sections.map(([title, body]) => <section key={title} className="mt-7"><h2 className="font-semibold text-navy">{title}</h2><p className="mt-2 text-sm leading-relaxed text-navy/70">{body}</p></section>)}<p className="mt-8 text-xs text-navy/50">{content.note}</p></main><Footer /></div>;
}
