import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Users, Euro, BarChart3, Calendar, Settings, Mail, Phone, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppConfig } from "@/hooks/useAppConfig";
import { useState, useEffect } from "react";

const Index = () => {
  const { config } = useAppConfig();
  const [companyInfo, setCompanyInfo] = useState({
    name: "My Esthetic Travel",
    logo: null,
    email: "",
    phone: "",
    address: ""
  });

  // Synchroniser avec la configuration
  useEffect(() => {
    setCompanyInfo({
      name: config.company || "My Esthetic Travel",
      logo: config.logoPreview,
      email: config.email || "",
      phone: config.phone || "",
      address: config.companyAddress || ""
    });
  }, [config]);

  return (
    <div className="min-h-screen bg-gradient-hero">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center text-white mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl">
              {companyInfo.logo ? (
                <img 
                  src={companyInfo.logo} 
                  alt={`Logo ${companyInfo.name}`}
                  className="h-16 w-16 object-contain"
                />
              ) : (
                <GraduationCap className="h-16 w-16 text-white" />
              )}
            </div>
          </div>
          <h1 className="text-5xl font-bold mb-6">{companyInfo.name}</h1>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Plateforme complète de gestion pour vos formations esthétiques et voyages wellness. 
            Gérez vos clients, formations, paiements et rapports en toute simplicité.
          </p>
          
          {/* Coordonnées de l'entreprise */}
          {(companyInfo.email || companyInfo.phone || companyInfo.address) && (
            <div className="flex flex-wrap justify-center gap-6 mb-8 text-white/80">
              {companyInfo.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  <span>{companyInfo.email}</span>
                </div>
              )}
              {companyInfo.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  <span>{companyInfo.phone}</span>
                </div>
              )}
              {companyInfo.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span className="max-w-xs truncate">{companyInfo.address}</span>
                </div>
              )}
            </div>
          )}
          
          <Link to="/dashboard">
            <Button size="lg" className="bg-white text-primary hover:bg-white/90 shadow-glow">
              Accéder à l'application
            </Button>
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {[
            {
              icon: GraduationCap,
              title: "Gestion des Formations",
              description: "Créez et gérez facilement vos formations, définissez les prix, capacités et dates."
            },
            {
              icon: Users,
              title: "Base Clients",
              description: "Centralisez toutes les informations de vos clients et leur historique de formations."
            },
            {
              icon: Euro,
              title: "Paiements & Facturation",
              description: "Suivez les paiements, gérez les échéances et générez automatiquement vos factures."
            },
            {
              icon: BarChart3,
              title: "Reporting Avancé",
              description: "Analysez vos performances avec des graphiques détaillés et des KPIs en temps réel."
            },
            {
              icon: Calendar,
              title: "Planning Intégré",
              description: "Organisez vos formations et suivez les échéances de paiement facilement."
            },
            {
              icon: Settings,
              title: "Configuration Flexible",
              description: "Adaptez l'application à vos besoins spécifiques et personnalisez vos paramètres."
            }
          ].map((feature, index) => (
            <Card key={index} className="bg-white/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20 transition-all duration-300">
              <CardHeader>
                <feature.icon className="h-10 w-10 mb-4 text-white" />
                <CardTitle className="text-xl text-white">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-white/80">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Prêt à commencer ?</h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/dashboard">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Dashboard
              </Button>
            </Link>
            <Link to="/formations">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Formations
              </Button>
            </Link>
            <Link to="/clients">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Clients
              </Button>
            </Link>
            <Link to="/paiements">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Paiements
              </Button>
            </Link>
            <Link to="/reporting">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Reporting
              </Button>
            </Link>
            <Link to="/config">
              <Button variant="outline" className="border-white text-white hover:bg-white hover:text-primary">
                Configuration
              </Button>
            </Link>
          </div>
        </div>

        {/* Footer avec informations de l'entreprise */}
        {(companyInfo.email || companyInfo.phone || companyInfo.address) && (
          <div className="mt-16 pt-8 border-t border-white/20">
            <div className="text-center text-white/60">
              <p className="mb-4 font-medium">{companyInfo.name}</p>
              <div className="flex flex-wrap justify-center gap-6 text-sm">
                {companyInfo.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3" />
                    <span>{companyInfo.email}</span>
                  </div>
                )}
                {companyInfo.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3 w-3" />
                    <span>{companyInfo.phone}</span>
                  </div>
                )}
                {companyInfo.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3" />
                    <span className="max-w-xs truncate">{companyInfo.address}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
