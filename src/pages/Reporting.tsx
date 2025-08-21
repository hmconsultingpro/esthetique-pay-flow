import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Euro, 
  Users, 
  Calendar, 
  CreditCard, 
  Building2, 
  Smartphone, 
  Banknote, 
  CalendarDays,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Download,
  Filter,
  RefreshCw,
  TrendingDown,
  DollarSign,
  UserCheck,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Activity,
  BarChart as BarChartIcon,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Star,
  Award,
  Briefcase,
  MapPin
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
  ComposedChart
} from "recharts";
import { useAppConfig } from "@/hooks/useAppConfig";
import { useMetierTypes } from "@/hooks/useMetierTypes";

const Reporting = () => {
  const { config } = useAppConfig();
  const { getMetierTypes } = useMetierTypes();
  
  // États pour les filtres
  const [selectedPeriod, setSelectedPeriod] = useState("month");
  const [selectedFormation, setSelectedFormation] = useState("all");
  const [selectedClient, setSelectedClient] = useState("all");
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  
  // États pour les données
  const [formations, setFormations] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [clients, setClients] = useState([]);
  const [experts, setExperts] = useState([]);
  
  // États pour les graphiques
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0); // Pour forcer le recalcul

  // Fonction pour calculer les dates selon la période sélectionnée
  const getDateRangeFromPeriod = (period: string) => {
    const today = new Date();
    const start = new Date();
    const end = new Date();
    
    switch (period) {
      case "week":
        start.setDate(today.getDate() - today.getDay());
        end.setDate(today.getDate() + (6 - today.getDay()));
        break;
      case "month":
        start.setDate(1);
        end.setMonth(today.getMonth() + 1, 0);
        break;
      case "quarter":
        const quarter = Math.floor(today.getMonth() / 3);
        start.setMonth(quarter * 3, 1);
        end.setMonth(quarter * 3 + 2, 0);
        break;
      case "year":
        start.setMonth(0, 1);
        end.setMonth(11, 31);
        break;
      default:
        return dateRange;
    }
    
    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    };
  };

  // Mettre à jour les dates quand la période change
  useEffect(() => {
    if (selectedPeriod !== "custom") {
      const newDateRange = getDateRangeFromPeriod(selectedPeriod);
      setDateRange(newDateRange);
    }
  }, [selectedPeriod]);

  // Forcer le recalcul quand les filtres changent
  useEffect(() => {
    setDataVersion(prev => prev + 1);
  }, [selectedPeriod, selectedFormation, selectedClient, dateRange.start, dateRange.end]);

  // Charger les données depuis localStorage
  useEffect(() => {
    const loadData = () => {
      const savedFormations = localStorage.getItem('formations');
      const savedInscriptions = localStorage.getItem('inscriptions');
      const savedPaiements = localStorage.getItem('paiements');
      const savedClients = localStorage.getItem('clients');
      const savedExperts = localStorage.getItem('experts');
      
      if (savedFormations) setFormations(JSON.parse(savedFormations));
      if (savedInscriptions) setInscriptions(JSON.parse(savedInscriptions));
      if (savedPaiements) setPaiements(JSON.parse(savedPaiements));
      if (savedClients) setClients(JSON.parse(savedClients));
      if (savedExperts) setExperts(JSON.parse(savedExperts));
    };
    
    loadData();
    
    // Écouter les changements de localStorage
    const handleStorageChange = () => {
      loadData();
      setDataVersion(prev => prev + 1); // Forcer le recalcul
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Recalculer quand la période change
  useEffect(() => {
    const newRange = getDateRangeFromPeriod(selectedPeriod);
    setDateRange(newRange);
    setDataVersion(prev => prev + 1);
  }, [selectedPeriod]);

  // Recalculer quand les filtres changent
  useEffect(() => {
    setDataVersion(prev => prev + 1);
  }, [selectedFormation, selectedClient, dateRange]);

  // Recalculer quand les données changent
  useEffect(() => {
    setDataVersion(prev => prev + 1);
  }, [formations, inscriptions, paiements, clients, experts]);

  // Fonction pour filtrer les données selon tous les critères
  const getFilteredData = () => {
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    let filteredPaiements = paiements.filter(p => {
      const paiementDate = p.datePaiement ? new Date(p.datePaiement) : new Date(p.dateEcheance);
      const dateMatch = paiementDate >= startDate && paiementDate <= endDate;
      const formationMatch = selectedFormation === "all" || p.formation === selectedFormation;
      const clientMatch = selectedClient === "all" || p.client === selectedClient;
      
      return dateMatch && formationMatch && clientMatch;
    });
    
    let filteredInscriptions = inscriptions.filter(i => {
        const inscriptionDate = new Date(i.dateInscription);
      const dateMatch = inscriptionDate >= startDate && inscriptionDate <= endDate;
      const formationMatch = selectedFormation === "all" || i.formation === selectedFormation;
      const clientMatch = selectedClient === "all" || i.client === selectedClient;
      
      return dateMatch && formationMatch && clientMatch;
    });
    
    return { filteredPaiements, filteredInscriptions };
  };

  // Calcul des KPIs principaux
  const calculateMainKPIs = () => {
    const { filteredPaiements, filteredInscriptions } = getFilteredData();
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    // CA total
    const caTotal = filteredPaiements
      .filter(p => p.statut === "Payé")
      .reduce((sum, p) => sum + p.montant, 0);
    
    // CA projeté (échéances futures)
    const caProjete = filteredPaiements
      .filter(p => p.statut !== "Payé" && new Date(p.dateEcheance) > new Date())
      .reduce((sum, p) => sum + p.montant, 0);
    
    // Nombre d'inscriptions
    const totalInscriptions = filteredInscriptions.length;
    
    // Taux de conversion
    const inscriptionsConfirmees = filteredInscriptions.filter(i => i.statut === "Confirmée").length;
    const tauxConversion = totalInscriptions > 0 ? (inscriptionsConfirmees / totalInscriptions) * 100 : 0;
    
    // Panier moyen
    const panierMoyen = totalInscriptions > 0 ? 
      filteredInscriptions.reduce((sum, i) => sum + i.prix, 0) / totalInscriptions : 0;
    
    // Taux de paiement
    const paiementsPayes = filteredPaiements.filter(p => p.statut === "Payé").length;
    const totalPaiements = filteredPaiements.length;
    const tauxPaiement = totalPaiements > 0 ? (paiementsPayes / totalPaiements) * 100 : 0;
    
    // Échéances en retard
    const echeancesRetard = filteredPaiements.filter(p => 
      p.statut !== "Payé" && new Date(p.dateEcheance) < new Date()
    ).length;
    
    // Croissance vs période précédente
    const previousStart = new Date(startDate);
    previousStart.setMonth(previousStart.getMonth() - 1);
    const previousEnd = new Date(endDate);
    previousEnd.setMonth(previousEnd.getMonth() - 1);
    
    const previousPaiements = paiements.filter(p => {
      const paiementDate = p.datePaiement ? new Date(p.datePaiement) : new Date(p.dateEcheance);
      return paiementDate >= previousStart && paiementDate <= previousEnd && p.statut === "Payé";
    });
    
    const previousCA = previousPaiements.reduce((sum, p) => sum + p.montant, 0);
    const croissance = previousCA > 0 ? ((caTotal - previousCA) / previousCA) * 100 : 0;
    
    return {
      caTotal,
      caProjete,
      totalInscriptions,
      tauxConversion,
      panierMoyen,
      tauxPaiement,
      echeancesRetard,
      croissance
    };
  };

  // Données pour le graphique d'évolution du CA
  const getCAEvolutionData = () => {
    const { filteredPaiements } = getFilteredData();
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    const data = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const paiementsJour = filteredPaiements.filter(p => 
        p.datePaiement === dateStr && p.statut === "Payé"
      );
      
      const caJour = paiementsJour.reduce((sum, p) => sum + p.montant, 0);
      
      data.push({
        date: currentDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        ca: caJour,
        paiements: paiementsJour.length
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return data;
  };

  // Données pour le graphique des formations
  const getFormationsData = () => {
    const { filteredInscriptions } = getFilteredData();
    
    const formationsStats = {};
    
    filteredInscriptions.forEach(inscription => {
      if (!formationsStats[inscription.formation]) {
        formationsStats[inscription.formation] = {
          inscriptions: 0,
          ca: 0,
          prix: inscription.prix
        };
      }
      formationsStats[inscription.formation].inscriptions++;
      formationsStats[inscription.formation].ca += inscription.prix;
    });
    
    return Object.entries(formationsStats).map(([nom, stats]: [string, any]) => ({
      nom,
      inscriptions: stats.inscriptions,
      ca: stats.ca,
      prix: stats.prix
    }));
  };

  // Données pour le graphique des modes de paiement
  const getPaymentMethodsData = () => {
    const { filteredPaiements } = getFilteredData();
    
    const methods = {};
    
    filteredPaiements.forEach(paiement => {
      if (!methods[paiement.modePaiement]) {
        methods[paiement.modePaiement] = { montant: 0, count: 0 };
      }
      methods[paiement.modePaiement].montant += paiement.montant;
      methods[paiement.modePaiement].count++;
    });
    
    return Object.entries(methods).map(([method, stats]: [string, any]) => ({
      method,
      montant: stats.montant,
      count: stats.count
    }));
  };

  // Données pour le graphique des statuts de paiement
  const getPaymentStatusData = () => {
    const { filteredPaiements } = getFilteredData();
    
    const status = {};
    
    filteredPaiements.forEach(paiement => {
      if (!status[paiement.statut]) {
        status[paiement.statut] = { montant: 0, count: 0 };
      }
      status[paiement.statut].montant += paiement.montant;
      status[paiement.statut].count++;
    });
    
    return Object.entries(status).map(([statut, stats]: [string, any]) => ({
      statut,
      montant: stats.montant,
      count: stats.count
    }));
  };

  // Données pour le graphique d'évolution des inscriptions
  const getInscriptionsEvolutionData = () => {
    const { filteredInscriptions } = getFilteredData();
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    
    const data = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const inscriptionsJour = filteredInscriptions.filter(i => 
        i.dateInscription === dateStr
      );
      
      data.push({
        date: currentDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        inscriptions: inscriptionsJour.length,
        confirmées: inscriptionsJour.filter(i => i.statut === "Confirmée").length
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return data;
  };

  // Top clients
  const getTopClients = () => {
    const { filteredPaiements } = getFilteredData();
    
    const clientsStats = {};
    
    filteredPaiements.forEach(paiement => {
      if (!clientsStats[paiement.client]) {
        clientsStats[paiement.client] = { montant: 0, paiements: 0 };
      }
      if (paiement.statut === "Payé") {
        clientsStats[paiement.client].montant += paiement.montant;
      }
      clientsStats[paiement.client].paiements++;
    });
    
    return Object.entries(clientsStats)
      .map(([client, stats]: [string, any]) => ({
        client,
        montant: stats.montant,
        paiements: stats.paiements
      }))
      .sort((a, b) => b.montant - a.montant)
      .slice(0, 10);
  };

  // Échéances à venir (basé sur la période sélectionnée et les données de closing)
  const getUpcomingEcheances = () => {
    const today = new Date();
    const endDate = new Date(dateRange.end);
    const next30Days = new Date();
    next30Days.setDate(today.getDate() + 30);
    
    // Filtrer les échéances selon la période sélectionnée
    let filteredEcheances = paiements.filter(p => {
      const echeanceDate = new Date(p.dateEcheance);
      const dateMatch = echeanceDate >= today && echeanceDate <= next30Days;
      
      // Filtrer par formation si sélectionnée
      const formationMatch = selectedFormation === "all" || p.formation === selectedFormation;
      
      // Filtrer par client si sélectionné
      const clientMatch = selectedClient === "all" || p.client === selectedClient;
      
      return p.statut !== "Payé" && dateMatch && formationMatch && clientMatch;
    });

    // Enrichir avec les données de closing (inscriptions)
    const enrichedEcheances = filteredEcheances.map(echeance => {
      const inscription = inscriptions.find(i => 
        i.client === echeance.client && i.formation === echeance.formation
      );
      
      return {
        ...echeance,
        prixFormation: inscription?.prix || 0,
        totalPaye: inscription ? 
          paiements
            .filter(p => p.client === echeance.client && p.formation === echeance.formation && p.statut === "Payé")
            .reduce((sum, p) => sum + p.montant, 0) : 0,
        resteAPayer: inscription ? inscription.prix - 
          paiements
            .filter(p => p.client === echeance.client && p.formation === echeance.formation && p.statut === "Payé")
            .reduce((sum, p) => sum + p.montant, 0) : echeance.montant
      };
    });

    return enrichedEcheances.sort((a, b) => new Date(a.dateEcheance).getTime() - new Date(b.dateEcheance).getTime());
  };

  // Statistiques financières détaillées (basé sur les données de closing)
  const getFinancialStats = () => {
    const { filteredPaiements, filteredInscriptions } = getFilteredData();
    
    // CA réalisé (paiements effectués)
    const caRealise = filteredPaiements
      .filter(p => p.statut === "Payé")
      .reduce((sum, p) => sum + p.montant, 0);
    
    // CA projeté (échéances futures)
    const caProjete = filteredPaiements
      .filter(p => p.statut !== "Payé" && new Date(p.dateEcheance) > new Date())
      .reduce((sum, p) => sum + p.montant, 0);
    
    // CA total basé sur les inscriptions (closing)
    const caTotalInscriptions = filteredInscriptions.reduce((sum, i) => sum + i.prix, 0);
    
    // Montant déjà payé basé sur les inscriptions
    const totalPayeInscriptions = filteredInscriptions.reduce((sum, inscription) => {
      const paiementsClient = paiements.filter(p => 
        p.client === inscription.client && 
        p.formation === inscription.formation && 
        p.statut === "Payé"
      );
      return sum + paiementsClient.reduce((acc, p) => acc + p.montant, 0);
    }, 0);
    
    // Reste à percevoir basé sur les inscriptions
    const resteAPercevoir = caTotalInscriptions - totalPayeInscriptions;
    
    // Échéances en retard
    const echeancesRetard = paiements.filter(p => 
      p.statut !== "Payé" && 
      new Date(p.dateEcheance) < new Date() &&
      (selectedFormation === "all" || p.formation === selectedFormation) &&
      (selectedClient === "all" || p.client === selectedClient)
    ).reduce((sum, p) => sum + p.montant, 0);
    
    // Échéances dans les 30 prochains jours
    const echeances30Jours = getUpcomingEcheances().reduce((sum, e) => sum + e.montant, 0);
    
    return {
      caRealise,
      caProjete,
      caTotalInscriptions,
      totalPayeInscriptions,
      resteAPercevoir,
      echeancesRetard,
      echeances30Jours,
      tauxEncaissement: caTotalInscriptions > 0 ? Math.round((totalPayeInscriptions / caTotalInscriptions) * 100) : 0
    };
  };

  // Statistiques par métier
  const getMetierStats = () => {
    const metierStats: { [key: string]: { count: number; montant: number; inscriptions: number } } = {};
    const metierTypes = getMetierTypes();
    
    // Initialiser les statistiques pour tous les types de métiers
    metierTypes.forEach(metier => {
      metierStats[metier] = { count: 0, montant: 0, inscriptions: 0 };
    });
    
    // Compter les clients par métier
    clients.forEach((client: any) => {
      const metier = client.metier || "Non renseigné";
      if (metierStats[metier]) {
        metierStats[metier].count++;
      } else {
        metierStats[metier] = { count: 1, montant: 0, inscriptions: 0 };
      }
    });
    
    // Calculer les montants par métier
    paiements.forEach((paiement: any) => {
      const client = clients.find((c: any) => `${c.prenom} ${c.nom}` === paiement.client);
      if (client && client.metier) {
        const metier = client.metier;
        if (metierStats[metier]) {
          metierStats[metier].montant += paiement.montant || 0;
        }
      }
    });
    
    // Compter les inscriptions par métier
    inscriptions.forEach((inscription: any) => {
      const client = clients.find((c: any) => `${c.prenom} ${c.nom}` === inscription.client);
      if (client && client.metier) {
        const metier = client.metier;
        if (metierStats[metier]) {
          metierStats[metier].inscriptions++;
        }
      }
    });
    
    return Object.entries(metierStats)
      .map(([metier, stats]) => ({
        metier,
        count: stats.count,
        montant: stats.montant,
        inscriptions: stats.inscriptions
      }))
      .sort((a, b) => b.count - a.count);
  };

  // Statistiques des experts
  const getExpertsStats = () => {
    const expertsActifs = experts.filter((e: any) => !e.archive);
    
    // Statistiques par pays
    const paysStats: { [key: string]: any } = {};
    expertsActifs.forEach((expert: any) => {
      const pays = expert.pays || "Non renseigné";
      if (!paysStats[pays]) {
        paysStats[pays] = {
          total: 0,
          disponibles: 0,
          certifies: 0,
          tarifMoyen: 0,
          experienceMoyenne: 0
        };
      }
      paysStats[pays].total++;
      if (expert.disponibilite === "Disponible") paysStats[pays].disponibles++;
      if (expert.statut === "Certifié") paysStats[pays].certifies++;
      paysStats[pays].tarifMoyen += expert.tarifHoraire || 0;
      paysStats[pays].experienceMoyenne += expert.experience || 0;
    });

    // Statistiques par département
    const departementStats: { [key: string]: any } = {};
    expertsActifs.forEach((expert: any) => {
      const departement = expert.departement || "Non renseigné";
      if (!departementStats[departement]) {
        departementStats[departement] = {
          total: 0,
          disponibles: 0,
          certifies: 0,
          tarifMoyen: 0,
          experienceMoyenne: 0
        };
      }
      departementStats[departement].total++;
      if (expert.disponibilite === "Disponible") departementStats[departement].disponibles++;
      if (expert.statut === "Certifié") departementStats[departement].certifies++;
      departementStats[departement].tarifMoyen += expert.tarifHoraire || 0;
      departementStats[departement].experienceMoyenne += expert.experience || 0;
    });

    // Calculer les moyennes pour les pays
    Object.keys(paysStats).forEach(pays => {
      const stats = paysStats[pays];
      stats.tarifMoyen = stats.total > 0 ? Math.round(stats.tarifMoyen / stats.total) : 0;
      stats.experienceMoyenne = stats.total > 0 ? Math.round(stats.experienceMoyenne / stats.total) : 0;
    });

    // Calculer les moyennes pour les départements
    Object.keys(departementStats).forEach(departement => {
      const stats = departementStats[departement];
      stats.tarifMoyen = stats.total > 0 ? Math.round(stats.tarifMoyen / stats.total) : 0;
      stats.experienceMoyenne = stats.total > 0 ? Math.round(stats.experienceMoyenne / stats.total) : 0;
    });

    // Statistiques globales
    const totalExperts = expertsActifs.length;
    const expertsDisponibles = expertsActifs.filter((e: any) => e.disponibilite === "Disponible").length;
    const expertsCertifies = expertsActifs.filter((e: any) => e.statut === "Certifié").length;
    const tarifMoyenGlobal = totalExperts > 0 ? 
      Math.round(expertsActifs.reduce((sum, e: any) => sum + (e.tarifHoraire || 0), 0) / totalExperts) : 0;
    const experienceMoyenneGlobal = totalExperts > 0 ? 
      Math.round(expertsActifs.reduce((sum, e: any) => sum + (e.experience || 0), 0) / totalExperts) : 0;

    return {
      global: {
        total: totalExperts,
        disponibles: expertsDisponibles,
        certifies: expertsCertifies,
        tauxDisponibilite: totalExperts > 0 ? Math.round((expertsDisponibles / totalExperts) * 100) : 0,
        tauxCertification: totalExperts > 0 ? Math.round((expertsCertifies / totalExperts) * 100) : 0,
        tarifMoyen: tarifMoyenGlobal,
        experienceMoyenne: experienceMoyenneGlobal
      },
      parPays: Object.entries(paysStats).map(([pays, stats]: [string, any]) => ({
        pays,
        total: stats.total,
        disponibles: stats.disponibles,
        certifies: stats.certifies,
        tauxDisponibilite: stats.total > 0 ? Math.round((stats.disponibles / stats.total) * 100) : 0,
        tauxCertification: stats.total > 0 ? Math.round((stats.certifies / stats.total) * 100) : 0,
        tarifMoyen: stats.tarifMoyen,
        experienceMoyenne: stats.experienceMoyenne
      })).sort((a, b) => b.total - a.total),
      parDepartement: Object.entries(departementStats).map(([departement, stats]: [string, any]) => ({
        departement,
        total: stats.total,
        disponibles: stats.disponibles,
        certifies: stats.certifies,
        tauxDisponibilite: stats.total > 0 ? Math.round((stats.disponibles / stats.total) * 100) : 0,
        tauxCertification: stats.total > 0 ? Math.round((stats.certifies / stats.total) * 100) : 0,
        tarifMoyen: stats.tarifMoyen,
        experienceMoyenne: stats.experienceMoyenne
      })).sort((a, b) => b.total - a.total)
    };
  };

  // Calcul des données avec recalcul automatique
  const kpis = useMemo(() => calculateMainKPIs(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const caEvolutionData = useMemo(() => getCAEvolutionData(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const formationsData = useMemo(() => getFormationsData(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const paymentMethodsData = useMemo(() => getPaymentMethodsData(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const paymentStatusData = useMemo(() => getPaymentStatusData(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const inscriptionsEvolutionData = useMemo(() => getInscriptionsEvolutionData(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const topClients = useMemo(() => getTopClients(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const upcomingEcheances = useMemo(() => getUpcomingEcheances(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const metierStats = useMemo(() => getMetierStats(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const expertsStats = useMemo(() => getExpertsStats(), [dataVersion, experts, selectedPeriod, selectedFormation, selectedClient, dateRange]);
  const financialStats = useMemo(() => getFinancialStats(), [dataVersion, formations, inscriptions, paiements, clients, selectedPeriod, selectedFormation, selectedClient, dateRange]);

  // Forcer le recalcul en utilisant dataVersion
  const forceRecalculate = () => {
    setDataVersion(prev => prev + 1);
  };

  // Couleurs pour les graphiques
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
      <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard Business</h1>
          <p className="text-muted-foreground">Analyses et KPIs de {config.company}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={forceRecalculate}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        {config.logoPreview && (
          <img 
            src={config.logoPreview} 
            alt={`Logo ${config.company}`}
            className="h-12 w-12 object-contain"
          />
        )}
        </div>
      </div>

      {/* Filtres */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2 text-primary" />
            Filtres d'analyse
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Période</Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Cette semaine</SelectItem>
                  <SelectItem value="month">Ce mois</SelectItem>
                  <SelectItem value="quarter">Ce trimestre</SelectItem>
                  <SelectItem value="year">Cette année</SelectItem>
                  <SelectItem value="custom">Personnalisé</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Formation</Label>
              <Select value={selectedFormation} onValueChange={setSelectedFormation}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les formations</SelectItem>
                  {formations.map((f: any) => (
                    <SelectItem key={f.id} value={f.nom}>{f.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Client</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les clients</SelectItem>
                  {clients.map((c: any) => (
                    <SelectItem key={c.id} value={`${c.prenom} ${c.nom}`}>
                      {c.prenom} {c.nom}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Période personnalisée</Label>
              <div className="flex gap-2">
              <Input
                type="date"
                  value={dateRange.start}
                  onChange={(e) => {
                    setDateRange(prev => ({ ...prev, start: e.target.value }));
                    setSelectedPeriod("custom");
                  }}
                />
              <Input
                type="date"
                  value={dateRange.end}
                  onChange={(e) => {
                    setDateRange(prev => ({ ...prev, end: e.target.value }));
                    setSelectedPeriod("custom");
                  }}
              />
            </div>
            </div>
          </div>
          {isLoading && (
            <div className="mt-4 flex items-center justify-center text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Mise à jour des données...
            </div>
          )}
          
          {/* Indicateur des filtres actifs */}
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="secondary" className="text-xs">
              Période: {selectedPeriod === "week" ? "Cette semaine" : 
                        selectedPeriod === "month" ? "Ce mois" : 
                        selectedPeriod === "quarter" ? "Ce trimestre" : 
                        selectedPeriod === "year" ? "Cette année" : "Personnalisé"}
            </Badge>
            {selectedFormation !== "all" && (
              <Badge variant="outline" className="text-xs">
                Formation: {selectedFormation}
              </Badge>
            )}
            {selectedClient !== "all" && (
              <Badge variant="outline" className="text-xs">
                Client: {selectedClient}
              </Badge>
            )}
            <Badge variant="outline" className="text-xs">
              {new Date(dateRange.start).toLocaleDateString('fr-FR')} - {new Date(dateRange.end).toLocaleDateString('fr-FR')}
              </Badge>
          </div>
        </CardContent>
      </Card>

      {/* KPIs Principaux */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Chiffre d'affaires</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.caTotal.toLocaleString()}€</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {kpis.croissance >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
              )}
              {Math.abs(kpis.croissance).toFixed(1)}% vs période précédente
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Projeté: {kpis.caProjete.toLocaleString()}€
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inscriptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.totalInscriptions}</div>
            <div className="text-xs text-muted-foreground">
              Taux de conversion: {kpis.tauxConversion.toFixed(1)}%
            </div>
            <Progress value={kpis.tauxConversion} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Panier moyen</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.panierMoyen.toFixed(0)}€</div>
            <div className="text-xs text-muted-foreground">
              Taux de paiement: {kpis.tauxPaiement.toFixed(1)}%
            </div>
            <Progress value={kpis.tauxPaiement} className="mt-2" />
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Échéances en retard</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{kpis.echeancesRetard}</div>
            <div className="text-xs text-muted-foreground">
              À surveiller
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Onglets principaux */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
          <TabsTrigger value="financial">Financier</TabsTrigger>
          <TabsTrigger value="formations">Formations</TabsTrigger>
          <TabsTrigger value="clients">Clients</TabsTrigger>
          <TabsTrigger value="metiers">Métiers</TabsTrigger>
          <TabsTrigger value="experts">Experts</TabsTrigger>
        </TabsList>

        {/* Vue d'ensemble */}
        <TabsContent value="overview" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Évolution du CA */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-primary" />
                  Évolution du chiffre d'affaires
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={caEvolutionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => [`${value}€`, 'CA']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="ca" 
                      stroke="#3B82F6" 
                      fill="#3B82F6" 
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

            {/* Évolution des inscriptions */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2 text-primary" />
                  Évolution des inscriptions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart data={inscriptionsEvolutionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="inscriptions" 
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="confirmées" 
                      stroke="#3B82F6" 
                      strokeWidth={3}
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                    />
                  </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

          {/* Top formations et modes de paiement */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-card">
          <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2 text-primary" />
                  Performance des formations
                </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={formationsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="nom" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value, name) => [name === 'ca' ? `${value}€` : value, name === 'ca' ? 'CA' : 'Inscriptions']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="inscriptions" 
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                    />
            </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
                <CardTitle className="flex items-center">
                  <CreditCard className="h-5 w-5 mr-2 text-primary" />
                  Modes de paiement
                </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={paymentMethodsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="method" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => `${value}€`}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="montant"
                      fill="#8B5CF6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
        </TabsContent>

        {/* Financier */}
        <TabsContent value="financial" className="space-y-6">
          {/* Statistiques financières détaillées */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Euro className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">CA Réalisé</p>
                    <p className="text-2xl font-bold text-green-600">{financialStats.caRealise.toLocaleString()}€</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">CA Projeté</p>
                    <p className="text-2xl font-bold text-blue-600">{financialStats.caProjete.toLocaleString()}€</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Target className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">CA Total (Closing)</p>
                    <p className="text-2xl font-bold text-purple-600">{financialStats.caTotalInscriptions.toLocaleString()}€</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-8 w-8 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Taux Encaissement</p>
                    <p className="text-2xl font-bold text-orange-600">{financialStats.tauxEncaissement}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Détails financiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <Clock className="h-6 w-6 text-yellow-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Reste à Percevoir</p>
                    <p className="text-xl font-bold text-yellow-600">{financialStats.resteAPercevoir.toLocaleString()}€</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Échéances en retard:</span>
                    <span className="font-semibold text-red-600">{financialStats.echeancesRetard.toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Prochains 30 jours:</span>
                    <span className="font-semibold text-blue-600">{financialStats.echeances30Jours.toLocaleString()}€</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <DollarSign className="h-6 w-6 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Payé</p>
                    <p className="text-xl font-bold text-green-600">{financialStats.totalPayeInscriptions.toLocaleString()}€</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>CA Total:</span>
                    <span className="font-semibold">{financialStats.caTotalInscriptions.toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>CA Réalisé:</span>
                    <span className="font-semibold text-green-600">{financialStats.caRealise.toLocaleString()}€</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Échéances Critiques</p>
                    <p className="text-xl font-bold text-red-600">{financialStats.echeancesRetard.toLocaleString()}€</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>En retard:</span>
                    <span className="font-semibold text-red-600">{financialStats.echeancesRetard.toLocaleString()}€</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>À venir (30j):</span>
                    <span className="font-semibold text-blue-600">{financialStats.echeances30Jours.toLocaleString()}€</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Statuts de paiement */}
      <Card className="shadow-card">
        <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChartIcon className="h-5 w-5 mr-2 text-primary" />
                  Statuts de paiement
                </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={paymentStatusData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="statut" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => `${value}€`}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="montant"
                      fill="#F59E0B"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

            {/* Échéances à venir */}
        <Card className="shadow-card">
          <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-primary" />
                  Échéances à venir (30 jours)
                </CardTitle>
          </CardHeader>
          <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {upcomingEcheances.map((echeance, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                  <div>
                        <div className="font-medium">{echeance.client}</div>
                        <div className="text-sm text-muted-foreground">{echeance.formation}</div>
                        <div className="text-xs text-muted-foreground">
                          Prix formation: {echeance.prixFormation}€ | Payé: {echeance.totalPaye}€
                        </div>
                </div>
                <div className="text-right">
                        <div className="font-bold">{echeance.montant}€</div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(echeance.dateEcheance).toLocaleDateString('fr-FR')}
              </div>
                        <div className="text-xs text-blue-600">
                          Reste: {echeance.resteAPayer}€
                        </div>
                  </div>
                  </div>
                  ))}
                  {upcomingEcheances.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      Aucune échéance à venir
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
        </TabsContent>

        {/* Formations */}
        <TabsContent value="formations" className="space-y-6">
        <Card className="shadow-card">
          <CardHeader>
              <CardTitle className="flex items-center">
                <Building2 className="h-5 w-5 mr-2 text-primary" />
                Détail des formations
              </CardTitle>
          </CardHeader>
          <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Formation</th>
                      <th className="text-left p-2">Inscriptions</th>
                      <th className="text-left p-2">CA</th>
                      <th className="text-left p-2">Prix moyen</th>
                      <th className="text-left p-2">Taux de conversion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formationsData.map((formation, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{formation.nom}</td>
                        <td className="p-2">{formation.inscriptions}</td>
                        <td className="p-2 font-bold">{formation.ca.toLocaleString()}€</td>
                        <td className="p-2">{formation.prix}€</td>
                        <td className="p-2">
                          <Badge variant="outline">
                            {((formation.inscriptions / kpis.totalInscriptions) * 100).toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
          </CardContent>
        </Card>
        </TabsContent>

        {/* Clients */}
        <TabsContent value="clients" className="space-y-6">
        <Card className="shadow-card">
          <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2 text-primary" />
                Top clients
              </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                {topClients.map((client, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold">
                        {index + 1}
                  </div>
                      <div>
                        <div className="font-medium">{client.client}</div>
                        <div className="text-sm text-muted-foreground">
                          {client.paiements} paiement(s)
                  </div>
                </div>
                  </div>
                  <div className="text-right">
                      <div className="font-bold text-lg">{client.montant.toLocaleString()}€</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        </TabsContent>

        {/* Métiers */}
        <TabsContent value="metiers" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Répartition par métier */}
        <Card className="shadow-card">
          <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2 text-primary" />
                  Répartition des clients par métier
                </CardTitle>
          </CardHeader>
          <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={metierStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="metier" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value, name) => [value, 'Clients']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="count"
                      fill="#06B6D4"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* CA par métier */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Euro className="h-5 w-5 mr-2 text-primary" />
                  Chiffre d'affaires par métier
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={metierStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="metier" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value) => `${value}€`}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="montant" 
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
                </div>

          {/* Tableau détaillé des métiers */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2 text-primary" />
                Détail par métier
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Métier</th>
                      <th className="text-left p-2">Nombre de clients</th>
                      <th className="text-left p-2">Inscriptions</th>
                      <th className="text-left p-2">CA total</th>
                      <th className="text-left p-2">CA moyen par client</th>
                      <th className="text-left p-2">% du total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metierStats.map((metier, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-medium">{metier.metier}</td>
                        <td className="p-2">{metier.count}</td>
                        <td className="p-2">{metier.inscriptions}</td>
                        <td className="p-2 font-bold">{metier.montant.toLocaleString()}€</td>
                        <td className="p-2">
                          {metier.count > 0 ? (metier.montant / metier.count).toLocaleString() : 0}€
                        </td>
                        <td className="p-2">
                          <Badge variant="outline">
                            {kpis.totalClients > 0 ? ((metier.count / kpis.totalClients) * 100).toFixed(1) : 0}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
          </CardContent>
        </Card>
        </TabsContent>

        {/* Experts */}
        <TabsContent value="experts" className="space-y-6">
          {/* Statistiques globales des experts */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Star className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Experts</p>
                    <p className="text-2xl font-bold text-purple-600">{expertsStats.global.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Award className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Disponibles</p>
                    <p className="text-2xl font-bold text-green-600">{expertsStats.global.disponibles}</p>
                    <p className="text-xs text-muted-foreground">{expertsStats.global.tauxDisponibilite}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Certifiés</p>
                    <p className="text-2xl font-bold text-blue-600">{expertsStats.global.certifies}</p>
                    <p className="text-xs text-muted-foreground">{expertsStats.global.tauxCertification}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-center space-x-2">
                  <Euro className="h-8 w-8 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Tarif Moyen</p>
                    <p className="text-2xl font-bold text-orange-600">{expertsStats.global.tarifMoyen}€/h</p>
                    <p className="text-xs text-muted-foreground">{expertsStats.global.experienceMoyenne} ans exp.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Répartition par pays */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                  Répartition des experts par pays
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={expertsStats.parPays}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="pays" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value, name) => [value, 'Experts']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="total" 
                      fill="#3B82F6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Répartition par département */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2 text-green-600" />
                  Répartition des experts par département
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={expertsStats.parDepartement}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="departement" 
                      angle={-45} 
                      textAnchor="end" 
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value, name) => [value, 'Experts']}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="total" 
                      fill="#10B981"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Tableau détaillé des experts par pays et département */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tableau par pays */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2 text-blue-600" />
                  Détail des experts par pays
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Pays</th>
                        <th className="text-left p-2">Total</th>
                        <th className="text-left p-2">Disponibles</th>
                        <th className="text-left p-2">Certifiés</th>
                        <th className="text-left p-2">Taux Disp.</th>
                        <th className="text-left p-2">Tarif Moyen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expertsStats.parPays.map((pays, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{pays.pays}</td>
                          <td className="p-2">{pays.total}</td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-green-600 border-green-600">
                              {pays.disponibles}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-blue-600 border-blue-600">
                              {pays.certifies}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-green-600 border-green-600">
                              {pays.tauxDisponibilite}%
                            </Badge>
                          </td>
                          <td className="p-2 font-bold">{pays.tarifMoyen}€/h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Tableau par département */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2 text-green-600" />
                  Détail des experts par département
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Département</th>
                        <th className="text-left p-2">Total</th>
                        <th className="text-left p-2">Disponibles</th>
                        <th className="text-left p-2">Certifiés</th>
                        <th className="text-left p-2">Taux Disp.</th>
                        <th className="text-left p-2">Tarif Moyen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expertsStats.parDepartement.map((departement, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="p-2 font-medium">{departement.departement}</td>
                          <td className="p-2">{departement.total}</td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-green-600 border-green-600">
                              {departement.disponibles}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-blue-600 border-blue-600">
                              {departement.certifies}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="text-green-600 border-green-600">
                              {departement.tauxDisponibilite}%
                            </Badge>
                          </td>
                          <td className="p-2 font-bold">{departement.tarifMoyen}€/h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reporting;