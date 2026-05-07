import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/auth";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import { Dashboard } from "@/pages/dashboard";
import { Orders } from "@/pages/orders";
import { Drivers } from "@/pages/drivers";
import { Restaurants } from "@/pages/restaurants";
import { Track } from "@/pages/track";
import { DriverApp } from "@/pages/driver";
import { Login } from "@/pages/login";
import { DriverLogin } from "@/pages/driver-login";
import { Onboarding } from "@/pages/onboarding";
import { OwnerLogin } from "@/pages/owner-login";
import { OwnerDashboard } from "@/pages/owner-dashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
    },
  },
});

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { restaurant, isLoadingAuth } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isLoadingAuth && !restaurant) {
      navigate("/login");
    }
  }, [restaurant, isLoadingAuth, navigate]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center dark">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!restaurant) return null;
  return <>{children}</>;
}

function ProtectedDriverRoute({ children }: { children: React.ReactNode }) {
  const { driver, isLoadingAuth } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isLoadingAuth && !driver) {
      navigate("/driver/login");
    }
  }, [driver, isLoadingAuth, navigate]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center dark">
        <div className="h-8 w-8 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!driver) return null;
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Onboarding} />
      <Route path="/track" component={Track} />
      <Route path="/login" component={Login} />
      <Route path="/driver/login" component={DriverLogin} />
      <Route path="/owner/login" component={OwnerLogin} />
      <Route path="/owner" component={OwnerDashboard} />

      {/* Protected admin routes */}
      <Route path="/dashboard">
        <ProtectedAdminRoute>
          <Layout><Dashboard /></Layout>
        </ProtectedAdminRoute>
      </Route>
      <Route path="/orders">
        <ProtectedAdminRoute>
          <Layout><Orders /></Layout>
        </ProtectedAdminRoute>
      </Route>
      <Route path="/drivers">
        <ProtectedAdminRoute>
          <Layout><Drivers /></Layout>
        </ProtectedAdminRoute>
      </Route>
      <Route path="/restaurants">
        <ProtectedAdminRoute>
          <Layout><Restaurants /></Layout>
        </ProtectedAdminRoute>
      </Route>

      {/* Protected driver route */}
      <Route path="/driver">
        <ProtectedDriverRoute>
          <DriverApp />
        </ProtectedDriverRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
