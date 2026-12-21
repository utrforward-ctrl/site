import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ClerkProvider, Show, useAuth } from "@clerk/react";
import { shadcn } from "@clerk/themes";
import { lazy, Suspense } from "react";
import { Switch, Route, useLocation, Redirect, Router as WouterRouter } from "wouter";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CardsProvider, setAuthTokenGetter } from "@/contexts/CardsContext";
import { AudioPlayerProvider } from "@/contexts/AudioPlayerContext";
import { useOverdueDemotion } from "@/hooks/useOverdueDemotion";
import { LanguageProvider, useT, type Language } from "@/lib/i18n";
import { PAGE_META } from "@/lib/pageMeta";
import Home from "@/pages/home";
import Landing from "@/pages/landing";
import BlogPage from "@/pages/blog";
import Session from "@/pages/session";
const Stats = lazy(() => import("@/pages/stats"));
const Settings = lazy(() => import("@/pages/settings"));
const CustomDeck = lazy(() => import("@/pages/custom-deck"));
import SignInPage from "@/pages/sign-in";
import SignUpPage from "@/pages/sign-up";
import NotFound from "@/pages/not-found";
import DoorPage from "@/pages/door";
import Marketplace from "@/pages/marketplace";
import Pricing from "@/pages/pricing";
import { PrivacyPage, TermsPage } from "@/pages/legal";
import { CLERK_TITLES } from "@/lib/i18n-extra";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? "";
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL as string | undefined;

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    unsafe_disableDevelopmentModeWarnings: true,
  },
  variables: {
    colorPrimary: "#5eead4",
    colorForeground: "#f4ede0",
    colorMutedForeground: "#94a3b8",
    colorDanger: "#ef4444",
    colorBackground: "#1a2028",
    colorInput: "#0f1419",
    colorInputForeground: "#f4ede0",
    colorNeutral: "#2a3441",
    fontFamily: "Inter, system-ui, sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#1a2028] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-2xl border border-[#2a3441]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#f4ede0] font-bold",
    headerSubtitle: "text-[#94a3b8]",
    socialButtonsBlockButtonText: "text-[#f4ede0]",
    formFieldLabel: "text-[#f4ede0] text-sm",
    footerActionLink: "text-[#5eead4] hover:text-[#5eead4]/80",
    footerActionText: "text-[#94a3b8]",
    dividerText: "text-[#94a3b8]",
    identityPreviewEditButton: "text-[#5eead4]",
    formFieldSuccessText: "text-[#5eead4]",
    alertText: "text-[#f4ede0]",
    logoBox: "py-1",
    logoImage: "h-10 w-auto",
    socialButtonsBlockButton: "bg-[#0f1419] border border-[#2a3441] hover:bg-[#2a3441]/50",
    formButtonPrimary: "bg-[#5eead4] text-[#0f1419] hover:bg-[#5eead4]/90 font-semibold",
    formFieldInput: "bg-[#0f1419] border-[#2a3441] text-[#f4ede0]",
    footerAction: "border-t border-[#2a3441]",
    dividerLine: "bg-[#2a3441]",
    alert: "bg-[#0f1419] border-[#2a3441]",
    otpCodeFieldInput: "bg-[#0f1419] border-[#2a3441] text-[#f4ede0]",
    formFieldRow: "",
    main: "",
  },
};

// ─── Demo mode context ───────────────────────────────────────────────────────

interface DemoCtx { demo: boolean; enterDemo: () => void; exitDemo: () => void; }
const DemoContext = createContext<DemoCtx>({ demo: false, enterDemo: () => {}, exitDemo: () => {} });
export function useDemoMode() { return useContext(DemoContext); }

// ─── Demo entry-point page ───────────────────────────────────────────────────

function DemoEntryPage() {
  const { enterDemo } = useDemoMode();
  const [, setLocation] = useLocation();

  useEffect(() => {
    enterDemo();
    setLocation("/", { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

// ─── Demo banner ─────────────────────────────────────────────────────────────

function DemoBanner() {
  const { t } = useT();
  const { exitDemo } = useDemoMode();
  const [, setLocation] = useLocation();
  return (
    <div className="flex shrink-0 items-center justify-center gap-2.5 py-2 px-4 bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-xs font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
      {t("demo.banner")}
      <button
        onClick={() => { exitDemo(); setLocation("/sign-up"); }}
        className="ml-1.5 px-2.5 py-0.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
      >
        {t("demo.create_account")}
      </button>
    </div>
  );
}

// ─── Auth helpers ─────────────────────────────────────────────────────────────

function AuthRequired({ children }: { children: React.ReactNode }) {
  const [route] = useLocation();
  const { demo } = useDemoMode();
  if (demo) return <>{children}</>;
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <Redirect to={route === "/marketplace" ? "/sign-in?next=marketplace" : "/sign-in"} />
      </Show>
    </>
  );
}

function HomeRoute() {
  const { demo } = useDemoMode();
  if (demo) return <Home />;
  return (
    <>
      <Show when="signed-in">
        <Home />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

// ─── Router ──────────────────────────────────────────────────────────────────

function Router() {
  const [route] = useLocation();
  const { lang } = useT();
  useEffect(() => {
    const legal = route === "/terms" || route === "/privacy";
    document.documentElement.lang = legal ? "en" : lang;
    document.documentElement.dir = !legal && lang === "ar" ? "rtl" : "ltr";
    const page = route === "/terms" ? "Terms of Use" : route === "/privacy" ? "Privacy Policy" : "";
    const meta = PAGE_META[lang] ?? PAGE_META.ru;
    document.title = page ? page + " | LingHammer" : meta.title;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute("content", page ? page + " for LingHammer language flashcards." : meta.description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    ogTitle?.setAttribute("content", document.title);
    const ogDescription = document.querySelector('meta[property="og:description"]');
    ogDescription?.setAttribute("content", description?.getAttribute("content") ?? "");
    const canonical = document.createElement("link");
    if (legal || route === "/" || route === "/landing") {
      canonical.rel = "canonical";
      canonical.href = "https://linghammer.com" + (legal ? route : "/");
      document.head.appendChild(canonical);
    }
    return () => canonical.remove();
  }, [route, lang]);
  return (
    <Suspense fallback={<p role="status">LingHammer…</p>}>
    <Switch>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/" component={HomeRoute} />
      <Route path="/session">
        <AuthRequired>
          <Session />
        </AuthRequired>
      </Route>
      <Route path="/stats">
        <AuthRequired>
          <Stats />
        </AuthRequired>
      </Route>
      <Route path="/settings">
        <AuthRequired>
          <Settings />
        </AuthRequired>
      </Route>
      <Route path="/custom-deck">
        <AuthRequired>
          <CustomDeck />
        </AuthRequired>
      </Route>
      <Route path="/marketplace">
        <AuthRequired>
          <Marketplace />
        </AuthRequired>
      </Route>
      <Route path="/pricing">
        <AuthRequired>
          <Pricing />
        </AuthRequired>
      </Route>
      <Route path="/demo" component={DemoEntryPage} />
      <Route path="/landing" component={Landing} />
      <Route path="/blog" component={BlogPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route component={NotFound} />
    </Switch>
    </Suspense>
  );
}

// Разовая демотация просроченных карточек при загрузке (см. hooks/useOverdueDemotion).
function OverdueDemotionPass() {
  useOverdueDemotion();
  return null;
}

function CardsApp({ demo }: { demo: boolean }) {
  const { userId, getToken } = useAuth();
  // Register the token source before the keyed CardsProvider mounts and starts
  // its initial fetch. An effect is too late during rapid account switching.
  setAuthTokenGetter(() => getToken());
  return (
    <CardsProvider key={demo ? "demo" : (userId ?? "signed-out")} demo={demo} userId={userId ?? undefined}>
      <OverdueDemotionPass />
      <AudioPlayerProvider>
        {demo ? (
          <div className="flex flex-col" style={{ height: "100dvh" }}>
            <DemoBanner />
            <div className="flex-1 min-h-0">
              <Router />
            </div>
          </div>
        ) : (
          <Router />
        )}
      </AudioPlayerProvider>
    </CardsProvider>
  );
}

// ─── Clerk wrapper ────────────────────────────────────────────────────────────

// ─── Door gate: страница-дверь при первом заходе ─────────────────────────────

function DoorGate({ children }: { children: React.ReactNode }) {
  const { setLang } = useT();
  const { isLoaded, isSignedIn } = useAuth();
  const [door, setDoor] = useState<boolean | null>(null);

  useEffect(() => {
    setDoor(!localStorage.getItem("uchebnoe_door_done"));
  }, []);

  // Возвращающийся пользователь с живой сессией сразу попадает на главную.
  useEffect(() => {
    if (door && isLoaded && isSignedIn) {
      localStorage.setItem("uchebnoe_door_done", "1");
      setDoor(false);
    }
  }, [door, isLoaded, isSignedIn]);

  const choose = useCallback((l: Language) => {
    setLang(l);
    localStorage.setItem("uchebnoe_door_done", "1");
    setDoor(false);
  }, [setLang]);

  if (door === null) return null;
  if (door) return <DoorPage onChoose={choose} />;
  return <>{children}</>;
}

function ClerkWithRouter({ demo }: { demo: boolean }) {
  const { lang } = useT();
  const [, setLocation] = useLocation();
  const titles = CLERK_TITLES[lang] ?? CLERK_TITLES.ru;

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: titles.signInTitle, subtitle: titles.signInSubtitle } },
        signUp: { start: { title: titles.signUpTitle, subtitle: titles.signUpSubtitle } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <DoorGate>
        <CardsApp demo={demo} />
      </DoorGate>
    </ClerkProvider>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

function App() {
  const [demo, setDemo] = useState(false);

  return (
    <WouterRouter base={basePath}>
      <ThemeProvider>
        <LanguageProvider>
          <DemoContext.Provider value={{
            demo,
            enterDemo: () => setDemo(true),
            exitDemo: () => setDemo(false),
          }}>
            <ClerkWithRouter demo={demo} />
          </DemoContext.Provider>
        </LanguageProvider>
      </ThemeProvider>
    </WouterRouter>
  );
}

export default App;
