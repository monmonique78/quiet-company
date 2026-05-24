import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider, useLanguage } from "@/lib/language-context";
import { useTimeOfDay } from "@/hooks/use-time-of-day";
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
        onClick={() => setLanguage('en')} 
        className={`transition-opacity duration-300 ${language === 'en' ? 'opacity-100 text-foreground' : 'opacity-50'}`}
      >
        EN
      </button>
      <span className="opacity-20">/</span>
      <button 
        onClick={() => setLanguage('ro')} 
        className={`transition-opacity duration-300 ${language === 'ro' ? 'opacity-100 text-foreground' : 'opacity-50'}`}
      >
        RO
      </button>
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
