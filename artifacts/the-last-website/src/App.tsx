import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import Lenis from 'lenis';
import NotFound from '@/pages/not-found';
import { Layout } from '@/components/Layout';
import { pageVariants } from '@/lib/animations';

// Pages
import Home from '@/pages/Home';
import Archive from '@/pages/Archive';
import About from '@/pages/About';
import Correspondence from '@/pages/Correspondence';
import FieldNotes from '@/pages/FieldNotes';
import IceMeltTest from '@/pages/IceMeltTest';

const queryClient = new QueryClient();

// ─── Animated route container ─────────────────────────────────────────────────
// Uses the pathname as the key so AnimatePresence detects a route change and
// runs exit → enter. mode="wait" ensures the exit completes before the new
// page enters (cinematic cut, not a cross-fade).

function AnimatedRoutes() {
  const [location] = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/archive" component={Archive} />
          <Route path="/about" component={About} />
          <Route path="/correspondence" component={Correspondence} />
          <Route path="/field-notes" component={FieldNotes} />
          <Route path="/ice-melt-test" component={IceMeltTest} />
          <Route component={NotFound} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

function Router() {
  return (
    <Layout>
      <AnimatedRoutes />
    </Layout>
  );
}

function App() {
  // ── Lenis smooth scroll ───────────────────────────────────────────────────
  // Initialised once at app root. Runs its own RAF loop independently of
  // gameplay RAF loops — no conflicts.
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      // Exponential ease-out: barely moves at the start, then accelerates,
      // then brakes gently. Gives that "heavy paper" feel premium sites use.
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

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
