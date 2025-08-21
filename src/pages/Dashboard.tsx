import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { 
  Euro, 
  Users, 
  GraduationCap, 
  TrendingUp, 
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  FileText,
  UserPlus,
  Star,
  Award,
  Briefcase
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAppConfig } from "@/hooks/useAppConfig";

const Dashboard = () => {
  const navigate = useNavigate();
  const { config } = useAppConfig();

  // Charger les données réelles depuis localStorage
  const [clients, setClients] = useState(() => {
    const savedClients = localStorage.getItem('clients');
    return savedClients ? JSON.parse(savedClients) : [];
  });

  const [formations, setFormations] = useState(() => {
    const savedFormations = localStorage.getItem('formations');
    return savedFormations ? JSON.parse(savedFormations) : [];
  });

  const [paiements, setPaiements] = useState(() => {
    const savedPaiements = localStorage.getItem('paiements');
    return savedPaiements ? JSON.parse(savedPaiements) : [];
  });

  const [inscriptions, setInscriptions] = useState(() => {
    const savedInscriptions = localStorage.getItem('inscriptions');
    return savedInscriptions ? JSON.parse(savedInscriptions) : [];
  });

  const [experts, setExperts] = useState(() => {
    const savedExperts = localStorage.getItem('experts');
    return savedExperts ? JSON.parse(savedExperts) : [];
  });

  // Synchroniser les données quand elles changent
  useEffect(() => {
    const handleStorageChange = () => {
      const savedClients = localStorage.getItem('clients');
      const savedFormations = localStorage.getItem('formations');
      const savedPaiements = localStorage.getItem('paiements');
      const savedInscriptions = localStorage.getItem('inscriptions');
      const savedExperts = localStorage.getItem('experts');
      
      if (savedClients) setClients(JSON.parse(savedClients));
      if (savedFormations) setFormations(JSON.parse(savedFormations));
      if (savedPaiements) setPaiements(JSON.parse(savedPaiements));
      if (savedInscriptions) setInscriptions(JSON.parse(savedInscriptions));
      if (savedExperts) setExperts(JSON.parse(savedExperts));
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Calculer les statistiques réelles
  const calculateStats = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // CA mensuel
    const monthPaiements = paiements.filter(p => {
      if (!p.datePaiement) return false;
      const paiementDate = new Date(p.datePaiement);
      return paiementDate.getMonth() === currentMonth && 
             paiementDate.getFullYear() === currentYear &&
             p.statut === "Payé";
    });
    const caMensuel = monthPaiements.reduce((acc, p) => acc + p.montant, 0);
    
    // Inscriptions actives
    const inscriptionsActives = inscriptions.filter(i => i.statut === "Confirmée").length;
    
    // Formations disponibles
    const formationsDisponibles = formations.filter(f => f.statut === "Active").length;
    
    // Taux de conversion
    const totalInscriptions = inscriptions.length;
    const inscriptionsConfirmees = inscriptions.filter(i => i.statut === "Confirmée").length;
    const tauxConversion = totalInscriptions > 0 ? Math.round((inscriptionsConfirmees / totalInscriptions) * 100) : 0;
    
    // Statistiques des experts
    const expertsActifs = experts.filter(e => !e.archive).length;
    const expertsDisponibles = experts.filter(e => !e.archive && e.disponibilite === "Disponible").length;
    const expertsCertifies = experts.filter(e => !e.archive && e.statut === "Certifié").length;
    const tauxDisponibilite = expertsActifs > 0 ? Math.round((expertsDisponibles / expertsActifs) * 100) : 0;
    
    return [
      {
        title: "Chiffre d'affaires mensuel",
        value: `${caMensuel.toLocaleString()} €`,
        change: "+12.5%",
        trend: "up",
        icon: Euro,
        color: "text-success"
      },
      {
        title: "Inscriptions actives",
        value: inscriptionsActives.toString(),
        change: "+8",
        trend: "up", 
        icon: Users,
        color: "text-primary"
      },
      {
        title: "Formations disponibles",
        value: formationsDisponibles.toString(),
        change: "+2",
        trend: "up",
        icon: GraduationCap,
        color: "text-accent"
      },
      {
        title: "Taux de conversion",
        value: `${tauxConversion}%`,
        change: "+5.2%",
        trend: "up",
        icon: TrendingUp,
        color: "text-warning"
      },
      {
        title: "Experts actifs",
        value: expertsActifs.toString(),
        change: `+${expertsCertifies}`,
        trend: "up",
        icon: Star,
        color: "text-purple-600"
      },
      {
        title: "Taux disponibilité experts",
        value: `${tauxDisponibilite}%`,
        change: `${expertsDisponibles}/${expertsActifs}`,
        trend: "up",
        icon: Award,
        color: "text-indigo-600"
      }
    ];
  };

  // Calculer les paiements récents
  const calculateRecentPayments = () => {
    const today = new Date();
    const paiementsRecents = paiements
      .filter(p => p.datePaiement) // Seulement les paiements effectués
      .sort((a, b) => new Date(b.datePaiement!).getTime() - new Date(a.datePaiement!).getTime())
      .slice(0, 4)
      .map(p => {
        const paiementDate = new Date(p.datePaiement!);
        const daysDiff = Math.ceil((today.getTime() - paiementDate.getTime()) / (1000 * 60 * 60 * 24));
        
        let dateText = "";
        if (daysDiff === 0) dateText = "Aujourd'hui";
        else if (daysDiff === 1) dateText = "Hier";
        else dateText = `${daysDiff} jours`;
        
        return {
          client: p.client,
          formation: p.formation,
          montant: `${p.montant.toLocaleString()} €`,
          status: p.statut,
          date: dateText
        };
      });
    
    return paiementsRecents;
  };

  // Calculer les formations avec données réelles
  const calculateFormations = () => {
    return formations.map(formation => {
      const formationInscriptions = inscriptions.filter(i => i.formation === formation.nom);
      const inscrits = formationInscriptions.length;
      const capacite = formation.capacite || 30;
      const statut = inscrits >= capacite ? "Complète" : "Active";
      
      return {
        nom: formation.nom,
        inscrits: inscrits,
        capacite: capacite,
        prix: `${formation.prix.toLocaleString()} €`,
        statut: statut
      };
    });
  };

  // Calculer les échéances urgentes
  const calculateUrgentEcheances = () => {
    const today = new Date();
    const next7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return paiements
      .filter(p => {
        if (p.statut === "Payé") return false;
        const echeanceDate = new Date(p.dateEcheance);
        return echeanceDate <= next7Days && echeanceDate >= today;
      })
      .sort((a, b) => new Date(a.dateEcheance).getTime() - new Date(b.dateEcheance).getTime())
      .slice(0, 3);
  };

  // États pour les données calculées
  const [stats, setStats] = useState(calculateStats());
  const [recentPayments, setRecentPayments] = useState(calculateRecentPayments());
  const [formationsData, setFormationsData] = useState(calculateFormations());
  const [urgentEcheances, setUrgentEcheances] = useState(calculateUrgentEcheances());

  // Mettre à jour les données quand les données réelles changent
  useEffect(() => {
    setStats(calculateStats());
    setRecentPayments(calculateRecentPayments());
    setFormationsData(calculateFormations());
    setUrgentEcheances(calculateUrgentEcheances());
  }, [clients, formations, paiements, inscriptions]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Payé":
        return <CheckCircle className="h-4 w-4 text-success" />;
      case "En attente":
        return <Clock className="h-4 w-4 text-warning" />;
      case "Partiel":
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case "Retard":
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case "Programmé":
        return <Clock className="h-4 w-4 text-primary" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Payé":
        return "bg-success text-success-foreground";
      case "En attente":
        return "bg-warning text-warning-foreground";
      case "Partiel":
        return "bg-destructive text-destructive-foreground";
      case "Retard":
        return "bg-destructive text-destructive-foreground";
      case "Programmé":
        return "bg-primary text-primary-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="bg-gradient-hero rounded-2xl p-8 text-white shadow-elegant">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {config.logoPreview && (
              <img 
                src={config.logoPreview} 
                alt={`Logo ${config.company}`}
                className="h-16 w-16 object-contain bg-white/10 rounded-lg p-2"
              />
            )}
            <div>
              <h1 className="text-3xl font-bold mb-2">Bienvenue sur {config.company}</h1>
              <p className="text-lg opacity-90">Tableau de bord de gestion des formations</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-75">Aujourd'hui</p>
            <p className="text-xl font-semibold">{new Date().toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</p>
            <p className="text-sm opacity-75 mt-1">
              {new Date().toLocaleTimeString('fr-FR', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="shadow-card hover:shadow-elegant transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                <span className={stat.trend === 'up' ? 'text-success' : 'text-destructive'}>
                  {stat.change}
                </span>{' '}
                par rapport au mois dernier
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Euro className="h-5 w-5 mr-2 text-primary" />
              Paiements Récents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentPayments.length > 0 ? (
                recentPayments.map((payment, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(payment.status)}
                      <div>
                        <p className="font-medium">{payment.client}</p>
                        <p className="text-sm text-muted-foreground">{payment.formation}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{payment.montant}</p>
                      <Badge variant="outline" className={getStatusColor(payment.status)}>
                        {payment.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Euro className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Aucun paiement récent</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Formations Overview */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <GraduationCap className="h-5 w-5 mr-2 text-primary" />
              Formations en Cours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {formationsData.length > 0 ? (
                formationsData.map((formation, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{formation.nom}</h4>
                      <Badge variant={formation.statut === 'Complète' ? 'secondary' : 'default'}>
                        {formation.statut}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>{formation.inscrits}/{formation.capacite} inscrits</span>
                      <span>{formation.prix}</span>
                    </div>
                    <Progress 
                      value={(formation.inscrits / formation.capacite) * 100} 
                      className="h-2"
                    />
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Aucune formation en cours</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Échéances urgentes */}
      {urgentEcheances.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-warning" />
              Échéances Urgentes (7 prochains jours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {urgentEcheances.map((echeance, index) => {
                const echeanceDate = new Date(echeance.dateEcheance);
                const daysDiff = Math.ceil((echeanceDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                
                return (
                  <div key={index} className="flex items-center justify-between p-3 bg-warning/10 rounded-lg border border-warning/20">
                    <div className="flex items-center space-x-3">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      <div>
                        <p className="font-medium">{echeance.client}</p>
                        <p className="text-sm text-muted-foreground">{echeance.formation}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-warning">{echeance.montant.toLocaleString()} €</p>
                      <p className="text-xs text-warning">
                        {daysDiff === 0 ? "Aujourd'hui" : `${daysDiff} jour${daysDiff > 1 ? 's' : ''}`}
                      </p>
                      <Badge variant="outline" className="text-warning border-warning">
                        {echeance.statut}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Experts récents */}
      {experts.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Star className="h-5 w-5 mr-2 text-purple-600" />
              Experts Récents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {experts
                .filter(e => !e.archive)
                .sort((a, b) => new Date(b.derniereActivite || b.dateCertification || '1970-01-01').getTime() - new Date(a.derniereActivite || a.dateCertification || '1970-01-01').getTime())
                .slice(0, 3)
                .map((expert, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <Star className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium">{expert.prenom} {expert.nom}</p>
                        <p className="text-sm text-muted-foreground">{expert.metier} - {expert.specialite}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant={expert.disponibilite === "Disponible" ? "default" : "secondary"}
                        className={expert.disponibilite === "Disponible" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
                      >
                        {expert.disponibilite}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {expert.tarifHoraire}€/h
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-primary" />
            Actions Rapides
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div 
              className="p-4 bg-gradient-secondary rounded-lg cursor-pointer hover:shadow-card transition-all duration-300"
              onClick={() => navigate('/formations')}
            >
              <div className="flex items-center mb-2">
                <GraduationCap className="h-5 w-5 mr-2 text-primary" />
                <h3 className="font-semibold">Nouvelle Formation</h3>
              </div>
              <p className="text-sm text-muted-foreground">Créer une nouvelle formation</p>
            </div>
            <div 
              className="p-4 bg-gradient-secondary rounded-lg cursor-pointer hover:shadow-card transition-all duration-300"
              onClick={() => navigate('/clients')}
            >
              <div className="flex items-center mb-2">
                <UserPlus className="h-5 w-5 mr-2 text-primary" />
                <h3 className="font-semibold">Ajouter Client</h3>
              </div>
              <p className="text-sm text-muted-foreground">Enregistrer un nouveau client</p>
            </div>
            <div 
              className="p-4 bg-gradient-secondary rounded-lg cursor-pointer hover:shadow-card transition-all duration-300"
              onClick={() => navigate('/experts')}
            >
              <div className="flex items-center mb-2">
                <Star className="h-5 w-5 mr-2 text-purple-600" />
                <h3 className="font-semibold">Gérer Experts</h3>
              </div>
              <p className="text-sm text-muted-foreground">Consulter et gérer les experts</p>
            </div>
            <div 
              className="p-4 bg-gradient-secondary rounded-lg cursor-pointer hover:shadow-card transition-all duration-300"
              onClick={() => navigate('/reporting')}
            >
              <div className="flex items-center mb-2">
                <FileText className="h-5 w-5 mr-2 text-primary" />
                <h3 className="font-semibold">Générer Rapport</h3>
              </div>
              <p className="text-sm text-muted-foreground">Exporter les données financières</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;