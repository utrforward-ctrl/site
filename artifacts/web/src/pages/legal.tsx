import { Link } from "wouter";

// Юридические тексты: единая английская версия для всех языков.
type Section = { h: string; p: string[] };

const UPDATED = "15.12.2026";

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
        <p className="text-xs text-muted-foreground mb-8">Last updated: {UPDATED}</p>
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
  return (
    <LegalPage
      title="Privacy Policy"
      sections={PRIVACY_EN}
      back="Home"
    />
  );
}

export function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      sections={TERMS_EN}
      back="Home"
    />
  );
}
