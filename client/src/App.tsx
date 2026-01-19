import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import HandbookSection from "./pages/HandbookSection";
import Dashboard from "./pages/Dashboard";
import AdminPanel from "./pages/AdminPanel";
import Analytics from "./pages/Analytics";
import Invitations from "./pages/Invitations";
import InviteAccept from "./pages/InviteAccept";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/handbook/:slug"} component={HandbookSection} />
      <Route path={"/admin"} component={AdminPanel} />
      <Route path={"/admin/analytics"} component={Analytics} />
      <Route path={"/admin/invitations"} component={Invitations} />
      <Route path={"/invite/:token"} component={InviteAccept} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
