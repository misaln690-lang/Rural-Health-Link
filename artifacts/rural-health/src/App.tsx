import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/layout/Shell';

// Lazy load pages
import Dashboard from '@/pages/Dashboard';
import Medicines from '@/pages/Medicines';
import Patients from '@/pages/Patients';
import Beds from '@/pages/Beds';
import Staff from '@/pages/Staff';
import Attendance from '@/pages/Attendance';
import Alerts from '@/pages/Alerts';

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/medicines" component={Medicines} />
        <Route path="/patients" component={Patients} />
        <Route path="/beds" component={Beds} />
        <Route path="/staff" component={Staff} />
        <Route path="/attendance" component={Attendance} />
        <Route path="/alerts" component={Alerts} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
