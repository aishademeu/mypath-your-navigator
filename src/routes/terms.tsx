import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/terms" as any)({ component: TermsPage });

function TermsPage() {
  const { lang } = useI18n();
  const content = {
    en: {
      title: "Terms of use", draft: "DRAFT — requires review by the responsible adult/legal entity and local counsel before public launch.",
      intro: "MyPath is an educational planning and opportunity-discovery tool for students. It is not an admissions agency, school, employer, scholarship provider, or legal adviser.",
      sections: [
        ["Eligibility and accounts", "The service is designed for students aged 13–18 and their families or educators. Account information must be accurate. A parent or legal guardian should supervise account, payment, and legal decisions where required by applicable law."],
        ["Opportunity information", "Opportunity listings and eligibility checks are informational. Deadlines, requirements, funding, and availability can change. Always confirm details on the official organizer website before applying or paying any fee."],
        ["No outcome guarantees", "MyPath does not guarantee admission, scholarships, employment, selection, or a particular score. Readiness and portfolio scores describe recorded information and are not predictions of a student's ability or future."],
        ["Student content and evidence", "Students remain responsible for the accuracy and ownership of uploaded content. Do not fabricate achievements, submit another person's work as your own, or upload information you do not have permission to share."],
        ["AI-assisted features", "AI responses may be incomplete or incorrect and should be checked. AI suggestions are not professional, legal, financial, medical, or admissions decisions. The service should not be used for emergencies."],
        ["Sharing and consent", "Parent and school access is limited to the scope approved by the student. Sharing can be revoked, subject to limited records needed for security, audit, or legal compliance."],
        ["Payments and subscriptions", "Paid features remain unavailable until a legally eligible service operator, supported payment provider, clear price and renewal terms, cancellation and refund processes, and verified payment notifications are in place. No payment should be submitted through an unofficial channel."],
        ["Acceptable use and service changes", "Do not abuse the service, attempt unauthorized access, interfere with other users, or upload malicious files. Features may change while MyPath is in development. Availability and support commitments must be finalized before commercial launch."]
      ],
      note: "This draft is not a binding contract and must not be published as final without legal review."
    },
    ru: {
      title: "Условия использования", draft: "ЧЕРНОВИК — перед публичным запуском требуется проверка ответственным взрослым/юридическим лицом и местным юристом.",
      intro: "MyPath — образовательный инструмент для планирования и поиска возможностей. Это не агентство по поступлению, школа, работодатель, организатор стипендий или юридический консультант.",
      sections: [
        ["Аккаунты и возраст", "Сервис предназначен для учеников 13–18 лет, их семей и наставников. Данные аккаунта должны быть достоверными. Когда этого требует закон, решения по аккаунту, оплате и юридическим вопросам должен контролировать родитель или законный представитель."],
        ["Информация о возможностях", "Каталог и проверки соответствия носят информационный характер. Дедлайны, требования, финансирование и доступность могут меняться. Перед подачей заявки или оплатой сбора всегда проверяйте условия на официальном сайте организатора."],
        ["Отсутствие гарантий", "MyPath не гарантирует поступление, стипендию, работу, отбор или определённый балл. Readiness и оценки портфолио описывают только сохранённую информацию и не предсказывают способности или будущее ученика."],
        ["Контент и доказательства", "Ученик отвечает за достоверность и права на загружаемый контент. Нельзя выдумывать достижения, выдавать чужую работу за свою или загружать данные без разрешения на их передачу."],
        ["Функции с AI", "Ответы AI могут быть неполными или ошибочными и требуют проверки. Подсказки AI не являются профессиональными, юридическими, финансовыми, медицинскими решениями или решением о поступлении. Сервис не предназначен для экстренных ситуаций."],
        ["Передача данных и согласие", "Родительский и школьный доступ ограничивается объёмом, который одобрил ученик. Согласие можно отозвать, кроме ограниченных записей, необходимых для безопасности, аудита или соблюдения закона."],
        ["Оплата и подписки", "Платные функции останутся недоступными, пока не будут определены законный оператор сервиса, поддерживаемый платёжный провайдер, понятные цена и условия продления, отмена и возврат средств, а также проверенные уведомления об оплате. Не отправляйте оплату через неофициальные каналы."],
        ["Правила и изменения сервиса", "Запрещено злоупотреблять сервисом, пытаться получить несанкционированный доступ, мешать другим пользователям или загружать вредоносные файлы. Функции могут меняться во время разработки. Условия доступности и поддержки должны быть утверждены до коммерческого запуска."]
      ],
      note: "Этот черновик не является договором и не должен публиковаться как окончательный документ без юридической проверки."
    },
    kk: {
      title: "Пайдалану шарттары", draft: "ЖОБА — жария іске қосылмас бұрын жауапты ересек адам/заңды тұлға және жергілікті заңгер тексеруі керек.",
      intro: "MyPath — білім беру мүмкіндіктерін іздеу және жоспарлау құралы. Бұл оқуға түсу агенттігі, мектеп, жұмыс беруші, стипендия беруші немесе заң кеңесшісі емес.",
      sections: [
        ["Аккаунт және жас", "Қызмет 13–18 жастағы оқушыларға, олардың отбасылары мен тәлімгерлеріне арналған. Аккаунт деректері дұрыс болуы керек. Қолданыстағы заң талап етсе, аккаунт, төлем және құқықтық шешімдерді ата-ана немесе заңды өкіл бақылауы тиіс."],
        ["Мүмкіндіктер туралы ақпарат", "Мүмкіндіктер тізімі мен сәйкестік тексерістері ақпараттық сипатта. Мерзімдер, талаптар, қаржыландыру және қолжетімділік өзгеруі мүмкін. Өтінім бермес немесе төлем жасамас бұрын ұйымдастырушының ресми сайтынан тексер."],
        ["Нәтижеге кепілдік жоқ", "MyPath оқуға түсуді, стипендияны, жұмысты, іріктеуді немесе нақты балды кепілдемейді. Readiness және портфолио көрсеткіштері тек сақталған ақпаратты сипаттайды, оқушы қабілетін немесе болашағын болжамайды."],
        ["Оқушы контенті және дәлелдер", "Оқушы жүктелген контенттің дұрыстығы мен құқықтарына жауап береді. Жетістіктерді ойдан шығаруға, басқа адамның жұмысын өзінікі деп көрсетуге немесе рұқсатсыз ақпарат жүктеуге болмайды."],
        ["AI көмегімен жасалған функциялар", "AI жауаптары толық емес немесе қате болуы мүмкін, сондықтан оларды тексеру керек. AI ұсыныстары кәсіби, заңдық, қаржылық, медициналық немесе қабылдау комиссиясының шешімі емес. Қызмет төтенше жағдайларға арналмаған."],
        ["Деректерді бөлісу және келісім", "Ата-ана мен мектепке қолжетімділік оқушы мақұлдаған көлеммен шектеледі. Қауіпсіздік, аудит немесе заң талаптары үшін қажет шектеулі жазбаларды қоспағанда, рұқсатты қайтарып алуға болады."],
        ["Төлем және жазылым", "Заңды қызмет операторы, қолжетімді төлем провайдері, баға мен жаңарту шарттары, жазылымнан бас тарту және ақшаны қайтару тәртібі, төлем хабарламалары тексерілмейінше ақылы функциялар ашылмайды. Ресми емес арналар арқылы төлем жасама."],
        ["Қолдану ережелері және өзгерістер", "Қызметті теріс пайдалануға, рұқсатсыз кіруге, басқа пайдаланушыларға кедергі келтіруге немесе зиянды файл жүктеуге болмайды. Әзірлеу кезінде функциялар өзгеруі мүмкін. Коммерциялық іске қосу алдында қызмет пен қолдау шарттары бекітілуі керек."]
      ],
      note: "Бұл жоба заңды келісімшарт емес және заңгер тексермейінше соңғы құжат ретінде жарияланбауы тиіс."
    }
  }[lang];
  return <div className="min-h-screen bg-background"><Navbar /><main className="mx-auto max-w-4xl px-5 py-10"><h1 className="font-display text-3xl text-navy md:text-4xl">{content.title}</h1><p className="mt-3 rounded-xl border border-gold/40 bg-white p-3 text-sm text-navy/70">{content.draft}</p><p className="mt-6 text-sm leading-relaxed text-navy/70">{content.intro}</p>{content.sections.map(([title, body]) => <section key={title} className="mt-7"><h2 className="font-semibold text-navy">{title}</h2><p className="mt-2 text-sm leading-relaxed text-navy/70">{body}</p></section>)}<p className="mt-8 text-xs text-navy/50">{content.note}</p></main><Footer /></div>;
}
