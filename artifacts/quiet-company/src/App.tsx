import { useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/lib/language-context";
import { useTimeOfDay } from "@/hooks/use-time-of-day";
import {
  useGetSession,
  getGetSessionQueryKey,
} from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SessionPage from "@/pages/session";
import DonePage from "@/pages/done";

const queryClient = new QueryClient();

function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="fixed top-6 right-8 z-50 flex items-center gap-2 text-sm font-medium text-muted-foreground/50 hover:text-muted-foreground transition-colors duration-500">
      <button
        onClick={() => setLanguage("en")}
        className={`transition-opacity duration-300 ${language === "en" ? "opacity-100 text-foreground" : "opacity-50"}`}
      >
        EN
      </button>
      <span className="opacity-20">/</span>
      <button
        onClick={() => setLanguage("ro")}
        className={`transition-opacity duration-300 ${language === "ro" ? "opacity-100 text-foreground" : "opacity-50"}`}
      >
        RO
      </button>
    </div>
  );
}

function PendingNoteDelivery() {
  const { t } = useLanguage();
  const [sessionId] = useState(() => localStorage.getItem("qc_last_session_id"));
  const [dismissed, setDismissed] = useState(false);
  const alreadySeen = sessionId ? !!localStorage.getItem(`qc_note_seen_${sessionId}`) : true;

  const { data: session } = useGetSession(sessionId ?? "none", {
    query: {
      enabled: !!sessionId && !alreadySeen && !dismissed,
      queryKey: getGetSessionQueryKey(sessionId ?? "none"),
      retry: 1,
      staleTime: 30000,
    },
  });

  const message = session?.companionEndMessage;
  const isSleepingSession = session?.activity === "sleeping";

  const handleDismiss = () => {
    if (sessionId) localStorage.setItem(`qc_note_seen_${sessionId}`, "1");
    setDismissed(true);
  };

  if (!message || alreadySeen || dismissed) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/96 backdrop-blur-sm animate-in fade-in duration-[2000ms]">
      <div className="max-w-sm px-8 py-14 text-center space-y-8">
        <p className="text-xs text-muted-foreground/40 font-light tracking-widest uppercase">
          {isSleepingSession ? t("morning_note") : t("someone_left_note")}
        </p>
        <p className="font-serif text-2xl text-foreground/75 italic leading-relaxed">
          &ldquo;{message}&rdquo;
        </p>
        <button
          onClick={handleDismiss}
          className="text-xs text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors duration-500 font-light"
        >
          {t("close_quietly")}
        </button>
      </div>
    </div>
  );
}

function Router() {
  const { style } = useTimeOfDay();
  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center font-sans"
      style={{ ...style, transition: "background-color 90s ease" }}
    >
      <LanguageToggle />
      <PendingNoteDelivery />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/session/:id" component={SessionPage} />
        <Route path="/done/:id" component={DonePage} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
