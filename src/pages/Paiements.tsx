import { useState, useEffect } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Edit, 
  Eye, 
  Calendar,
  Euro,
  CreditCard,
  Building2,
  Banknote,
  Smartphone,
  CheckCircle,
  Clock,
  AlertTriangle,
  Download,
  Table as TableIcon,
  Grid,
  Trash2,
  Upload,
  Info,
  XCircle,
  FileText
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppConfig } from "@/hooks/useAppConfig";
import { CompanyInfo } from "@/components/CompanyInfo";
import { 
  PAYMENT_STATUS, 
  PAYMENT_STATUS_OPTIONS, 
  getStatusColor, 
  getStatusIcon 
} from "@/lib/constants";
import { generateSimpleReference, synchronizeInscriptionsWithPayments, roundToTwoDecimals, formatAmount } from "@/lib/utils";
import { SinglePaymentInvoice, GlobalClientInvoice } from "@/components/Invoice";
import { usePaiementConfig } from "@/hooks/usePaiementConfig";
import { useMetierTypes } from "@/hooks/useMetierTypes";

const Paiements = () => {
  const { config } = useAppConfig();
  const { getActiveModes, isMultiPaiementAvailable, getMultiPaiementModes } = usePaiementConfig();
  const { getMetierOptions } = useMetierTypes();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPaiement, setSelectedPaiement] = useState<any>(null);

  // États pour les filtres
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>("all");
  const [selectedFormationFilter, setSelectedFormationFilter] = useState<string>("all");
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState<string>("all");
  const [customDateRange, setCustomDateRange] = useState<{ start: string; end: string }>({
    start: new Date().toISOString().slice(0, 10),
    end: new Date().toISOString().slice(0, 10)
  });
  const [showFilters, setShowFilters] = useState(false);

  // Ajout pour paiement en plusieurs fois
  const [multi, setMulti] = useState(false);
  const [multiCount, setMultiCount] = useState(3); // à synchroniser avec la config réelle si besoin
  const [multiMode, setMultiMode] = useState("paypal");
  const [multiEcheances, setMultiEcheances] = useState([] as { montant: number, date: string, mode: string }[]);

  // Charger les données depuis localStorage ou utiliser un tableau vide
  const [paiements, setPaiements] = useState(() => {
    const savedPaiements = localStorage.getItem('paiements');
    return savedPaiements ? JSON.parse(savedPaiements) : [];
  });
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editPaiement, setEditPaiement] = useState<any>(null);
  
  // États pour l'import
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importedData, setImportedData] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isConfirmImportOpen, setIsConfirmImportOpen] = useState(false);
  
  // États pour les factures
  const [showSingleInvoice, setShowSingleInvoice] = useState(false);
  const [showGlobalInvoice, setShowGlobalInvoice] = useState(false);
  const [showGlobalInvoiceSelection, setShowGlobalInvoiceSelection] = useState(false);
  const [selectedInvoicePayment, setSelectedInvoicePayment] = useState<any>(null);
  const [selectedInvoiceClient, setSelectedInvoiceClient] = useState<string>('');
  const [selectedInvoiceFormation, setSelectedInvoiceFormation] = useState<string>('');

  // Charger les données clients et formations depuis localStorage
  const [clients, setClients] = useState(() => {
    const savedClients = localStorage.getItem('clients');
    return savedClients ? JSON.parse(savedClients) : [];
  });

  const [formations, setFormations] = useState(() => {
    const savedFormations = localStorage.getItem('formations');
    return savedFormations ? JSON.parse(savedFormations) : [];
  });

  // Synchroniser les données clients et formations quand elles changent
  useEffect(() => {
    const handleStorageChange = () => {
      const savedClients = localStorage.getItem('clients');
      const savedFormations = localStorage.getItem('formations');
      
      if (savedClients) {
        setClients(JSON.parse(savedClients));
      }
      if (savedFormations) {
        setFormations(JSON.parse(savedFormations));
      }
    };

    // Écouter les changements de localStorage
    window.addEventListener('storage', handleStorageChange);
    
    // Écouter les changements personnalisés pour les inscriptions (prix modifiés)
    const handleInscriptionChange = () => {
      // Forcer la mise à jour de l'affichage quand les inscriptions changent
      setPaiements([...paiements]); // Force re-render
    };
    
    window.addEventListener('inscriptionChange', handleInscriptionChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('inscriptionChange', handleInscriptionChange);
    };
  }, [paiements]);

  // Options dynamiques pour les formulaires
  const clientOptions = clients.map(c => `${c.prenom} ${c.nom}`);
  const formationOptions = formations.map(f => f.nom);

  // Options pour les filtres
  const periodOptions = [
    { value: "all", label: "Toutes les périodes" },
    { value: "thisMonth", label: "Ce mois" },
    { value: "thisQuarter", label: "Ce trimestre" },
    { value: "thisYear", label: "Cette année" },
    { value: "custom", label: "Période personnalisée" }
  ];

  // Fonction pour obtenir les données d'une formation par nom
  const getFormationData = (formationName: string) => {
    const formation = formations.find(f => f.nom === formationName);
    return formation ? { prix: formation.prix, duree: formation.duree } : { prix: 0, duree: "Non spécifiée" };
  };

  // Fonction pour obtenir le prix de la formation depuis les inscriptions (prix modifié)
  const getFormationPriceFromInscriptions = (formationName: string, clientName?: string) => {
    const inscriptions = JSON.parse(localStorage.getItem('inscriptions') || '[]');
    
    if (clientName) {
      // Si on a un client spécifique, récupérer le prix de son inscription
      const inscription = inscriptions.find((i: any) => 
        i.formation === formationName && i.client === clientName
      );
      if (inscription) {
        return inscription.prix;
      }
    }
    
    // Sinon, récupérer le prix de base de la formation
    const formation = formations.find(f => f.nom === formationName);
    return formation ? formation.prix : 0;
  };

  // Fonction pour calculer les informations de paiement
  const calculatePaymentInfo = (clientName: string, formationName: string) => {
    if (!clientName || !formationName) {
      setFormationPrix(0);
      setTotalPaye(0);
      setResteAPayer(0);
      return;
    }

    // Prix de la formation (depuis les inscriptions pour prendre en compte les modifications)
    const prix = getFormationPriceFromInscriptions(formationName, clientName);
    setFormationPrix(roundToTwoDecimals(prix));

    // Total déjà payé par ce client pour cette formation
    const paiementsClient = paiements.filter(p => 
      p.client === clientName && 
      p.formation === formationName && 
      p.statut === "Payé"
    );
    const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
    setTotalPaye(roundToTwoDecimals(totalPaye));

    // Reste à payer
    const reste = Math.max(0, prix - totalPaye);
    setResteAPayer(roundToTwoDecimals(reste));
  };

  // Fonction pour vérifier si une inscription existe
  const checkInscriptionExists = (clientName: string, formationName: string) => {
    const inscriptionsData = JSON.parse(localStorage.getItem('inscriptions') || '[]');
    return inscriptionsData.some((inscription: any) => 
      inscription.client === clientName && inscription.formation === formationName
    );
  };

  // Fonction pour recalculer les échéances
  const recalculateEcheances = () => {
    if (multi) {
      const montantTotal = Number((document.getElementById('montant') as HTMLInputElement)?.value || 0);
      const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
      const montantRestant = montantTotal - acompte;
      
      const now = new Date();
      const echeances = Array.from({ length: multiCount }).map((_, i) => {
        const date = new Date(now);
        date.setMonth(date.getMonth() + i);
        return {
          montant: roundToTwoDecimals(montantRestant / multiCount),
          date: date.toISOString().slice(0, 10),
          mode: multiMode
        };
      });
      setMultiEcheances(echeances);
    }
  };

  // Nouveaux states pour le formulaire de création
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedFormation, setSelectedFormation] = useState("");
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientTelephone, setNewClientTelephone] = useState("");
  const [newClientAdresse, setNewClientAdresse] = useState("");

  // États pour l'affichage des informations de paiement
  const [formationPrix, setFormationPrix] = useState(0);
  const [totalPaye, setTotalPaye] = useState(0);
  const [resteAPayer, setResteAPayer] = useState(0);

  // Mock data
  // const paiements = [
  //   {
  //     id: 1,
  //     client: "Marie Dubois",
  //     formation: "Esthétique Avancée",
  //     montant: 500,
  //     datePaiement: "2024-01-15",
  //     dateEcheance: "2024-01-15",
  //     typePaiement: "Acompte",
  //     modePaiement: "CB",
  //     statut: "Payé",
  //     reference: "CB-2024-001",
  //     notes: "Acompte initial - Paiement par CB"
  //   },
  //   {
  //     id: 2,
  //     client: "Marie Dubois",
  //     formation: "Esthétique Avancée",
  //     montant: 1000,
  //     datePaiement: null,
  //     dateEcheance: "2024-02-15",
  //     typePaiement: "Écheance 2/3",
  //     modePaiement: "Virement",
  //     statut: "En attente",
  //     reference: "VIR-2024-002",
  //     notes: "2ème échéance sur 3 - RIB envoyé"
  //   },
  //   {
  //     id: 3,
  //     client: "Jean Martin",
  //     formation: "Voyage Wellness",
  //     montant: 1800,
  //     datePaiement: "2024-01-10",
  //     dateEcheance: "2024-01-10",
  //     typePaiement: "Intégral",
  //     modePaiement: "CB",
  //     statut: "Payé",
  //     reference: "CB-2024-003",
  //     notes: "Paiement intégral par CB"
  //   },
  //   {
  //     id: 4,
  //     client: "Sophie Leclerc",
  //     formation: "Formation Premium",
  //     montant: 800,
  //     datePaiement: "2023-12-20",
  //     dateEcheance: "2023-12-20",
  //     typePaiement: "Acompte",
  //     modePaiement: "Virement",
  //     statut: "Payé",
  //     reference: "VIR-2024-004",
  //     notes: "Acompte par virement bancaire"
  //   },
  //   {
  //     id: 5,
  //     client: "Sophie Leclerc",
  //     formation: "Formation Premium",
  //     montant: 1200,
  //     datePaiement: null,
  //     dateEcheance: "2024-01-20",
  //     typePaiement: "Écheance 1/2",
  //     modePaiement: "PayPal",
  //     statut: "Retard",
  //     reference: "PAY-2024-005",
  //     notes: "1ère échéance PayPal en retard de 3 jours"
  //   },
  //   {
  //     id: 6,
  //     client: "Paul Moreau",
  //     formation: "Esthétique Basic",
  //     montant: 1500,
  //     datePaiement: null,
  //     dateEcheance: "2024-04-10",
  //     typePaiement: "Intégral",
  //     modePaiement: "Espèces",
  //     statut: "Programmé",
  //     reference: "ESP-2024-006",
  //     notes: "Paiement en espèces prévu le jour J"
  //   }
  // ];

  // Utiliser les fonctions standardisées depuis les constantes
  const getStatutColor = (statut: string) => getStatusColor(statut);
  const getStatutIcon = (statut: string) => getStatusIcon(statut);

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case "CB":
        return <CreditCard className="h-4 w-4 text-primary" />;
      case "Virement":
        return <Building2 className="h-4 w-4 text-primary" />;
      case "PayPal":
        return <Smartphone className="h-4 w-4 text-primary" />;
      case "Espèces":
        return <Banknote className="h-4 w-4 text-primary" />;
      default:
        return <Euro className="h-4 w-4 text-primary" />;
    }
  };

  // Fonction pour calculer le montant restant pour un client/formation
  const calculateRemainingAmount = (client: string, formation: string) => {
    const prix = getFormationPriceFromInscriptions(formation, client);
    const totalPaid = paiements
      .filter(p => p.client === client && p.formation === formation && p.statut === PAYMENT_STATUS.PAID)
      .reduce((sum, p) => sum + p.montant, 0);
    return roundToTwoDecimals(Math.max(0, prix - totalPaid));
  };

  // Fonction pour obtenir le total payé pour un client/formation
  const getTotalPaid = (client: string, formation: string) => {
    const total = paiements
      .filter(p => p.client === client && p.formation === formation && p.statut === PAYMENT_STATUS.PAID)
      .reduce((sum, p) => sum + p.montant, 0);
    return roundToTwoDecimals(total);
  };

  // Fonction pour obtenir le prix de la formation
  const getFormationPrice = (formation: string, clientName?: string) => {
    return getFormationPriceFromInscriptions(formation, clientName);
  };

  // Fonction pour générer des codes de référence simplifiés
  const generateReference = (typePaiement: string, modePaiement: string, paiementId: number) => {
    return generateSimpleReference('paiement', paiementId, { typePaiement, modePaiement });
  };

  // Fonction pour confirmer un paiement d'échéance programmée
  const confirmScheduledPayment = (paiementId: number) => {
    const updatedPaiements = paiements.map(p => {
      if (p.id === paiementId) {
        return {
          ...p,
          statut: PAYMENT_STATUS.PAID,
          datePaiement: new Date().toISOString().split('T')[0]
        };
      }
      return p;
    });
    setPaiements(updatedPaiements);
    localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
    
    // Synchroniser avec les clients
    const paiement = paiements.find(p => p.id === paiementId);
    if (paiement) {
      const [prenom, nom] = paiement.client.split(' - ')[0].split(' ');
      const clients = JSON.parse(localStorage.getItem('clients') || '[]');
      const updatedClients = clients.map((c: any) => {
        if (c.prenom === prenom && c.nom === nom) {
          const totalDepense = updatedPaiements
            .filter(p => p.client === paiement.client && p.statut === PAYMENT_STATUS.PAID)
            .reduce((sum, p) => sum + p.montant, 0);
          return {
            ...c,
            totalDepense,
            derniereActivite: new Date().toISOString().split('T')[0]
          };
        }
        return c;
      });
      localStorage.setItem('clients', JSON.stringify(updatedClients));
    }
  };

  const markAsUnpaid = (paiementId: number) => {
    const paiement = paiements.find(p => p.id === paiementId);
    if (!paiement) return;

    const today = new Date().toISOString().split('T')[0];
    let newStatus = PAYMENT_STATUS.PENDING;

    // Vérifier si le paiement doit être marqué comme "en retard"
    if (paiement.dateEcheance && paiement.dateEcheance < today) {
      newStatus = PAYMENT_STATUS.OVERDUE;
    }

    const updatedPaiements = paiements.map(p => {
      if (p.id === paiementId) {
        return {
          ...p,
          statut: newStatus,
          datePaiement: null
        };
      }
      return p;
    });
    setPaiements(updatedPaiements);
    localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
    
    // Synchroniser avec les clients
    const [prenom, nom] = paiement.client.split(' - ')[0].split(' ');
    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
    const updatedClients = clients.map((c: any) => {
      if (c.prenom === prenom && c.nom === nom) {
        const totalDepense = updatedPaiements
          .filter(p => p.client === paiement.client && p.statut === PAYMENT_STATUS.PAID)
          .reduce((sum, p) => sum + p.montant, 0);
        return {
          ...c,
          totalDepense,
          derniereActivite: new Date().toISOString().split('T')[0]
        };
      }
      return c;
    });
    localStorage.setItem('clients', JSON.stringify(updatedClients));
    
    // Synchroniser les inscriptions avec les paiements
    synchronizeInscriptionsWithPayments();
  };

  // Fonction pour vérifier et marquer les échéances en retard
  const checkOverduePayments = () => {
    const today = new Date().toISOString().split('T')[0];
    const updatedPaiements = paiements.map(p => {
      // Ne marquer comme en retard que si :
      // 1. Il y a une date d'échéance
      // 2. La date d'échéance est passée
      // 3. Le statut est "En attente" ou "Échéance programmée"
      // 4. Le paiement n'est PAS déjà confirmé comme payé
      if (p.dateEcheance && 
          p.dateEcheance < today && 
          (p.statut === PAYMENT_STATUS.PENDING || p.statut === PAYMENT_STATUS.SCHEDULED) &&
          p.statut !== PAYMENT_STATUS.PAID) {
        return {
          ...p,
          statut: PAYMENT_STATUS.OVERDUE
        };
      }
      return p;
    });
    
    // Vérifier s'il y a des changements
    const hasChanges = updatedPaiements.some((p, index) => p.statut !== paiements[index]?.statut);
    
    if (hasChanges) {
      setPaiements(updatedPaiements);
      localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
      
      // Synchroniser les inscriptions avec les paiements
      synchronizeInscriptionsWithPayments();
      
      console.log('Échéances en retard détectées et mises à jour');
    }
  };

  // Vérifier les échéances en retard au chargement et toutes les minutes
  useEffect(() => {
    checkOverduePayments();
    
    const interval = setInterval(checkOverduePayments, 60000); // Vérifier toutes les minutes
    
    return () => clearInterval(interval);
  }, [paiements.length]); // Se déclenche quand le nombre de paiements change

  // Fonction pour obtenir les dates de début et fin selon la période sélectionnée
  const getDateRangeFromPeriod = (period: string) => {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    switch (period) {
      case "thisMonth":
        return {
          start: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10),
          end: new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().slice(0, 10)
        };
      case "thisQuarter":
        const quarter = Math.floor(today.getMonth() / 3);
        const quarterStart = new Date(today.getFullYear(), quarter * 3, 1);
        const quarterEnd = new Date(today.getFullYear(), (quarter + 1) * 3, 0);
        return {
          start: quarterStart.toISOString().slice(0, 10),
          end: quarterEnd.toISOString().slice(0, 10)
        };
      case "thisYear":
        return {
          start: new Date(today.getFullYear(), 0, 1).toISOString().slice(0, 10),
          end: new Date(today.getFullYear(), 11, 31).toISOString().slice(0, 10)
        };
      case "custom":
        return customDateRange;
      default:
        return { start: "1900-01-01", end: "2100-12-31" };
    }
  };

  // Fonction pour filtrer les paiements selon tous les critères
  const getFilteredPaiements = () => {
    let filtered = paiements;

    // Filtre par recherche textuelle
    if (searchTerm) {
      filtered = filtered.filter(paiement =>
        paiement.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        paiement.formation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        paiement.modePaiement.toLowerCase().includes(searchTerm.toLowerCase()) ||
        paiement.statut.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtre par client
    if (selectedClientFilter !== "all") {
      filtered = filtered.filter(paiement => paiement.client === selectedClientFilter);
    }

    // Filtre par formation
    if (selectedFormationFilter !== "all") {
      filtered = filtered.filter(paiement => paiement.formation === selectedFormationFilter);
    }

    // Filtre par période
    if (selectedPeriodFilter !== "all") {
      const dateRange = getDateRangeFromPeriod(selectedPeriodFilter);
      filtered = filtered.filter(paiement => {
        const paiementDate = paiement.dateEcheance || paiement.datePaiement;
        if (!paiementDate) return false;
        return paiementDate >= dateRange.start && paiementDate <= dateRange.end;
      });
    }

    return filtered;
  };

  const filteredPaiements = getFilteredPaiements();

  // Fonction pour réinitialiser tous les filtres
  const resetFilters = () => {
    setSearchTerm("");
    setSelectedClientFilter("all");
    setSelectedFormationFilter("all");
    setSelectedPeriodFilter("all");
    setCustomDateRange({
      start: new Date().toISOString().slice(0, 10),
      end: new Date().toISOString().slice(0, 10)
    });
  };

  const totalEncaisse = paiements.filter(p => p.statut === PAYMENT_STATUS.PAID).reduce((acc, p) => acc + p.montant, 0);
  const totalEnAttente = paiements.filter(p => p.statut === PAYMENT_STATUS.PENDING || p.statut === PAYMENT_STATUS.SCHEDULED).reduce((acc, p) => acc + p.montant, 0);
  const totalRetard = paiements.filter(p => p.statut === PAYMENT_STATUS.OVERDUE).reduce((acc, p) => acc + p.montant, 0);
  
  // Compter les échéances en retard
  const echeancesEnRetard = paiements.filter(p => p.statut === PAYMENT_STATUS.OVERDUE).length;

  const paiementColumns = [
    {
      key: "client",
      label: "Client",
      sortable: true,
      render: (value: string, row: any) => (
        <div>
          <div className="font-medium">{value.split(' - ')[0]}</div>
          <div className="text-xs text-gray-500">{value.split(' - ')[1]}</div>
          <div className="text-sm text-muted-foreground">{row.formation}</div>
        </div>
      )
    },
    {
      key: "montant",
      label: "Montant",
      sortable: true,
      render: (value: number, row: any) => (
        <div className="text-right">
          <div className="font-bold">{formatAmount(value)} €</div>
          <div className="text-xs text-gray-500">{row.typePaiement}</div>
        </div>
      )
    },
    {
      key: "reste",
      label: "Reste à payer",
      sortable: false,
      render: (value: any, row: any) => {
        const reste = calculateRemainingAmount(row.client, row.formation);
        const totalPaye = getTotalPaid(row.client, row.formation);
        const prix = getFormationPrice(row.formation);
        
        return (
          <div className="text-right">
            <div className={`font-bold ${reste > 0 ? 'text-orange-600' : 'text-green-600'}`}>
              {formatAmount(reste)}€
            </div>
            <div className="text-xs text-gray-500">
              {formatAmount(totalPaye)}€ / {formatAmount(prix)}€
            </div>
          </div>
        );
      }
    },
    {
      key: "modePaiement",
      label: "Mode",
      render: (value: string) => (
        <div className="flex items-center gap-2">
          {getModeIcon(value)}
          <span className="text-sm">{value}</span>
        </div>
      )
    },
    {
      key: "statut",
      label: "Statut",
      sortable: true,
      render: (value: string, row: any) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
          {getStatutIcon(value)}
          <Badge className={getStatutColor(value)}>
            {value}
          </Badge>
          </div>
          {row.typePaiement.includes('Échéance') && (
            <Button 
              variant="outline" 
              size="sm"
              className="text-xs h-6"
              onClick={() => {
                const baseReference = row.reference.split('-ECH')[0];
                const relatedEcheances = paiements.filter(p => 
                  p.reference.startsWith(baseReference) && p.reference.includes('-ECH')
                );
                alert(`Échéances liées à ${baseReference}:\n${relatedEcheances.map(e => 
                  `${e.typePaiement}: ${formatAmount(e.montant)}€ - ${e.statut} - ${new Date(e.dateEcheance).toLocaleDateString('fr-FR')}`
                ).join('\n')}`);
              }}
            >
              Voir échéances
            </Button>
          )}
          {(row.typePaiement === "Acompte" || row.typePaiement === "Solde") && (
            <Button 
              variant="outline" 
              size="sm"
              className="text-xs h-6"
              onClick={() => {
                const baseReference = row.reference.split('-ACO')[0].split('-SOLDE')[0];
                const relatedPayments = paiements.filter(p => 
                  p.reference.startsWith(baseReference) && (p.reference.includes('-ACO') || p.reference.includes('-SOLDE'))
                );
                alert(`Paiements liés à ${baseReference}:\n${relatedPayments.map(p => 
                  `${p.typePaiement}: ${formatAmount(p.montant)}€ - ${p.statut} - ${new Date(p.dateEcheance).toLocaleDateString('fr-FR')}`
                ).join('\n')}`);
              }}
            >
              Voir liés
            </Button>
          )}
        </div>
      )
    },
    {
      key: "dates",
      label: "Dates",
      sortable: true,
      render: (value: any, row: any) => (
        <div className="text-sm">
          <div className="font-medium">Échéance: {new Date(row.dateEcheance).toLocaleDateString('fr-FR')}</div>
          {row.datePaiement && (
            <div className="text-green-600 text-xs">
              Payé: {new Date(row.datePaiement).toLocaleDateString('fr-FR')}
            </div>
          )}
        </div>
      )
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
      render: (value: any, row: any) => (
        <div className="flex gap-1">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setSelectedPaiement(row)}
            title="Voir les détails"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => { setEditPaiement(row); setIsEditOpen(true); }}
            title="Modifier"
          >
            <Edit className="h-4 w-4" />
          </Button>
          {(row.statut === "En attente" || row.statut === "En retard") && (
            <Button 
              size="sm" 
              className="bg-success hover:bg-success/90"
              onClick={() => {
                const updatedPaiement = {
                  ...row,
                  statut: "Payé",
                  datePaiement: new Date().toISOString().slice(0, 10)
                };
                const updatedPaiements = paiements.map(p => 
                  p.id === row.id ? updatedPaiement : p
                );
                setPaiements(updatedPaiements);
                localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
                
                // Synchroniser avec les clients
                const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
                const updatedClients = clientsData.map((c: any) => {
                  const clientParts = row.client.split(' - ')[0].split(' ');
                  const clientPrenom = clientParts[0];
                  const clientNom = clientParts.slice(1).join(' ');
                  
                  if (c.prenom === clientPrenom && c.nom === clientNom) {
                    const totalPaiementsClient = updatedPaiements
                      .filter(p => p.client === row.client && p.statut === "Payé")
                      .reduce((sum, p) => sum + p.montant, 0);
                    
                    return {
                      ...c,
                      totalDepense: totalPaiementsClient,
                      derniereActivite: new Date().toISOString().slice(0, 10)
                    };
                  }
                  return c;
                });
                localStorage.setItem('clients', JSON.stringify(updatedClients));
                
                // Synchroniser les inscriptions avec les paiements
                synchronizeInscriptionsWithPayments();
              }}
              title="Marquer comme payé"
            >
              <CheckCircle className="h-4 w-4" />
            </Button>
          )}
          {(row.statut === "Échéance programmée" || row.statut === "En retard") && (
            <Button 
              size="sm" 
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => confirmScheduledPayment(row.id)}
              title="Confirmer paiement"
            >
              <Calendar className="h-4 w-4" />
            </Button>
          )}
          {row.statut === "Payé" && (
            <Button 
              size="sm" 
              className="bg-orange-500 hover:bg-orange-600 text-white"
              onClick={() => markAsUnpaid(row.id)}
              title="Marquer comme non payé"
            >
              <XCircle className="h-4 w-4" />
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm"
            className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
            onClick={() => {
              setSelectedInvoicePayment(row);
              setShowSingleInvoice(true);
            }}
            title="Générer facture"
          >
            <FileText className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="text-destructive hover:text-destructive"
            onClick={() => { setEditPaiement(row); setIsDeleteOpen(true); }}
            title="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )
    }
  ];

  const typePaiementOptions = ["Acompte", "Échéance", "Intégral", "Solde"];

  // Gabarit pour l'import - basé sur le formulaire d'ajout
  const paiementTemplate = [
    {
      prenom: "Marie",
      nom: "Dubois",
      email: "marie.dubois@email.com",
      telephone: "06 12 34 56 78",
      adresse: "123 Rue de la Paix, 75001 Paris",
      formation: "Esthétique Avancée",
      montant: 500,
      datePaiement: "2024-01-15",
      dateEcheance: "2024-01-15",
      typePaiement: "Acompte",
      modePaiement: "CB",
      statut: "Payé",
      reference: "CB-2024-001",
      notes: "Acompte initial - Paiement par CB"
    }
  ];

  const requiredColumns = ["prenom", "nom", "email", "formation", "montant", "dateEcheance", "typePaiement", "modePaiement", "statut"];

  // Fonction pour télécharger le gabarit
  const downloadTemplate = () => {
    const csv = Papa.unparse(paiementTemplate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'gabarit_paiements.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Fonction pour gérer l'import de fichier
  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      
      if (file.name.endsWith('.csv')) {
        Papa.parse(content, {
          header: true,
          complete: (results) => {
            validateAndProcessData(results.data as any[]);
          },
          error: (error) => {
            setImportErrors([`Erreur CSV: ${error.message}`]);
          }
        });
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        try {
          const workbook = XLSX.read(content, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(worksheet);
          validateAndProcessData(data as any[]);
        } catch (error) {
          setImportErrors([`Erreur Excel: ${error}`]);
        }
      }
    };

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsBinaryString(file);
    }
  };

  // Fonction pour valider et traiter les données
  const validateAndProcessData = (data: any[]) => {
    const errors: string[] = [];
    const validData: any[] = [];

    // Vérifier les colonnes requises
    const firstRow = data[0];
    if (!firstRow) {
      errors.push("Fichier vide ou invalide");
      setImportErrors(errors);
      return;
    }

    const missingColumns = requiredColumns.filter(col => !(col in firstRow));
    if (missingColumns.length > 0) {
      errors.push(`Colonnes manquantes: ${missingColumns.join(', ')}`);
    }

    // Traiter chaque ligne
    data.forEach((row, index) => {
      const rowNumber = index + 1;
      
      // Validation de base
      if (!row.prenom || !row.nom || !row.formation || !row.montant) {
        errors.push(`Ligne ${rowNumber}: Prénom, nom, formation et montant requis`);
        return;
      }

      // Conversion des types
      const montant = parseFloat(row.montant);
      if (isNaN(montant) || montant < 0) {
        errors.push(`Ligne ${rowNumber}: Montant invalide`);
        return;
      }

      // Créer l'objet paiement
      const paiement = {
        id: Math.max(0, ...paiements.map(p => p.id)) + validData.length + 1,
        client: `${row.prenom} ${row.nom}`,
        formation: row.formation,
        montant: montant,
        datePaiement: row.datePaiement || null,
        dateEcheance: row.dateEcheance,
        typePaiement: row.typePaiement || "Acompte",
        modePaiement: row.modePaiement || "CB",
        statut: row.statut || "En attente",
        reference: row.reference || generateSimpleReference('import', validData.length + 1),
        notes: row.notes || ""
      };

      validData.push(paiement);
    });

    setImportedData(validData);
    setImportErrors(errors);
  };

  // Fonction pour confirmer l'import
  const confirmImport = () => {
    if (importedData.length > 0) {
      const newPaiements = [...paiements, ...importedData];
      setPaiements(newPaiements);
      // Sauvegarder dans localStorage
      localStorage.setItem('paiements', JSON.stringify(newPaiements));
      setImportedData([]);
      setImportErrors([]);
      setIsImportOpen(false);
      setIsConfirmImportOpen(false);
    }
  };

  // Fonction pour annuler l'import
  const cancelImport = () => {
    setImportedData([]);
    setImportErrors([]);
    setIsImportOpen(false);
    setIsConfirmImportOpen(false);
  };
  // Options de mode de paiement dynamiques basées sur la configuration
  const modePaiementOptions = getActiveModes();
  const statutOptions = PAYMENT_STATUS_OPTIONS;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Paiements</h1>
          <p className="text-muted-foreground">Suivez tous les paiements et échéances</p>
          {paiements.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600">Sauvegarde automatique activée</span>
            </div>
          )}
        </div>
        
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Aujourd'hui</p>
          <p className="text-lg font-semibold">
            {new Date().toLocaleDateString('fr-FR', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleTimeString('fr-FR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </p>
          {echeancesEnRetard > 0 && (
            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
              <p className="text-xs text-red-700 font-medium">
                ⚠️ {echeancesEnRetard} échéance{echeancesEnRetard > 1 ? 's' : ''} en retard
              </p>
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button onClick={downloadTemplate} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Gabarit
          </Button>
          <Button onClick={() => setIsImportOpen(true)} variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Importer
          </Button>
          <Button 
            onClick={() => {
              localStorage.setItem('paiements', JSON.stringify(paiements));
              alert('Données sauvegardées avec succès !');
            }} 
            variant="outline"
            className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Sauvegarder
          </Button>
          <Button 
            onClick={() => {
              if (confirm('Êtes-vous sûr de vouloir effacer tous les paiements ? Cette action est irréversible.')) {
                setPaiements([]);
                localStorage.removeItem('paiements');
                alert('Tous les paiements ont été effacés.');
              }
            }} 
            variant="outline"
            className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Effacer tout
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exporter
          </Button>
          <Button 
            variant="outline"
            className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
            onClick={() => setShowGlobalInvoiceSelection(true)}
          >
            <FileText className="h-4 w-4 mr-2" />
            Facture Globale
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary hover:bg-primary-dark shadow-glow">
                <Plus className="h-4 w-4 mr-2" />
                Nouveau Paiement
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
              <DialogHeader>
                <DialogTitle>Enregistrer un paiement</DialogTitle>
                <DialogDescription>
                  Saisissez les détails du paiement reçu
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 overflow-y-auto grid gap-4 py-4 pb-20">
                <div>
                  <Label htmlFor="client">Client</Label>
                  {!showNewClientForm ? (
                    <div className="space-y-2">
                      <select 
                        id="client" 
                        value={selectedClient} 
                        onChange={e => {
                          setSelectedClient(e.target.value);
                          calculatePaymentInfo(e.target.value, selectedFormation);
                        }}
                        className="w-full border rounded-md p-2"
                      >
                        <option value="">Sélectionnez un client</option>
                                              {clients.map(client => (
                        <option key={client.id} value={`${client.prenom} ${client.nom}`}>
                          {client.prenom} {client.nom} - {client.email} ({client.metier || "Non renseigné"})
                        </option>
                      ))}
                      </select>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowNewClientForm(true)}
                        className="w-full"
                      >
                        + Ajouter un nouveau client
                      </Button>
                </div>
                  ) : (
                    <div className="space-y-2 border p-3 rounded-md bg-muted/30">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label htmlFor="new-client-prenom">Prénom</Label>
                          <Input 
                            id="new-client-prenom" 
                            value={newClientName.split(' ')[0] || ""} 
                            onChange={e => {
                              const prenom = e.target.value;
                              const nom = newClientName.split(' ').slice(1).join(' ') || "";
                              setNewClientName(`${prenom} ${nom}`.trim());
                            }}
                            placeholder="Prénom"
                          />
                        </div>
                        <div>
                          <Label htmlFor="new-client-nom">Nom</Label>
                          <Input 
                            id="new-client-nom" 
                            value={newClientName.split(' ').slice(1).join(' ') || ""} 
                            onChange={e => {
                              const prenom = newClientName.split(' ')[0] || "";
                              const nom = e.target.value;
                              setNewClientName(`${prenom} ${nom}`.trim());
                            }}
                            placeholder="Nom"
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="new-client-email">Email</Label>
                        <Input 
                          id="new-client-email" 
                          value={newClientEmail} 
                          onChange={e => setNewClientEmail(e.target.value)}
                          placeholder="email@exemple.com"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-client-telephone">Téléphone</Label>
                        <Input 
                          id="new-client-telephone" 
                          value={newClientTelephone} 
                          onChange={e => setNewClientTelephone(e.target.value)}
                          placeholder="06 12 34 56 78"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-client-adresse">Adresse</Label>
                        <Textarea 
                          id="new-client-adresse" 
                          value={newClientAdresse} 
                          onChange={e => setNewClientAdresse(e.target.value)}
                          placeholder="Adresse complète"
                          rows={2}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            if (newClientName.trim() && newClientEmail.trim()) {
                              setSelectedClient(newClientName);
                              setShowNewClientForm(false);
                              // Ici on pourrait ajouter le client à la base de données
                              setNewClientName("");
                              setNewClientEmail("");
                              setNewClientTelephone("");
                              setNewClientAdresse("");
                            }
                          }}
                        >
                          Valider
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            setShowNewClientForm(false);
                            setNewClientName("");
                            setNewClientEmail("");
                            setNewClientTelephone("");
                            setNewClientAdresse("");
                          }}
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="formation">Formation</Label>
                  <select 
                    id="formation" 
                    value={selectedFormation} 
                    onChange={e => {
                      setSelectedFormation(e.target.value);
                      calculatePaymentInfo(selectedClient, e.target.value);
                    }}
                    className="w-full border rounded-md p-2"
                  >
                    <option value="">Sélectionnez une formation</option>
                    {formationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                {/* Affichage des informations de paiement */}
                {selectedClient && selectedFormation && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                    <h4 className="font-medium text-blue-900 flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Informations de paiement
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-blue-600 font-medium">Prix formation</div>
                        <div className="text-lg font-bold text-blue-900">{formationPrix}€</div>
                      </div>
                      <div className="text-center">
                        <div className="text-green-600 font-medium">Déjà payé</div>
                        <div className="text-lg font-bold text-green-700">{totalPaye}€</div>
                      </div>
                      <div className="text-center">
                        <div className="text-orange-600 font-medium">Reste à payer</div>
                        <div className="text-lg font-bold text-orange-700">{resteAPayer}€</div>
                      </div>
                    </div>
                    {resteAPayer > 0 && (
                      <div className="text-xs text-blue-700 bg-blue-100 p-2 rounded">
                        💡 <strong>Suggestion :</strong> Le montant suggéré pour ce paiement est de {resteAPayer}€
                      </div>
                    )}
                    
                                         {/* Vérification d'inscription */}
                     {selectedClient && selectedFormation && (
                       <div className="mt-3">
                         <div className="text-xs font-medium text-gray-600 mb-2">Statut d'inscription :</div>
                         {checkInscriptionExists(selectedClient, selectedFormation) ? (
                           <div className="text-xs bg-green-100 text-green-700 p-2 rounded border">
                             ✅ Inscription existante pour cette formation
                           </div>
                         ) : (
                           <div className="text-xs bg-orange-100 text-orange-700 p-2 rounded border">
                             ⚠️ Aucune inscription trouvée - Créez d'abord une inscription
                             <Button 
                               variant="outline" 
                               size="sm" 
                               className="ml-2 text-xs"
                               onClick={() => {
                                 // Rediriger vers la page Inscriptions avec les données pré-remplies
                                 const inscriptionData = {
                                   client: selectedClient,
                                   formation: selectedFormation,
                                   prix: formationPrix
                                 };
                                 localStorage.setItem('tempInscriptionData', JSON.stringify(inscriptionData));
                                 window.location.href = '/inscriptions';
                               }}
                             >
                               Créer inscription
                             </Button>
                           </div>
                         )}
                       </div>
                     )}
                     
                     {/* Historique des paiements pour ce client/formation */}
                     {totalPaye > 0 && (
                      <div className="mt-3">
                        <div className="text-xs font-medium text-gray-600 mb-2">Paiements précédents :</div>
                        <div className="space-y-1">
                          {paiements
                            .filter(p => p.client === selectedClient && p.formation === selectedFormation && p.statut === "Payé")
                            .map((paiement, index) => (
                              <div key={index} className="text-xs bg-white p-2 rounded border">
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-600">{paiement.datePaiement}</span>
                                  <span className="font-medium">{paiement.montant}€</span>
                                </div>
                                <div className="text-gray-500">{paiement.typePaiement} - {paiement.modePaiement}</div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="montant">Montant (€)</Label>
                    <div className="flex gap-2">
                      <Input 
                        id="montant" 
                        type="number" 
                        placeholder="Montant" 
                        onChange={() => recalculateEcheances()}
                      />
                      {resteAPayer > 0 && (
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const montantInput = document.getElementById('montant') as HTMLInputElement;
                            if (montantInput) {
                              montantInput.value = resteAPayer.toString();
                            }
                          }}
                          className="whitespace-nowrap"
                        >
                          Utiliser {resteAPayer}€
                        </Button>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="mode">Mode de paiement</Label>
                    <select id="mode" className="w-full border rounded-md p-2">
                      {modePaiementOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="acompte">Acompte (€) - Optionnel</Label>
                    <div className="flex gap-2">
                      <Input 
                        id="acompte" 
                        type="number" 
                        placeholder="Montant de l'acompte" 
                        onChange={() => recalculateEcheances()}
                      />
                      {formationPrix > 0 && (
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const acompteInput = document.getElementById('acompte') as HTMLInputElement;
                            if (acompteInput) {
                              // Suggérer 20% du prix de la formation comme acompte
                              const acompteSuggerer = Math.round(formationPrix * 0.2);
                              acompteInput.value = acompteSuggerer.toString();
                            }
                          }}
                          className="whitespace-nowrap"
                        >
                          Suggérer {Math.round(formationPrix * 0.2)}€
                        </Button>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="dateEcheance">Date échéance</Label>
                    <Input id="dateEcheance" type="date" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="type">Type de paiement</Label>
                    <select id="type" className="w-full border rounded-md p-2">
                      {typePaiementOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="reference">Référence</Label>
                    <Input id="reference" placeholder="Référence du paiement" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea id="notes" placeholder="Notes sur le paiement" />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="paiement-multi" checked={multi} onChange={e => {
                    setMulti(e.target.checked);
                    if (e.target.checked) {
                      // Calculer le montant restant (montant total - acompte)
                      const montantTotal = Number((document.getElementById('montant') as HTMLInputElement)?.value || 0);
                      const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
                      const montantRestant = montantTotal - acompte;
                      
                      const now = new Date();
                      const echeances = Array.from({ length: multiCount }).map((_, i) => {
                        const date = new Date(now);
                        date.setMonth(date.getMonth() + i);
                        return {
                          montant: Math.round((montantRestant / multiCount) * 100) / 100,
                          date: date.toISOString().slice(0, 10),
                          mode: multiMode
                        };
                      });
                      setMultiEcheances(echeances);
                    } else {
                      setMultiEcheances([]);
                    }
                  }} />
                  <label htmlFor="paiement-multi">Paiement en plusieurs fois</label>
              </div>
                {multi && (
                  <div className="space-y-2 border p-2 rounded-md bg-muted/30">
                    <div className="flex gap-2 items-center">
                      <span>Nombre d'échéances :</span>
                      <input type="number" min={2} max={6} value={multiCount} onChange={e => {
                        setMultiCount(Number(e.target.value));
                        // Re-générer les échéances si déjà coché
                        if (multi) {
                          const montantTotal = Number((document.getElementById('montant') as HTMLInputElement)?.value || 0);
                          const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
                          const montantRestant = montantTotal - acompte;
                          
                          const now = new Date();
                          const echeances = Array.from({ length: Number(e.target.value) }).map((_, i) => {
                            const date = new Date(now);
                            date.setMonth(date.getMonth() + i);
                            return {
                              montant: Math.round((montantRestant / Number(e.target.value)) * 100) / 100,
                              date: date.toISOString().slice(0, 10),
                              mode: multiMode
                            };
                          });
                          setMultiEcheances(echeances);
                        }
                      }} className="w-16" />
                      <span>Mode :</span>
                      <select value={multiMode} onChange={e => {
                        setMultiMode(e.target.value);
                        setMultiEcheances(multiEcheances.map(ech => ({ ...ech, mode: e.target.value })));
                      }}>
                        <option value="paypal">PayPal</option>
                        <option value="cb">Carte bancaire</option>
                      </select>
                    </div>
                    <div>
                      <strong>Échéances générées :</strong>
                      {(() => {
                        const montantTotal = Number((document.getElementById('montant') as HTMLInputElement)?.value || 0);
                        const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
                        const montantRestant = montantTotal - acompte;
                        return (
                          <div className="text-xs text-gray-600 mb-2">
                            💡 Montant total: {montantTotal}€ - Acompte: {acompte}€ = Reste: {montantRestant}€ ÷ {multiCount} échéances = {Math.round((montantRestant / multiCount) * 100) / 100}€ par échéance
                          </div>
                        );
                      })()}
                      <div className="max-h-48 overflow-y-auto">
                        <ul className="pl-4 space-y-2">
                          {multiEcheances.map((ech, idx) => (
                            <li key={idx} className="flex gap-2 items-center text-sm">
                              <span className="font-medium">#{idx + 1} :</span>
                              <input type="number" value={ech.montant} min={1} step={1} onChange={e => {
                                const val = Number(e.target.value);
                                setMultiEcheances(arr => arr.map((item, i) => i === idx ? { ...item, montant: val } : item));
                              }} className="w-16 text-sm" /> €
                              <input type="date" value={ech.date} onChange={e => {
                                setMultiEcheances(arr => arr.map((item, i) => i === idx ? { ...item, date: e.target.value } : item));
                              }} className="text-sm" />
                              <select value={ech.mode} onChange={e => {
                                setMultiEcheances(arr => arr.map((item, i) => i === idx ? { ...item, mode: e.target.value } : item));
                              }} className="text-sm">
                                <option value="paypal">PayPal</option>
                                <option value="cb">Carte bancaire</option>
                              </select>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end space-x-4 pt-4 border-t bg-background sticky bottom-0">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={() => {
                  // Récupère les valeurs des champs du formulaire d'ajout
                  const client = selectedClient || "";
                  const formation = selectedFormation || "";
                  
                  // Vérifier si une inscription existe
                  if (!checkInscriptionExists(client, formation)) {
                    alert("⚠️ Attention : Aucune inscription trouvée pour ce client et cette formation.\n\nVeuillez d'abord créer une inscription dans la page 'Inscriptions' avant d'enregistrer un paiement.");
                    return;
                  }
                  const montant = Number((document.getElementById('montant') as HTMLInputElement)?.value || 0);
                  const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
                  const modePaiement = (document.getElementById('mode') as HTMLSelectElement)?.value || "";
                  const typePaiement = (document.getElementById('type') as HTMLSelectElement)?.value || "";
                  const reference = (document.getElementById('reference') as HTMLInputElement)?.value || "";
                  let nextId = Math.max(0, ...paiements.map(p => p.id)) + 1;
                  const dateEcheance = (document.getElementById('dateEcheance') as HTMLInputElement)?.value || "";
                  const datePaiement = (document.getElementById('datePaiement') as HTMLInputElement)?.value || null;
                  const notes = (document.getElementById('notes') as HTMLTextAreaElement)?.value || "";
                  
                  let newPaiements = [...paiements];
                  
                  // Créer automatiquement un paiement d'acompte si un acompte est saisi
                  if (acompte > 0) {
                    const acomptePaiement = {
                      id: nextId,
                      client,
                      formation,
                      montant: acompte,
                      modePaiement,
                      typePaiement: "Acompte",
                      reference: generateReference("Acompte", modePaiement, nextId),
                      dateEcheance: new Date().toISOString().slice(0, 10), // Échéance immédiate
                      datePaiement: null, // À l'utilisateur de marquer comme payé
                      statut: PAYMENT_STATUS.PENDING,
                      notes: `${notes} - Acompte`
                    };
                    newPaiements.push(acomptePaiement);
                    nextId++;
                  }
                  
                  if (multi && multiEcheances.length > 0) {
                    // Créer les échéances de paiement en plusieurs fois
                    multiEcheances.forEach((echeance, index) => {
                      const echeancePaiement = {
                        id: nextId + index,
                        client,
                        formation,
                        montant: echeance.montant,
                        modePaiement: echeance.mode === 'paypal' ? 'PayPal' : 'CB',
                        typePaiement: `Échéance ${index + 1}/${multiEcheances.length}`,
                        reference: generateReference("Écheance", echeance.mode === 'paypal' ? 'PayPal' : 'CB', nextId + index),
                        dateEcheance: echeance.date,
                        datePaiement: null,
                        statut: PAYMENT_STATUS.SCHEDULED,
                        notes: `${notes} - Échéance ${index + 1}/${multiEcheances.length}`
                      };
                      newPaiements.push(echeancePaiement);
                    });
                  } else {
                    // Paiement principal (sans acompte ou avec acompte déjà déduit)
                    const montantPrincipal = acompte > 0 ? montant - acompte : montant;
                    if (montantPrincipal > 0) {
                      const newPaiement = {
                        id: nextId,
                        client,
                        formation,
                        montant: montantPrincipal,
                        modePaiement,
                        typePaiement: acompte > 0 ? "Solde" : typePaiement,
                        reference: acompte > 0 ? generateReference("Solde", modePaiement, nextId) : generateReference(typePaiement, modePaiement, nextId),
                        dateEcheance,
                        datePaiement,
                        statut: PAYMENT_STATUS.PENDING,
                        notes: acompte > 0 ? `${notes} - Solde` : notes
                      };
                      newPaiements.push(newPaiement);
                    }
                  }
                  
                  setPaiements(newPaiements);
                  localStorage.setItem('paiements', JSON.stringify(newPaiements));
                  
                  // Synchroniser avec les clients - mettre à jour totalDepense
                  if (client && formation) {
                    const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
                    const updatedClients = clientsData.map((c: any) => {
                      // Extraire le nom et prénom du client depuis le format "Prénom Nom - email"
                      const clientParts = client.split(' - ')[0].split(' ');
                      const clientPrenom = clientParts[0];
                      const clientNom = clientParts.slice(1).join(' ');
                      
                      if (c.prenom === clientPrenom && c.nom === clientNom) {
                        // Calculer le total des paiements payés pour ce client
                        const totalPaiementsClient = newPaiements
                          .filter(p => p.client === client && p.statut === PAYMENT_STATUS.PAID)
                          .reduce((sum, p) => sum + p.montant, 0);
                        
                        // Mettre à jour totalDepense et ajouter la formation si pas déjà présente
                        const formationsClient = c.formations || [];
                        if (!formationsClient.includes(formation)) {
                          formationsClient.push(formation);
                        }
                        
                        return {
                          ...c,
                          totalDepense: totalPaiementsClient,
                          formations: formationsClient,
                          derniereActivite: new Date().toISOString().slice(0, 10)
                        };
                      }
                      return c;
                    });
                    localStorage.setItem('clients', JSON.stringify(updatedClients));
                  }
                  
                  // Reset form
                  setSelectedClient("");
                  setSelectedFormation("");
                  setShowNewClientForm(false);
                  setNewClientName("");
                  setNewClientEmail("");
                  setNewClientTelephone("");
                  setNewClientAdresse("");
                  setMulti(false);
                  setMultiEcheances([]);
                  setIsDialogOpen(false);
                }}>Enregistrer</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>



      {/* Section des filtres */}
      <div className="bg-white border rounded-lg p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Filtres</h3>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              {showFilters ? "Masquer" : "Afficher"} les filtres
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={resetFilters}
              className="text-red-600 hover:text-red-700"
            >
              Réinitialiser
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Filtre par client */}
            <div>
              <Label htmlFor="client-filter" className="text-sm font-medium text-gray-700">
                Client
              </Label>
              <Select value={selectedClientFilter} onValueChange={setSelectedClientFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Tous les clients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les clients</SelectItem>
                  {clientOptions.map(client => (
                    <SelectItem key={client} value={client}>
                      {client}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtre par formation */}
            <div>
              <Label htmlFor="formation-filter" className="text-sm font-medium text-gray-700">
                Formation
              </Label>
              <Select value={selectedFormationFilter} onValueChange={setSelectedFormationFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Toutes les formations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les formations</SelectItem>
                  {formationOptions.map(formation => (
                    <SelectItem key={formation} value={formation}>
                      {formation}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtre par période */}
            <div>
              <Label htmlFor="period-filter" className="text-sm font-medium text-gray-700">
                Période
              </Label>
              <Select value={selectedPeriodFilter} onValueChange={setSelectedPeriodFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Toutes les périodes" />
                </SelectTrigger>
                <SelectContent>
                  {periodOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtre par recherche textuelle */}
            <div>
              <Label htmlFor="search-filter" className="text-sm font-medium text-gray-700">
                Recherche
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="search-filter"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        )}

        {/* Période personnalisée */}
        {showFilters && selectedPeriodFilter === "custom" && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date-start" className="text-sm font-medium text-gray-700">
                Date de début
              </Label>
              <Input
                id="date-start"
                type="date"
                value={customDateRange.start}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="date-end" className="text-sm font-medium text-gray-700">
                Date de fin
              </Label>
              <Input
                id="date-end"
                type="date"
                value={customDateRange.end}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
              />
            </div>
          </div>
        )}

        {/* Résumé des filtres actifs */}
        {(selectedClientFilter !== "all" || selectedFormationFilter !== "all" || selectedPeriodFilter !== "all" || searchTerm) && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Info className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Filtres actifs :</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedClientFilter !== "all" && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  Client: {selectedClientFilter}
                </Badge>
              )}
              {selectedFormationFilter !== "all" && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  Formation: {selectedFormationFilter}
                </Badge>
              )}
              {selectedPeriodFilter !== "all" && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  Période: {periodOptions.find(p => p.value === selectedPeriodFilter)?.label}
                </Badge>
              )}
              {searchTerm && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  Recherche: "{searchTerm}"
                </Badge>
              )}
            </div>
            <div className="mt-2 text-sm text-blue-600">
              {filteredPaiements.length} paiement{filteredPaiements.length > 1 ? 's' : ''} trouvé{filteredPaiements.length > 1 ? 's' : ''} sur {paiements.length} total
            </div>
          </div>
        )}
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total encaissé</p>
                <p className="text-2xl font-bold text-success">{totalEncaisse.toLocaleString()} €</p>
              </div>
              <CheckCircle className="h-8 w-8 text-success/60" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En attente</p>
                <p className="text-2xl font-bold text-warning">{totalEnAttente.toLocaleString()} €</p>
              </div>
              <Clock className="h-8 w-8 text-warning/60" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En retard</p>
                <p className="text-2xl font-bold text-destructive">{totalRetard.toLocaleString()} €</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-destructive/60" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total prévu</p>
                <p className="text-2xl font-bold text-primary">
                  {(totalEncaisse + totalEnAttente + totalRetard).toLocaleString()} €
                </p>
              </div>
              <Euro className="h-8 w-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Views Toggle */}
      <Tabs defaultValue="cards" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[300px]">
          <TabsTrigger value="cards" className="flex items-center gap-2">
            <Grid className="h-4 w-4" />
            Vue cartes
          </TabsTrigger>
          <TabsTrigger value="table" className="flex items-center gap-2">
            <TableIcon className="h-4 w-4" />
            Vue tableau
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="cards" className="space-y-6">
          {/* Payments List */}
          <div className="space-y-4">
            {filteredPaiements.map((paiement) => (
              <Card key={paiement.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        {getStatutIcon(paiement.statut)}
                        <div>
                          <h3 className="text-lg font-semibold">{paiement.client}</h3>
                          <p className="text-sm text-muted-foreground">{paiement.formation}</p>
                        </div>
                        <Badge className={getStatutColor(paiement.statut)}>
                          {paiement.statut}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div className="flex items-center">
                          <Euro className="h-4 w-4 mr-2 text-primary" />
                          <span className="font-semibold">{paiement.montant.toLocaleString()} €</span>
                        </div>
                        <div className="flex items-center">
                          {getModeIcon(paiement.modePaiement)}
                          <span className="ml-2">{paiement.modePaiement}</span>
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-primary" />
                          <span className={new Date(paiement.dateEcheance) < new Date() && paiement.statut === "En attente" ? "text-red-600 font-semibold" : ""}>
                            Échéance: {new Date(paiement.dateEcheance).toLocaleDateString('fr-FR')}
                            {new Date(paiement.dateEcheance) < new Date() && paiement.statut === "En attente" && " ⚠️ En retard"}
                          </span>
                        </div>
                        <div className="text-xs">
                          <span className="text-muted-foreground">Réf: </span>
                          <span className="font-mono">{paiement.reference}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">{paiement.typePaiement}</Badge>
                        {paiement.typePaiement.includes('Échéance') && (
                          <Badge variant="outline" className="text-blue-600 border-blue-600">
                            📅 Paiement échelonné
                          </Badge>
                        )}
                        {paiement.typePaiement === "Acompte" && (
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            💰 Acompte
                          </Badge>
                        )}
                        {paiement.typePaiement === "Solde" && (
                          <Badge variant="outline" className="text-orange-600 border-orange-600">
                            💳 Solde
                          </Badge>
                        )}
                        {paiement.datePaiement && (
                          <Badge variant="outline" className="text-success border-success">
                            Payé le {new Date(paiement.datePaiement).toLocaleDateString('fr-FR')}
                          </Badge>
                        )}
                        {paiement.typePaiement.includes('Échéance') && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              const baseReference = paiement.reference.split('-ECH')[0];
                              const relatedEcheances = paiements.filter(p => 
                                p.reference.startsWith(baseReference) && p.reference.includes('-ECH')
                              );
                              alert(`Échéances liées à ${baseReference}:\n${relatedEcheances.map(e => 
                                `${e.typePaiement}: ${e.montant}€ - ${e.statut} - ${new Date(e.dateEcheance).toLocaleDateString('fr-FR')}`
                              ).join('\n')}`);
                            }}
                            className="text-xs"
                          >
                            Voir toutes les échéances
                          </Button>
                        )}
                        {(paiement.typePaiement === "Acompte" || paiement.typePaiement === "Solde") && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              const baseReference = paiement.reference.split('-ACO')[0].split('-SOLDE')[0];
                              const relatedPayments = paiements.filter(p => 
                                p.reference.startsWith(baseReference) && (p.reference.includes('-ACO') || p.reference.includes('-SOLDE'))
                              );
                              alert(`Paiements liés à ${baseReference}:\n${relatedPayments.map(p => 
                                `${p.typePaiement}: ${p.montant}€ - ${p.statut} - ${new Date(p.dateEcheance).toLocaleDateString('fr-FR')}`
                              ).join('\n')}`);
                            }}
                            className="text-xs"
                          >
                            Voir paiements liés
                          </Button>
                        )}
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedPaiement(paiement)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => { setEditPaiement(paiement); setIsEditOpen(true); }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => { setEditPaiement(paiement); setIsDeleteOpen(true); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {(paiement.statut === "En attente" || paiement.statut === "En retard") && (
                        <Button 
                          size="sm" 
                          className="bg-success hover:bg-success/90"
                          onClick={() => {
                            const updatedPaiement = {
                              ...paiement,
                              statut: PAYMENT_STATUS.PAID,
                              datePaiement: new Date().toISOString().slice(0, 10)
                            };
                            const updatedPaiements = paiements.map(p => 
                              p.id === paiement.id ? updatedPaiement : p
                            );
                            setPaiements(updatedPaiements);
                            localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
                            
                            // Synchroniser avec les clients - mettre à jour totalDepense
                            const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
                            const updatedClients = clientsData.map((c: any) => {
                              // Extraire le nom et prénom du client depuis le format "Prénom Nom - email"
                              const clientParts = paiement.client.split(' - ')[0].split(' ');
                              const clientPrenom = clientParts[0];
                              const clientNom = clientParts.slice(1).join(' ');
                              
                              if (c.prenom === clientPrenom && c.nom === clientNom) {
                                // Calculer le total des paiements payés pour ce client
                                const totalPaiementsClient = updatedPaiements
                                  .filter(p => p.client === paiement.client && p.statut === PAYMENT_STATUS.PAID)
                                  .reduce((sum, p) => sum + p.montant, 0);
                                
                                return {
                                  ...c,
                                  totalDepense: totalPaiementsClient,
                                  derniereActivite: new Date().toISOString().slice(0, 10)
                                };
                              }
                              return c;
                            });
                            localStorage.setItem('clients', JSON.stringify(updatedClients));
                          }}
                        >
                          Marquer payé
                        </Button>
                      )}
                      
                      {(paiement.statut === PAYMENT_STATUS.SCHEDULED || paiement.statut === PAYMENT_STATUS.OVERDUE) && (
                        <Button 
                          size="sm" 
                          className="bg-blue-500 hover:bg-blue-600 text-white"
                          onClick={() => confirmScheduledPayment(paiement.id)}
                        >
                          Confirmer paiement
                        </Button>
                      )}
                      
                      {paiement.statut === "Payé" && (
                        <Button 
                          size="sm" 
                          className="bg-orange-500 hover:bg-orange-600 text-white"
                          onClick={() => markAsUnpaid(paiement.id)}
                        >
                          Marquer non payé
                        </Button>
                      )}
                      
                      {/* Boutons de facture */}
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                        onClick={() => {
                          setSelectedInvoicePayment(paiement);
                          setShowSingleInvoice(true);
                        }}
                        title="Générer facture"
                      >
                        <FileText className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {paiement.notes && (
                    <div className="mt-4 p-3 bg-secondary/50 rounded-lg">
                      <p className="text-sm text-muted-foreground">{paiement.notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="table">
          <DataTable
            data={filteredPaiements}
            columns={paiementColumns}
            searchPlaceholder="Rechercher un paiement..."
            onView={setSelectedPaiement}
            onEdit={(paiement) => console.log("Edit paiement:", paiement)}
            onDelete={(paiement) => console.log("Delete paiement:", paiement)}
          />
        </TabsContent>
      </Tabs>

      {/* Payment Details Modal */}
      {selectedPaiement && (
        <Dialog open={!!selectedPaiement} onOpenChange={() => setSelectedPaiement(null)}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>
                Détails du paiement - {selectedPaiement.reference}
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto space-y-6">
              {/* En-tête avec informations de l'entreprise */}
              <div className="border-b pb-4">
                <CompanyInfo 
                  variant="document" 
                  showLogo={true} 
                  showAddress={false} 
                  showContact={false}
                  className="mb-4"
                />
              </div>

              {/* En-tête avec informations principales */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
                <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedPaiement.formation}</h2>
                    <p className="text-gray-600">{selectedPaiement.client}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">{selectedPaiement.montant.toLocaleString()} €</div>
                    <Badge className={getStatutColor(selectedPaiement.statut)}>
                      {selectedPaiement.statut}
                    </Badge>
                </div>
                </div>
              </div>

              {/* Informations de paiement détaillées */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                <div>
                    <h3 className="font-semibold mb-3 text-gray-900">Informations de paiement</h3>
                    <div className="bg-white border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Type de paiement:</span>
                        <Badge variant="outline">{selectedPaiement.typePaiement}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Mode de paiement:</span>
                        <div className="flex items-center gap-2">
                          {getModeIcon(selectedPaiement.modePaiement)}
                          <span>{selectedPaiement.modePaiement}</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Référence:</span>
                        <span className="font-mono text-sm">{selectedPaiement.reference}</span>
                  </div>
                </div>
              </div>
              
              <div>
                    <h3 className="font-semibold mb-3 text-gray-900">Dates</h3>
                    <div className="bg-white border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Date d'échéance:</span>
                        <span className="font-medium">{new Date(selectedPaiement.dateEcheance).toLocaleDateString('fr-FR')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Date de paiement:</span>
                        <span className={selectedPaiement.datePaiement ? "font-medium text-green-600" : "text-gray-400"}>
                          {selectedPaiement.datePaiement ? new Date(selectedPaiement.datePaiement).toLocaleDateString('fr-FR') : "Non payé"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-3 text-gray-900">Situation financière</h3>
                    <div className="bg-white border rounded-lg p-4 space-y-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">{formatAmount(getFormationPrice(selectedPaiement.formation, selectedPaiement.client))}€</div>
                        <div className="text-sm text-gray-600">Prix total de la formation</div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Total payé:</span>
                        <div className="text-right">
                          <div className="font-bold text-green-600">{formatAmount(getTotalPaid(selectedPaiement.client, selectedPaiement.formation))}€</div>
                          <div className="text-xs text-gray-500">
                            {paiements.filter(p => p.client === selectedPaiement.client && p.formation === selectedPaiement.formation && p.statut === "Payé").length} paiements
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Reste à payer:</span>
                        <div className="text-right">
                          <div className={`font-bold ${calculateRemainingAmount(selectedPaiement.client, selectedPaiement.formation) > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                            {formatAmount(calculateRemainingAmount(selectedPaiement.client, selectedPaiement.formation))}€
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Paiements liés */}
                  {(selectedPaiement.typePaiement.includes('Échéance') || selectedPaiement.typePaiement === "Acompte" || selectedPaiement.typePaiement === "Solde") && (
                    <div>
                      <h3 className="font-semibold mb-3 text-gray-900">Paiements liés</h3>
                      <div className="bg-white border rounded-lg p-4">
                        {(() => {
                          let relatedPayments: any[] = [];
                          if (selectedPaiement.typePaiement.includes('Échéance')) {
                            const baseReference = selectedPaiement.reference.split('-ECH')[0];
                            relatedPayments = paiements.filter(p => 
                              p.reference.startsWith(baseReference) && p.reference.includes('-ECH')
                            );
                          } else if (selectedPaiement.typePaiement === "Acompte" || selectedPaiement.typePaiement === "Solde") {
                            const baseReference = selectedPaiement.reference.split('-ACO')[0].split('-SOLDE')[0];
                            relatedPayments = paiements.filter(p => 
                              p.reference.startsWith(baseReference) && (p.reference.includes('-ACO') || p.reference.includes('-SOLDE'))
                            );
                          }
                          
                          return (
                            <div className="space-y-2">
                              {relatedPayments.map((p, index) => (
                                <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                                  <div>
                                    <div className="font-medium text-sm">{p.typePaiement}</div>
                                    <div className="text-xs text-gray-500">{new Date(p.dateEcheance).toLocaleDateString('fr-FR')}</div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-bold">{formatAmount(p.montant)}€</div>
                                    <Badge className={getStatutColor(p.statut)}>
                                      {p.statut}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {selectedPaiement.notes && (
                <div>
                  <h3 className="font-semibold mb-3">Notes</h3>
                  <div className="bg-secondary/50 p-3 rounded-lg text-sm">
                    {selectedPaiement.notes}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog édition (pré-rempli) */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Modifier le paiement</DialogTitle>
          </DialogHeader>
          {editPaiement && (
            <div className="flex-1 overflow-y-auto grid gap-4 py-4 pb-20">
              <div>
                <Label htmlFor="edit-client">Client</Label>
                <select id="edit-client" value={editPaiement.client} onChange={e => setEditPaiement({ ...editPaiement, client: e.target.value })} className="w-full border rounded-md p-2">
                  {clientOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-formation">Formation</Label>
                <select id="edit-formation" value={editPaiement.formation} onChange={e => setEditPaiement({ ...editPaiement, formation: e.target.value })} className="w-full border rounded-md p-2">
                  {formationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-montant">Montant (€)</Label>
                <Input id="edit-montant" type="number" value={editPaiement.montant} onChange={e => setEditPaiement({ ...editPaiement, montant: Number(e.target.value) })} />
              </div>
              <div>
                <Label htmlFor="edit-mode">Mode de paiement</Label>
                <select id="edit-mode" value={editPaiement.modePaiement} onChange={e => setEditPaiement({ ...editPaiement, modePaiement: e.target.value })} className="w-full border rounded-md p-2">
                  {modePaiementOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-type">Type de paiement</Label>
                <select id="edit-type" value={editPaiement.typePaiement} onChange={e => setEditPaiement({ ...editPaiement, typePaiement: e.target.value })} className="w-full border rounded-md p-2">
                  {typePaiementOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-statut">Statut</Label>
                <select id="edit-statut" value={editPaiement.statut} onChange={e => setEditPaiement({ ...editPaiement, statut: e.target.value })} className="w-full border rounded-md p-2">
                  {statutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-reference">Référence</Label>
                <Input id="edit-reference" value={editPaiement.reference} onChange={e => setEditPaiement({ ...editPaiement, reference: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="edit-dateEcheance">Date échéance</Label>
                <Input id="edit-dateEcheance" type="date" value={editPaiement.dateEcheance} onChange={e => setEditPaiement({ ...editPaiement, dateEcheance: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="edit-datePaiement">Date paiement</Label>
                <Input id="edit-datePaiement" type="date" value={editPaiement.datePaiement || ""} onChange={e => setEditPaiement({ ...editPaiement, datePaiement: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea id="edit-notes" value={editPaiement.notes} onChange={e => setEditPaiement({ ...editPaiement, notes: e.target.value })} />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-4 border-t bg-background sticky bottom-0">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const updatedPaiements = paiements.map(p => p.id === editPaiement.id ? editPaiement : p);
              setPaiements(updatedPaiements);
              // Sauvegarder dans localStorage
              localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
              setIsEditOpen(false);
              setEditPaiement(null);
            }}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog suppression */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Supprimer le paiement</DialogTitle>
          </DialogHeader>
          <div>Voulez-vous vraiment supprimer ce paiement ?</div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => {
              const updatedPaiements = paiements.filter(p => p.id !== editPaiement.id);
              setPaiements(updatedPaiements);
              // Sauvegarder dans localStorage
              localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
              setIsDeleteOpen(false);
              setEditPaiement(null);
            }}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Import */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Import de paiements</DialogTitle>
            <DialogDescription>
              Importez des paiements depuis un fichier CSV ou Excel.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto flex flex-col gap-4 pb-20">
            {/* Zone de téléchargement du gabarit */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">Télécharger le gabarit</h4>
                  <p className="text-sm text-blue-700">Utilisez ce modèle pour préparer vos données</p>
                </div>
                <Button onClick={downloadTemplate} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Gabarit CSV
                </Button>
              </div>
            </div>

            {/* Zone de sélection de fichier */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Glissez-déposez votre fichier ici ou cliquez pour sélectionner
              </p>
              <p className="text-xs text-gray-500 mb-4">
                Formats acceptés: CSV, Excel (.xlsx, .xls)
              </p>
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileImport}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            {/* Résumé des données importées */}
            {importedData.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center text-green-600 text-sm mb-2">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {importedData.length} paiements prêts à être importés
                </div>
                <div className="text-xs text-green-600">
                  Colonnes détectées: {Object.keys(importedData[0]).join(', ')}
                </div>
                {/* Aperçu des données */}
                <div className="mt-3">
                  <p className="text-xs font-medium text-green-700 mb-2">Aperçu des données :</p>
                  <div className="max-h-32 overflow-y-auto">
                    {importedData.slice(0, 3).map((paiement, index) => (
                      <div key={index} className="text-xs text-green-600 bg-green-100 p-2 rounded mb-1">
                        {paiement.client} - {paiement.formation} - {paiement.montant}€
                      </div>
                    ))}
                    {importedData.length > 3 && (
                      <div className="text-xs text-green-600 italic">
                        ... et {importedData.length - 3} autres paiements
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Affichage des erreurs */}
            {importErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center text-red-600 text-sm mb-2">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  {importErrors.length} erreur(s) détectée(s)
                </div>
                <div className="max-h-32 overflow-y-auto">
                  {importErrors.map((error, index) => (
                    <div key={index} className="text-xs text-red-600 mb-1">
                      • {error}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Boutons d'action */}
            <div className="flex justify-end gap-2 pt-4 border-t bg-background sticky bottom-0">
              <Button variant="outline" onClick={cancelImport}>
                Annuler
              </Button>
              <Button
                onClick={confirmImport}
                disabled={importedData.length === 0 || importErrors.length > 0}
                className={importedData.length > 0 ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {importedData.length === 0 ? "Importer" : `Confirmer l'import (${importedData.length} paiements)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Facture Individuelle */}
      {showSingleInvoice && selectedInvoicePayment && (
        <Dialog open={showSingleInvoice} onOpenChange={setShowSingleInvoice}>
          <DialogContent className="sm:max-w-[90vw] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Facture - {selectedInvoicePayment.reference}</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto">
              <SinglePaymentInvoice 
                payment={selectedInvoicePayment}
                onClose={() => setShowSingleInvoice(false)}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Sélection Facture Globale */}
      {showGlobalInvoiceSelection && (
        <Dialog open={showGlobalInvoiceSelection} onOpenChange={setShowGlobalInvoiceSelection}>
          <DialogContent className="sm:max-w-[90vw] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Facture Globale</DialogTitle>
              <DialogDescription>
                Sélectionnez un client et une formation pour générer une facture globale
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto space-y-4 pb-20">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="global-client">Client</Label>
                  <select 
                    id="global-client" 
                    value={selectedInvoiceClient} 
                    onChange={e => setSelectedInvoiceClient(e.target.value)}
                    className="w-full border rounded-md p-2"
                  >
                    <option value="">Sélectionnez un client</option>
                    {clients.map(client => (
                      <option key={client.id} value={`${client.prenom} ${client.nom}`}>
                        {client.prenom} {client.nom} - {client.email} ({client.metier || "Non renseigné"})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="global-formation">Formation</Label>
                  <select 
                    id="global-formation" 
                    value={selectedInvoiceFormation} 
                    onChange={e => setSelectedInvoiceFormation(e.target.value)}
                    className="w-full border rounded-md p-2"
                  >
                    <option value="">Sélectionnez une formation</option>
                    {formations.map(formation => (
                      <option key={formation.id} value={formation.nom}>
                        {formation.nom}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              {selectedInvoiceClient && selectedInvoiceFormation && (
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h4 className="font-medium mb-2">Aperçu de la facture</h4>
                  <p><strong>Client :</strong> {selectedInvoiceClient}</p>
                  <p><strong>Formation :</strong> {selectedInvoiceFormation}</p>
                  <p><strong>Paiements inclus :</strong> {paiements.filter(p => p.client === selectedInvoiceClient && p.formation === selectedInvoiceFormation).length}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t bg-background sticky bottom-0">
                <Button variant="outline" onClick={() => setShowGlobalInvoiceSelection(false)}>
                  Annuler
                </Button>
                <Button
                  onClick={() => {
                    if (selectedInvoiceClient && selectedInvoiceFormation) {
                      // Fermer la modale de sélection et ouvrir la facture
                      setShowGlobalInvoiceSelection(false);
                      setShowGlobalInvoice(true);
                    }
                  }}
                  disabled={!selectedInvoiceClient || !selectedInvoiceFormation}
                >
                  Générer Facture
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Facture Globale */}
      {showGlobalInvoice && (
        <Dialog open={showGlobalInvoice} onOpenChange={setShowGlobalInvoice}>
          <DialogContent className="sm:max-w-[90vw] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Facture Globale - {selectedInvoiceClient} - {selectedInvoiceFormation}</DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto">
              <GlobalClientInvoice 
                clientName={selectedInvoiceClient}
                formationName={selectedInvoiceFormation}
                onClose={() => {
                  setShowGlobalInvoice(false);
                  setSelectedInvoiceClient('');
                  setSelectedInvoiceFormation('');
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Paiements;