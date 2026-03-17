import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useUser } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { useEffect, lazy, Suspense } from "react";

import AuthPage from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import WalletPage from "@/pages/wallet";
import ReferralsPage from "@/pages/referrals";
import ProfilePage from "@/pages/profile";
import NotFound from "@/pages/not-found";

const AdminPage = lazy(() => import("@/pages/admin"));
const ManagerPage = lazy(() => import("@/pages/manager"));
const SplitPage = lazy(() => import("@/pages/split"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <Loader2 className="h-12 w-12 animate-spin text-primary" />
    </div>
  );
}

function ProtectedRoute({ component: Component, adminOnly = false }: { component: React.ComponentType, adminOnly?: boolean }) {
  const { data: user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/auth");
    }
    if (!isLoading && adminOnly && user && !user.isAdmin) {
      setLocation("/dashboard");
    }
  }, [isLoading, user, adminOnly, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (adminOnly && !user.isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return <Component />;
}

function AuthRoute() {
  const { data: user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      setLocation("/dashboard");
    }
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return <AuthPage />;
}

function Router() {
  const { data: user, isLoading } = useUser();
  
  return (
    <Switch>
      <Route path="/auth">
        <AuthRoute />
      </Route>
      
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>
      
      <Route path="/wallet">
        <ProtectedRoute component={WalletPage} />
      </Route>
      
      <Route path="/referrals">
        <ProtectedRoute component={ReferralsPage} />
      </Route>

      <Route path="/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>
      
      <Route path="/admin">
        <Suspense fallback={<PageLoader />}>
          <ProtectedRoute component={AdminPage} adminOnly />
        </Suspense>
      </Route>

      <Route path="/manager">
        <Suspense fallback={<PageLoader />}>
          <ProtectedRoute component={ManagerPage} />
        </Suspense>
      </Route>

      <Route path="/split">
        <Suspense fallback={<PageLoader />}>
          <ProtectedRoute component={SplitPage} />
        </Suspense>
      </Route>

      <Route path="/">
        {isLoading ? (
          <div className="min-h-screen flex items-center justify-center bg-background">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
           <Dashboard />
        )}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
