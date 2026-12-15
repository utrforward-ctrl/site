import { Link } from "wouter";
import { useT } from "@/lib/i18n";

// Юридические тексты: русским — русский, остальным — английский.
type Section = { h: string; p: string[] };

const UPDATED = "15.12.2026";

const PRIVACY_RU: Section[] = [
  { h: "Общие положения", p: [
    "Настоящая политика описывает, какие персональные данные обрабатывает сервис «Учебное пространство» (сайт linghammer.com, далее — «Сервис»), зачем и на каких условиях.",
    "Оператор данных: Сергей Ричи (проект utrforward). Контакт для всех вопросов и запросов, связанных с персональными данными: utrforward@gmail.com.",
  ]},
  { h: "Какие данные мы обрабатываем", p: [
    "Данные аккаунта: адрес электронной почты (аутентификация выполняется через Clerk).",
    "Пользовательский контент: созданные вами карточки, теги, сценарии, аудиозаписи, история повторений и настройки.",
    "Технические данные: IP-адрес, журналы сервера и данные об использовании Сервиса (обрабатываются Cloudflare в целях безопасности и работоспособности).",
    "Платёжные данные обрабатываются платёжным провайдером Whop. Номера карт и реквизиты нам не передаются и нами не хранятся.",
  ]},
  { h: "Цели обработки", p: [
    "Предоставление Сервиса, синхронизация ваших данных между устройствами, техническая поддержка, обеспечение безопасности, а также развитие и улучшение Сервиса.",
  ]},
  { h: "Хранение и сроки", p: [
    "Данные хранятся на инфраструктуре Cloudflare. Ваш контент хранится, пока существует ваш аккаунт; после окончания пробного периода без оформления подписки контент хранится ещё 2 месяца, затем может быть удалён.",
    "Технические журналы хранятся не более 12 месяцев. Вы можете в любой момент запросить удаление своих данных по контакту выше.",
  ]},
  { h: "Передача третьим лицам", p: [
    "Данные передаются только поставщикам, без которых Сервис технически невозможен: Cloudflare (хостинг, базы данных, хранилище), Clerk (аутентификация), Whop (платежи).",
    "Мы не продаём данные и не передаём их рекламным сетям или иным третьим лицам в маркетинговых целях.",
    "Раскрытие данных возможно по законному требованию уполномоченных государственных органов — в объёме, прямо требуемом законом.",
  ]},
  { h: "Файлы cookie и локальное хранилище", p: [
    "Сервис использует только технически необходимые cookie и локальное хранилище: поддержание сессии входа, языковые предпочтения, кэш карточек на устройстве.",
    "Рекламные трекеры и сторонняя пользовательская аналитика не используются, поэтому баннер согласия на трекинг не предусмотрен.",
  ]},
  { h: "Ваши права", p: [
    "Вы вправе запросить доступ к своим данным, их уточнение, удаление, а также отозвать согласие на обработку. Запросы направляйте на utrforward@gmail.com; ответ — в течение 30 дней.",
    "Для жителей ЕС действуют права по GDPR, для жителей Украины — по закону «Про захист персональних даних».",
  ]},
  { h: "Безопасность и оговорка", p: [
    "Мы применяем разумные технические и организационные меры защиты: шифрование канала, ограничение доступа, мониторинг.",
    "Сервис предоставляется «как есть»: абсолютная защита от кибератак, взломов и технических сбоев не может быть гарантирована никем; в пределах, допускаемых законом, оператор не несёт ответственности за последствия таких событий.",
  ]},
  { h: "Несовершеннолетние", p: [
    "Сервис не предназначен для лиц младше 13 лет. Несовершеннолетние используют Сервис с согласия родителей или законных представителей.",
  ]},
  { h: "Изменения политики", p: [
    "Политика может обновляться. Актуальная редакция всегда опубликована на этой странице.",
  ]},
];

const PRIVACY_EN: Section[] = [
  { h: "General", p: [
    "This policy describes what personal data the «Учебное пространство» service (linghammer.com, the “Service”) processes, why, and on what terms.",
    "Data controller: Serhii Ritchie (utrforward project). Contact for all privacy-related questions and requests: utrforward@gmail.com.",
  ]},
  { h: "Data we process", p: [
    "Account data: your email address (authentication is handled by Clerk).",
    "User content: cards, tags, scenarios, audio recordings, review history and settings you create.",
    "Technical data: IP address, server logs and usage data (processed by Cloudflare for security and availability).",
    "Payment data is processed by the payment provider Whop. Card numbers and credentials are never transmitted to us and are not stored by us.",
  ]},
  { h: "Purposes", p: [
    "Providing the Service, syncing your data across devices, technical support, security, and improving the Service.",
  ]},
  { h: "Storage and retention", p: [
    "Data is stored on Cloudflare infrastructure. Your content is kept while your account exists; after the trial period ends without a subscription, content is kept for 2 more months and may then be deleted.",
    "Technical logs are kept for up to 12 months. You may request deletion of your data at any time via the contact above.",
  ]},
  { h: "Third parties", p: [
    "Data is shared only with vendors required to operate the Service: Cloudflare (hosting, databases, storage), Clerk (authentication) and Whop (payments).",
    "We do not sell your data and do not share it with advertising networks or any third parties for marketing purposes.",
    "Disclosure is possible upon a lawful request of authorized state bodies — to the extent directly required by law.",
  ]},
  { h: "Cookies and local storage", p: [
    "The Service uses only technically necessary cookies and local storage: maintaining your session, language preferences, on-device card cache.",
    "No advertising trackers or third-party user analytics are used, therefore no tracking-consent banner is presented.",
  ]},
  { h: "Your rights", p: [
    "You may request access to your data, its correction or deletion, and withdraw your consent. Send requests to utrforward@gmail.com; we respond within 30 days.",
    "EU residents are entitled to GDPR rights; residents of Ukraine — to rights under the Ukrainian personal data protection law.",
  ]},
  { h: "Security and disclaimer", p: [
    "We apply reasonable technical and organizational safeguards: channel encryption, access restrictions, monitoring.",
    "The Service is provided “as is”: absolute protection against cyberattacks, hacking and technical failures cannot be guaranteed by anyone; to the extent permitted by law, the controller is not liable for the consequences of such events.",
  ]},
  { h: "Minors", p: [
    "The Service is not intended for persons under 13. Minors use the Service with parental or guardian consent.",
  ]},
  { h: "Changes to this policy", p: [
    "This policy may be updated. The current version is always published on this page.",
  ]},
];

const TERMS_RU: Section[] = [
  { h: "Принятие условий", p: [
    "Используя сервис «Учебное пространство» (сайт linghammer.com, далее — «Сервис»), вы соглашаетесь с настоящими условиями. Если вы не согласны — не используйте Сервис.",
    "Оператор Сервиса: Сергей Ричи (проект utrforward), контакт: utrforward@gmail.com.",
  ]},
  { h: "Описание Сервиса", p: [
    "Сервис — приложение карточек для заучивания с интервальным повторением.",
    "При регистрации предоставляется бесплатный пробный период 7 дней. Бесплатный аккаунт имеет ограничения (лимит карточек, лимит прослушиваний аудио). Платная подписка (месячная или годовая, оплата через Whop) снимает ограничения.",
  ]},
  { h: "Аккаунт", p: [
    "Вы обязуетесь указывать достоверные данные и обеспечивать сохранность учётных данных. Вы несёте ответственность за все действия, совершённые через ваш аккаунт.",
  ]},
  { h: "Пользовательский контент", p: [
    "Права на созданный вами контент остаются за вами. Вы предоставляете оператору ограниченную неисключительную лицензию на хранение и обработку контента в объёме, необходимом для работы Сервиса.",
    "Запрещается размещать противоправный контент и использовать Сервис в противоправных целях.",
  ]},
  { h: "Правила использования", p: [
    "Запрещены: автоматизированный доступ и парсинг, реверс-инжиниринг, попытки обхода лимитов и платных функций, нагрузочные атаки, вмешательство в работу серверов и инфраструктуры, а также любая деятельность, нарушающая работоспособность Сервиса.",
  ]},
  { h: "Оплата и подписка", p: [
    "Оплата производится через платёжного провайдера Whop по выбранному тарифу (месяц или год). Списания выполняются автоматически до отмены подписки.",
    "Отменить подписку можно в любой момент; доступ сохраняется до конца оплаченного периода. Возвраты платежей осуществляются в порядке провайдера Whop.",
    "Оформление подписки снимает ограничения бесплатного аккаунта на время действия подписки.",
  ]},
  { h: "Доступность Сервиса", p: [
    "Сервис предоставляется «как есть» и «по мере доступности». Бесперебойная работа не гарантируется. Оператор вправе в любой момент изменять, приостанавливать или прекращать отдельные функции, проводить плановые и внеплановые работы и обновления.",
  ]},
  { h: "Ограничение ответственности", p: [
    "В максимальной степени, допускаемой применимым законом, оператор не несёт ответственности за: простои и недоступность Сервиса; потерю данных, включая пользовательский контент; кибератаки, взломы и действия третьих лиц; сбои подрядчиков и поставщиков (Cloudflare, Clerk, Whop); форс-мажорные обстоятельства; действия органов власти и регуляторов (блокировки, запреты, требования).",
    "Оператор не отвечает за любые косвенные, случайные, штрафные и последующие убытки, включая упущенную выгоду и потерю данных.",
    "Совокупная ответственность оператора ни при каких обстоятельствах не превышает сумм, фактически уплаченных вами за Сервис за последние 12 месяцев; для бесплатных аккаунтов ответственность ограничена нулём.",
    "Ничто в этих условиях не ограничивает права потребителей, которые не могут быть ограничены законом.",
  ]},
  { h: "Ваши обязательства", p: [
    "Вы возмещаете оператору убытки и расходы, возникшие из-за нарушения вами настоящих условий или закона в связи с использованием Сервиса.",
  ]},
  { h: "Изменение условий", p: [
    "Оператор вправе изменять условия в одностороннем порядке. Публикация новой редакции на этой странице означает вступление её в силу.",
  ]},
  { h: "Прекращение доступа", p: [
    "Оператор вправе ограничить или заблокировать аккаунт при нарушении настоящих условий или закона.",
  ]},
  { h: "Применимое право", p: [
    "К настоящим условиям применяется законодательство Украины. Споры решаются переговорами, при недостижении согласия — в суде по месту нахождения оператора.",
  ]},
  { h: "Недействительность отдельных пунктов", p: [
    "Если какой-либо пункт окажется недействительным, остальные условия сохраняют силу.",
  ]},
];

const TERMS_EN: Section[] = [
  { h: "Acceptance", p: [
    "By using the «Учебное пространство» service (linghammer.com, the “Service”), you agree to these terms. If you do not agree, do not use the Service.",
    "Service operator: Serhii Ritchie (utrforward project), contact: utrforward@gmail.com.",
  ]},
  { h: "Service description", p: [
    "The Service is a flashcard application with spaced repetition.",
    "A free 7-day trial is provided upon sign-up. A free account has limitations (card limit, audio listening limit). A paid subscription (monthly or yearly, paid via Whop) removes the limitations.",
  ]},
  { h: "Account", p: [
    "You agree to provide accurate information and keep your credentials safe. You are responsible for all actions performed through your account.",
  ]},
  { h: "User content", p: [
    "You retain all rights to the content you create. You grant the operator a limited non-exclusive license to store and process the content to the extent required to operate the Service.",
    "Posting unlawful content or using the Service for unlawful purposes is prohibited.",
  ]},
  { h: "Acceptable use", p: [
    "Prohibited: automated access and scraping, reverse engineering, attempts to circumvent limits and paid features, load attacks, interference with servers and infrastructure, and any activity that disrupts the Service.",
  ]},
  { h: "Payments and subscription", p: [
    "Payments are processed by Whop according to the selected plan (monthly or yearly). Charges recur automatically until cancellation.",
    "You may cancel at any time; access remains until the end of the paid period. Refunds follow Whop’s procedures.",
    "An active subscription removes free-account limitations for the duration of the subscription.",
  ]},
  { h: "Availability", p: [
    "The Service is provided “as is” and “as available”. Uninterrupted operation is not guaranteed. The operator may at any time modify, suspend or discontinue individual features, and perform scheduled or unscheduled maintenance and updates.",
  ]},
  { h: "Limitation of liability", p: [
    "To the maximum extent permitted by applicable law, the operator is not liable for: downtime and unavailability; data loss, including user content; cyberattacks, hacking and third-party actions; failures of vendors and providers (Cloudflare, Clerk, Whop); force majeure; actions of state bodies and regulators (blockings, prohibitions, demands).",
    "The operator is not liable for any indirect, incidental, punitive or consequential damages, including lost profits and loss of data.",
    "The operator’s aggregate liability shall under no circumstances exceed the amounts actually paid by you for the Service in the last 12 months; for free accounts, liability is limited to zero.",
    "Nothing in these terms limits consumer rights that cannot be limited by law.",
  ]},
  { h: "Your obligations", p: [
    "You indemnify the operator for losses and expenses arising from your breach of these terms or the law in connection with the Service.",
  ]},
  { h: "Changes to the terms", p: [
    "The operator may amend these terms unilaterally. Publication of a new version on this page makes it effective.",
  ]},
  { h: "Termination of access", p: [
    "The operator may restrict or block an account in case of breach of these terms or the law.",
  ]},
  { h: "Governing law", p: [
    "These terms are governed by the law of Ukraine. Disputes are resolved through negotiations; failing that — in a court at the operator’s location.",
  ]},
  { h: "Severability", p: [
    "If any provision is held invalid, the remaining provisions stay in force.",
  ]},
];

function LegalPage({ title, sections, back }: { title: string; sections: Section[]; back: string }) {
  return (
    <div className="min-h-full bg-background text-foreground">
      <div className="max-w-2xl mx-auto px-6 py-10">
        <Link href="/landing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          ← {back}
        </Link>
        <h1 className="text-2xl font-bold mt-4 mb-2">{title}</h1>
        <p className="text-xs text-muted-foreground mb-8">{back === "На главную" ? "Дата обновления" : "Last updated"}: {UPDATED}</p>
        {sections.map((s, i) => (
          <section key={i} className="mb-6">
            <h2 className="text-base font-semibold mb-2 text-foreground">{i + 1}. {s.h}</h2>
            {s.p.map((p, j) => (
              <p key={j} className="text-sm text-muted-foreground leading-relaxed mb-2">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { lang } = useT();
  const ru = lang === "ru";
  return (
    <LegalPage
      title={ru ? "Политика конфиденциальности" : "Privacy Policy"}
      sections={ru ? PRIVACY_RU : PRIVACY_EN}
      back={ru ? "На главную" : "Home"}
    />
  );
}

export function TermsPage() {
  const { lang } = useT();
  const ru = lang === "ru";
  return (
    <LegalPage
      title={ru ? "Правила использования" : "Terms of Use"}
      sections={ru ? TERMS_RU : TERMS_EN}
      back={ru ? "На главную" : "Home"}
    />
  );
}
