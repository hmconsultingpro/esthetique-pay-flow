import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Formations from "./pages/Formations";
import Clients from "./pages/Clients";
import Inscriptions from "./pages/Inscriptions";
import Paiements from "./pages/Paiements";
import Reporting from "./pages/Reporting";
import Config from "./pages/Config";
import NotFound from "./pages/NotFound";
import Closing from "./pages/Closing";
import Experts from "./pages/Experts";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/dashboard" element={<AppLayout><Dashboard /></AppLayout>} />
          <Route path="/formations" element={<AppLayout><Formations /></AppLayout>} />
          <Route path="/clients" element={<AppLayout><Clients /></AppLayout>} />
          <Route path="/inscriptions" element={<AppLayout><Inscriptions /></AppLayout>} />
          <Route path="/paiements" element={<AppLayout><Paiements /></AppLayout>} />
          <Route path="/reporting" element={<AppLayout><Reporting /></AppLayout>} />
          <Route path="/config" element={<AppLayout><Config /></AppLayout>} />
          <Route path="/closing" element={<AppLayout><Closing /></AppLayout>} />
          <Route path="/experts" element={<AppLayout><Experts /></AppLayout>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
