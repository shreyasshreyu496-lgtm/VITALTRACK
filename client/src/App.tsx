import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { AuthGate } from "./components/AuthGate";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import OnboardingPage from "./pages/OnboardingPage";
import ProfileChooserPage from "./pages/ProfileChooserPage";
import SettingsPage from "./pages/SettingsPage";
import { FAQPage, PrivacyPage, SafetyPage } from "./pages/InformationPages";
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "./pages/AccountRecoveryPage";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/auth/sign-in" component={() => <AuthPage mode="signin" />} />
      <Route path="/auth/sign-up" component={() => <AuthPage mode="signup" />} />
      <Route path="/auth/forgot-password" component={ForgotPasswordPage} />
      <Route path="/auth/reset-password" component={ResetPasswordPage} />
      <Route path="/auth/verify-email" component={VerifyEmailPage} />
      <Route path="/onboarding" component={() => <AuthGate allowNoProfile><OnboardingPage /></AuthGate>} />
      <Route path="/app/profiles" component={() => <AuthGate allowNoProfile><ProfileChooserPage /></AuthGate>} />
      <Route path="/app/profiles/new" component={() => <AuthGate><OnboardingPage additional /></AuthGate>} />
      <Route path="/app/settings" component={() => <AuthGate><SettingsPage /></AuthGate>} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/safety" component={SafetyPage} />
      <Route path="/faq" component={FAQPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
