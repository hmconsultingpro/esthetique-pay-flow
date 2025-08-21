import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DataTable } from "@/components/ui/data-table";
import { 
  Eye, 
  Download, 
  Filter, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Euro, 
  Users, 
  Calendar,
  UserCheck,
  Phone,
  Mail,
  FileText,
  Printer,
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  BarChart3,
  PieChart,
  CreditCard,
  Building2,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  Settings,
  Search,
  Table as TableIcon,
  Grid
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
  Cell
} from "recharts";
import { useAppConfig } from "@/hooks/useAppConfig";
import { calculateInscriptionStats } from "@/lib/utils";

// Types
interface Paiement {
  id: number;
  client: string;
  formation: string;
  montant: number;
  datePaiement: string | null;
  dateEcheance: string;
  typePaiement: string;
  modePaiement: string;
  statut: string;
  reference: string;
  notes: string;
}

interface Inscription {
  id: number;
  client: string;
  formation: string;
  dateInscription: string;
  prix: number;
  statut: string;
  modalitePaiement: string;
  notes: string;
}

interface Client {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  adresse: string;
  metier: string;
  dateInscription: string;
  formations: string[];
  totalDepense: number;
  statut: string;
  derniereActivite: string;
  notes: string;
}

interface Formation {
  id: number;
  nom: string;
  prix: number;
  date: string;
  statut: string;
  description: string;
}

interface Responsable {
  id: number;
  nom: string;
  email: string;
  role: string;
  telephone: string;
  specialite: string;
  actif: boolean;
}

interface ClientClosingData {
  id: number;
  client: string;
  formation: string;
  dateInscription: string;
  statutInscription: string;
  prix: number;
  acompte: number;
  resteAPayer: number;
  totalPaye: number;
  paiementStatut: string;
  echeances: Paiement[];
  echeancesEnRetard: number;
  prochaineEcheance: string | null;
  responsable: string;
  modalitePaiement: string;
  notes: string;
  telephone: string;
  metier: string;
  relanceDate: string;
  closingNotes: string;
}

const Closing = () => {
  const { config } = useAppConfig();
  
  // États pour les données
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [responsables, setResponsables] = useState<Responsable[]>([]);
  const [clientClosingData, setClientClosingData] = useState<ClientClosingData[]>([]);

  // États pour les filtres
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFormation, setSelectedFormation] = useState("all");
  const [selectedStatut, setSelectedStatut] = useState("all");
  const [selectedResponsable, setSelectedResponsable] = useState("all");
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  // États pour les dialogs
  const [isPaiementDialogOpen, setIsPaiementDialogOpen] = useState(false);
  const [isResponsableDialogOpen, setIsResponsableDialogOpen] = useState(false);
  const [isRelanceDialogOpen, setIsRelanceDialogOpen] = useState(false);
  const [isNotesDialogOpen, setIsNotesDialogOpen] = useState(false);
  const [selectedPaiement, setSelectedPaiement] = useState<Paiement | null>(null);
  const [selectedPaiementForResponsable, setSelectedPaiementForResponsable] = useState<Paiement | null>(null);
  const [selectedClientForRelance, setSelectedClientForRelance] = useState<ClientClosingData | null>(null);
  const [selectedClientForNotes, setSelectedClientForNotes] = useState<ClientClosingData | null>(null);

  // États pour les affectations de responsables
  const [affectations, setAffectations] = useState<Record<number, number>>({});
  const [relances, setRelances] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});

  // Charger toutes les données
  useEffect(() => {
    const loadData = () => {
      const savedPaiements = localStorage.getItem('paiements');
      const savedInscriptions = localStorage.getItem('inscriptions');
      const savedFormations = localStorage.getItem('formations');
      const savedClients = localStorage.getItem('clients');
      const savedAffectations = localStorage.getItem('closingAffectations');
      const savedRelances = localStorage.getItem('closingRelances');
      const savedNotes = localStorage.getItem('closingNotes');

      if (savedPaiements) setPaiements(JSON.parse(savedPaiements));
      if (savedInscriptions) setInscriptions(JSON.parse(savedInscriptions));
      if (savedFormations) setFormations(JSON.parse(savedFormations));
      if (savedClients) setClients(JSON.parse(savedClients));
      if (savedAffectations) setAffectations(JSON.parse(savedAffectations));
      if (savedRelances) setRelances(JSON.parse(savedRelances));
      if (savedNotes) setNotes(JSON.parse(savedNotes));
    };

    loadData();
    const handleStorageChange = () => loadData();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Charger les responsables
  useEffect(() => {
    const loadResponsables = () => {
      // Priorité à la configuration globale
      if (config.users && config.users.length > 0) {
        const responsablesActifs = config.users.filter((user: any) => 
          user.actif && (user.role === "Admin" || user.role === "Responsable Closing")
        );
        setResponsables(responsablesActifs);
        console.log('Responsables chargés depuis config:', responsablesActifs.length);
      } else {
        // Fallback vers localStorage
        const savedResponsables = localStorage.getItem('responsables');
        if (savedResponsables) {
          const parsedResponsables = JSON.parse(savedResponsables);
          const actifs = parsedResponsables.filter((r: any) => 
            r.actif && (r.role === "Admin" || r.role === "Responsable Closing")
          );
          setResponsables(actifs);
          console.log('Responsables chargés depuis localStorage:', actifs.length);
        }
      }
    };
    
    loadResponsables();
    
    // Écouter les changements de localStorage pour les responsables
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'responsables' && e.newValue) {
        const parsedResponsables = JSON.parse(e.newValue);
        const actifs = parsedResponsables.filter((r: any) => 
          r.actif && (r.role === "Admin" || r.role === "Responsable Closing")
        );
        setResponsables(actifs);
        console.log('Responsables mis à jour depuis storage event:', actifs.length);
      }
    };
    
    // Écouter les changements de configuration
    const handleConfigChange = () => {
      if (config.users && config.users.length > 0) {
        const responsablesActifs = config.users.filter((user: any) => 
          user.actif && (user.role === "Admin" || user.role === "Responsable Closing")
        );
        setResponsables(responsablesActifs);
        console.log('Responsables mis à jour depuis config change:', responsablesActifs.length);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('configChange', handleConfigChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('configChange', handleConfigChange);
    };
  }, [config.users]);

  // Générer les données de closing pour chaque client
  useEffect(() => {
    const generateClientClosingData = () => {
      const data: ClientClosingData[] = [];

      inscriptions.forEach(inscription => {
        // Trouver les paiements pour cette inscription
        const inscriptionPaiements = paiements.filter(p => 
          p.client === inscription.client && p.formation === inscription.formation
        );

        // Calculer les statistiques
        const stats = calculateInscriptionStats(inscription, paiements);
        
        // Trouver les échéances en retard
        const echeancesEnRetard = inscriptionPaiements.filter(p => 
          p.statut === "En retard"
        ).length;

        // Trouver la prochaine échéance
        const prochaineEcheance = inscriptionPaiements
          .filter(p => p.statut !== "Payé" && p.dateEcheance >= new Date().toISOString().split('T')[0])
          .sort((a, b) => new Date(a.dateEcheance).getTime() - new Date(b.dateEcheance).getTime())[0];

        // Trouver le responsable assigné (paiement non payé ou inscription)
        const paiementNonPaye = inscriptionPaiements.find(p => p.statut !== "Payé");
        const responsableIdPaiement = paiementNonPaye ? affectations[paiementNonPaye.id] : null;
        const responsableIdInscription = affectations[-inscription.id]; // Paiement fictif
        const responsableId = responsableIdPaiement || responsableIdInscription;
        const responsable = responsables.find(r => r.id === responsableId);

        // Trouver le client pour récupérer le téléphone
        const client = clients.find(c => `${c.prenom} ${c.nom}` === inscription.client);

        data.push({
          id: inscription.id,
          client: inscription.client,
          formation: inscription.formation,
          dateInscription: inscription.dateInscription,
          statutInscription: inscription.statut,
          prix: inscription.prix,
          acompte: inscriptionPaiements
            .filter(p => p.typePaiement === "Acompte" && p.statut === "Payé")
            .reduce((sum, p) => sum + p.montant, 0),
          resteAPayer: stats.soldeRestant,
          totalPaye: stats.totalPaye,
          paiementStatut: stats.paiementStatut,
          echeances: inscriptionPaiements,
          echeancesEnRetard,
          prochaineEcheance: prochaineEcheance?.dateEcheance || null,
          responsable: responsable?.nom || "Non assigné",
          modalitePaiement: inscription.modalitePaiement,
          notes: inscription.notes,
          telephone: client?.telephone || "",
          metier: client?.metier || "Non renseigné",
          relanceDate: relances[inscription.id] || "",
          closingNotes: notes[inscription.id] || ""
        });
      });

      setClientClosingData(data);
    };

    generateClientClosingData();
  }, [inscriptions, paiements, affectations, responsables, clients, relances, notes]);

  // Filtrer les données selon les critères
  const getFilteredData = () => {
    return clientClosingData.filter(data => {
      // Filtre par recherche
      const matchesSearch = 
        data.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.formation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.responsable.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.telephone.includes(searchTerm);

      // Filtre par formation
      const matchesFormation = selectedFormation === "all" || data.formation === selectedFormation;

      // Filtre par statut
      const matchesStatut = selectedStatut === "all" || data.paiementStatut === selectedStatut;

      // Filtre par responsable
      const matchesResponsable = selectedResponsable === "all" || data.responsable === selectedResponsable;

      // Filtre par date d'inscription
      const inscriptionDate = new Date(data.dateInscription);
      const startDate = new Date(dateRange.start);
      const endDate = new Date(dateRange.end);
      const matchesDate = inscriptionDate >= startDate && inscriptionDate <= endDate;

      return matchesSearch && matchesFormation && matchesStatut && matchesResponsable && matchesDate;
    });
  };

  const filteredData = getFilteredData();

  // Calculer les KPIs
  const calculateKPIs = () => {
    const data = filteredData;
    
    return {
      totalClients: data.length,
      totalCA: data.reduce((sum, d) => sum + d.prix, 0),
      totalPaye: data.reduce((sum, d) => sum + d.totalPaye, 0),
      resteAPayer: data.reduce((sum, d) => sum + d.resteAPayer, 0),
      echeancesEnRetard: data.reduce((sum, d) => sum + d.echeancesEnRetard, 0),
      tauxRecouvrement: data.length > 0 ? 
        (data.reduce((sum, d) => sum + d.totalPaye, 0) / data.reduce((sum, d) => sum + d.prix, 0)) * 100 : 0
    };
  };

  const kpis = calculateKPIs();

  // Colonnes pour le tableau
  const columns = [
    {
      key: "client",
      label: "Client",
      sortable: true,
      render: (value: string, row: ClientClosingData) => (
        <div>
          <div className="font-medium">{row.client}</div>
          <div className="text-sm text-muted-foreground">{row.formation}</div>
          <div className="text-xs text-blue-600">{row.telephone}</div>
          <div className="text-xs text-green-600">{row.metier}</div>
        </div>
      )
    },
    {
      key: "dateInscription",
      label: "Date inscription",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString('fr-FR')
    },
    {
      key: "statutInscription",
      label: "Statut",
      sortable: true,
      render: (value: string) => (
        <Badge variant={
          value === "Confirmée" ? "default" :
          value === "En cours" ? "secondary" :
          "destructive"
        }>
          {value}
        </Badge>
      )
    },
    {
      key: "prix",
      label: "Prix total",
      sortable: true,
      render: (value: number) => (
        <span className="font-semibold">{value.toLocaleString()} €</span>
      )
    },
    {
      key: "acompte",
      label: "Acompte",
      sortable: true,
      render: (value: number) => (
        <span className="text-success">{value.toLocaleString()} €</span>
      )
    },
    {
      key: "resteAPayer",
      label: "Reste à payer",
      sortable: true,
      render: (value: number) => (
        <span className={value > 0 ? "text-destructive font-semibold" : "text-success"}>
          {value.toLocaleString()} €
        </span>
      )
    },
    {
      key: "paiementStatut",
      label: "Statut paiement",
      sortable: true,
      render: (value: string) => (
        <Badge variant={
          value === "Payé" ? "default" :
          value === "Partiel" ? "secondary" :
          "destructive"
        }>
          {value}
        </Badge>
      )
    },
    {
      key: "echeancesEnRetard",
      label: "Échéances retard",
      sortable: true,
      render: (value: number) => (
        <span className={value > 0 ? "text-destructive font-semibold" : "text-muted-foreground"}>
          {value}
        </span>
      )
    },
    {
      key: "prochaineEcheance",
      label: "Prochaine échéance",
      sortable: true,
      render: (value: string | null) => (
        <span className="text-sm">
          {value ? new Date(value).toLocaleDateString('fr-FR') : "Aucune"}
        </span>
      )
    },
    {
      key: "responsable",
      label: "Responsable",
      sortable: true,
      render: (value: string, row: ClientClosingData) => {
        // Trouver le premier paiement non payé ou le premier paiement de l'inscription
        const paiementNonPaye = row.echeances.find(p => p.statut !== "Payé");
        const premierPaiement = row.echeances[0]; // Premier paiement de l'inscription
        const paiementPourAffectation = paiementNonPaye || premierPaiement;
        
        const responsableId = paiementPourAffectation ? affectations[paiementPourAffectation.id] : null;
        const responsable = responsables.find(r => r.id === responsableId);
        
        return (
          <div className="space-y-1">
            <div className="text-sm">
              <span className="font-medium">{responsable ? responsable.nom : "Non assigné"}</span>
              {responsable && (
                <div className="text-xs text-muted-foreground">
                  {responsable.role === "Admin" ? "Admin" : responsable.specialite}
                </div>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={() => {
                if (paiementPourAffectation) {
                  setSelectedPaiementForResponsable(paiementPourAffectation);
                  setIsResponsableDialogOpen(true);
                } else {
                  // Créer un paiement fictif pour l'assignation si aucun paiement n'existe
                  const paiementFictif = {
                    id: -row.id, // ID négatif pour éviter les conflits
                    client: row.client,
                    formation: row.formation,
                    montant: row.prix,
                    datePaiement: null,
                    dateEcheance: row.dateInscription,
                    typePaiement: "Intégral",
                    modePaiement: row.modalitePaiement,
                    statut: "En attente",
                    reference: `CLOSING-${row.id}`,
                    notes: "Paiement créé pour assignation de responsable"
                  };
                  setSelectedPaiementForResponsable(paiementFictif);
                  setIsResponsableDialogOpen(true);
                }
              }}
            >
              {responsable ? "Modifier" : "Assigner"}
            </Button>
          </div>
        );
      }
    },
    {
      key: "relanceDate",
      label: "Relance",
      sortable: true,
      render: (value: string, row: ClientClosingData) => (
        <div className="space-y-1">
          <span className="text-sm">
            {value ? new Date(value).toLocaleDateString('fr-FR') : "Non relancé"}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => {
              setSelectedClientForRelance(row);
              setIsRelanceDialogOpen(true);
            }}
          >
            {value ? "Modifier" : "Relancer"}
          </Button>
        </div>
      )
    },
    {
      key: "closingNotes",
      label: "Notes",
      sortable: true,
      render: (value: string, row: ClientClosingData) => (
        <div className="space-y-1">
          <span className="text-sm text-muted-foreground">
            {value ? (value.length > 30 ? value.substring(0, 30) + "..." : value) : "Aucune note"}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => {
              setSelectedClientForNotes(row);
              setIsNotesDialogOpen(true);
            }}
          >
            {value ? "Modifier" : "Ajouter"}
          </Button>
        </div>
      )
    },
    {
      key: "modalitePaiement",
      label: "Modalité",
      sortable: true,
      render: (value: string) => (
        <span className="text-sm text-muted-foreground">{value}</span>
      )
    }
  ];

  // Marquer un paiement comme payé
  const markAsPaid = (paiementId: number) => {
    const updatedPaiements = paiements.map(p => 
      p.id === paiementId 
        ? { ...p, statut: "Payé", datePaiement: new Date().toISOString().split('T')[0] }
        : p
    );
    setPaiements(updatedPaiements);
    localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
  };

  // Assigner un responsable
  const assignResponsable = (paiementId: number, responsableId: number) => {
    console.log('Assignation responsable:', { paiementId, responsableId });
    
    const responsable = responsables.find(r => r.id === responsableId);
    if (!responsable) {
      console.error('Responsable non trouvé:', responsableId);
      return;
    }
    
    // Si c'est un paiement fictif (ID négatif), on l'assigne à l'inscription
    const isPaiementFictif = paiementId < 0;
    const inscriptionId = isPaiementFictif ? Math.abs(paiementId) : paiementId;
    
    // Si c'est un paiement fictif, on peut créer un vrai paiement pour le suivi
    if (isPaiementFictif) {
      const inscription = inscriptions.find(i => i.id === inscriptionId);
      if (inscription) {
        const nouveauPaiement = {
          id: Math.max(0, ...paiements.map(p => p.id)) + 1,
          client: inscription.client,
          formation: inscription.formation,
          montant: inscription.prix,
          datePaiement: null,
          dateEcheance: new Date().toISOString().split('T')[0],
          typePaiement: "Intégral",
          modePaiement: inscription.modalitePaiement,
          statut: "En attente",
          reference: `CLOSING-${inscription.id}`,
          notes: "Paiement créé pour assignation de responsable de closing"
        };
        
        const updatedPaiements = [...paiements, nouveauPaiement];
        setPaiements(updatedPaiements);
        localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
        
        // Assigner le responsable au nouveau paiement
        const updatedAffectations = { ...affectations, [nouveauPaiement.id]: responsableId };
        setAffectations(updatedAffectations);
        localStorage.setItem('closingAffectations', JSON.stringify(updatedAffectations));
        
        console.log('Nouveau paiement créé et responsable assigné:', responsable.nom, 'pour inscription', inscriptionId);
      }
    } else {
      // Assignation normale sur un paiement existant
      const updatedAffectations = { ...affectations, [paiementId]: responsableId };
      setAffectations(updatedAffectations);
      localStorage.setItem('closingAffectations', JSON.stringify(updatedAffectations));
      
      console.log('Responsable assigné:', responsable.nom, 'pour paiement', paiementId);
    }
    
    // Déclencher un événement pour notifier les autres composants
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'closingAffectations',
      newValue: JSON.stringify(affectations)
    }));
    
    setIsResponsableDialogOpen(false);
  };

  // Enregistrer une relance
  const saveRelance = (inscriptionId: number, date: string) => {
    const updatedRelances = { ...relances, [inscriptionId]: date };
    setRelances(updatedRelances);
    localStorage.setItem('closingRelances', JSON.stringify(updatedRelances));
    setIsRelanceDialogOpen(false);
  };

  // Enregistrer une note
  const saveNote = (inscriptionId: number, note: string) => {
    const updatedNotes = { ...notes, [inscriptionId]: note };
    setNotes(updatedNotes);
    localStorage.setItem('closingNotes', JSON.stringify(updatedNotes));
    setIsNotesDialogOpen(false);
  };

  // Exporter en CSV avec gestion des accents
  const exportCSV = () => {
    if (filteredData.length === 0) {
      alert('Aucune donnée à exporter');
      return;
    }

    // Vérifier l'intégrité des données avant export
    const dataWithIssues = filteredData.filter(row => !row.client || !row.formation);
    if (dataWithIssues.length > 0) {
      console.warn('Données avec problèmes:', dataWithIssues);
      if (!confirm(`Attention: ${dataWithIssues.length} entrée(s) ont des données manquantes. Continuer l'export ?`)) {
        return;
      }
    }

    // En-têtes avec accents corrects
    const headers = [
      'Client',
      'Téléphone', 
      'Formation',
      'Date inscription',
      'Statut',
      'Prix total (€)',
      'Acompte (€)',
      'Reste à payer (€)',
      'Statut paiement',
      'Échéances en retard',
      'Prochaine échéance',
      'Responsable',
      'Date relance',
      'Notes',
      'Modalité paiement',
      'Métier'
    ];

    // Préparer les lignes de données avec vérification
    const rows = filteredData.map(row => {
      // Vérifier que les données essentielles existent
      if (!row.client || !row.formation) {
        console.warn(`Donnée avec ID ${row.id} a des données manquantes:`, row);
      }
      
      return [
        row.client || 'N/A',
        row.telephone || 'N/A',
        row.formation || 'N/A',
        row.dateInscription ? new Date(row.dateInscription).toLocaleDateString('fr-FR') : 'N/A',
        row.statutInscription || 'N/A',
        row.prix || 0,
        row.acompte || 0,
        row.resteAPayer || 0,
        row.paiementStatut || 'N/A',
        row.echeancesEnRetard || 0,
        row.prochaineEcheance ? new Date(row.prochaineEcheance).toLocaleDateString('fr-FR') : 'Aucune',
        row.responsable || 'Non assigné',
        row.relanceDate ? new Date(row.relanceDate).toLocaleDateString('fr-FR') : 'Non relancé',
        row.closingNotes || '',
        row.modalitePaiement || 'N/A',
        row.metier || 'Non renseigné'
      ];
    });

    // Créer le contenu CSV manuellement avec gestion des accents
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Ajouter le BOM UTF-8 pour Excel
    const BOM = '\uFEFF';
    const csvWithBOM = BOM + csvContent;
    
    // Créer et télécharger le fichier avec l'encodage correct
    const blob = new Blob([csvWithBOM], { 
      type: 'text/csv;charset=utf-8;' 
    });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `closing_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    // Notification de succès
    alert(`Export réussi ! ${filteredData.length} entrées exportées.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Closing</h1>
          <p className="text-muted-foreground">Gestion des paiements et suivi des échéances</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={exportCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exporter CSV
          </Button>
          <Button onClick={() => window.print()} variant="outline">
            <Printer className="h-4 w-4 mr-2" />
            Imprimer
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Clients</p>
                <p className="text-2xl font-bold">{kpis.totalClients}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">CA Total</p>
                <p className="text-2xl font-bold">{kpis.totalCA.toLocaleString()}€</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Payé</p>
                <p className="text-2xl font-bold text-green-600">{kpis.totalPaye.toLocaleString()}€</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Reste à Payer</p>
                <p className="text-2xl font-bold text-red-500">{kpis.resteAPayer.toLocaleString()}€</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Échéances Retard</p>
                <p className="text-2xl font-bold text-red-500">{kpis.echeancesEnRetard}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taux Recouvrement</p>
                <p className="text-2xl font-bold">{kpis.tauxRecouvrement.toFixed(1)}%</p>
              </div>
              <Target className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtres */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <Label>Recherche</Label>
              <Input
                placeholder="Client, formation, responsable, téléphone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <Label>Formation</Label>
              <Select value={selectedFormation} onValueChange={setSelectedFormation}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes les formations" />
                        </SelectTrigger>
                        <SelectContent>
                  <SelectItem value="all">Toutes les formations</SelectItem>
                  {formations.map((f) => (
                    <SelectItem key={f.id} value={f.nom}>{f.nom}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
            </div>
            
            <div>
              <Label>Statut paiement</Label>
              <Select value={selectedStatut} onValueChange={setSelectedStatut}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="Payé">Payé</SelectItem>
                  <SelectItem value="Partiel">Partiel</SelectItem>
                  <SelectItem value="En attente">En attente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Responsable</Label>
              <Select value={selectedResponsable} onValueChange={setSelectedResponsable}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les responsables" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les responsables</SelectItem>
                  {responsables.map((r) => (
                    <SelectItem key={r.id} value={r.nom}>{r.nom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Date inscription (début)</Label>
              <Input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              />
            </div>
            
            <div>
              <Label>Date inscription (fin)</Label>
              <Input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tableau principal */}
      <Card>
        <CardHeader>
          <CardTitle>Liste des clients - Closing</CardTitle>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {filteredData.length} client(s) trouvé(s)
            </p>
            {responsables.length === 0 && (
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <span className="text-sm text-yellow-600">
                  Aucun responsable configuré
                </span>
                <Button 
                  variant="link" 
                  size="sm"
                  className="text-xs p-0 h-auto"
                  onClick={() => window.location.href = '/config'}
                >
                  Configurer
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={filteredData}
            columns={columns}
            onEdit={(row) => {
              // Ouvrir dialog de détails
              console.log('Détails du client:', row);
            }}
            onDelete={(row) => {
              // Ouvrir dialog de suppression
              console.log('Supprimer le client:', row);
            }}
          />
        </CardContent>
      </Card>

      {/* Dialog de détails des paiements */}
      {selectedPaiement && (
        <Dialog open={isPaiementDialogOpen} onOpenChange={setIsPaiementDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
              <DialogTitle>Détails du paiement</DialogTitle>
          </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Client</Label>
                  <p className="text-sm">{selectedPaiement.client}</p>
                </div>
                <div>
                  <Label>Formation</Label>
                  <p className="text-sm">{selectedPaiement.formation}</p>
                </div>
                <div>
                  <Label>Montant</Label>
                  <p className="text-sm font-semibold">{selectedPaiement.montant.toLocaleString()}€</p>
                </div>
                <div>
                  <Label>Statut</Label>
                  <Badge variant={
                    selectedPaiement.statut === "Payé" ? "default" :
                    selectedPaiement.statut === "En retard" ? "destructive" : "secondary"
                  }>
                    {selectedPaiement.statut}
                  </Badge>
                </div>
                <div>
                  <Label>Date d'échéance</Label>
                  <p className="text-sm">{new Date(selectedPaiement.dateEcheance).toLocaleDateString('fr-FR')}</p>
                </div>
                <div>
                  <Label>Type de paiement</Label>
                  <p className="text-sm">{selectedPaiement.typePaiement}</p>
                </div>
              </div>
              
              {selectedPaiement.notes && (
                <div>
                  <Label>Notes</Label>
                  <p className="text-sm bg-secondary/50 p-2 rounded">{selectedPaiement.notes}</p>
                </div>
              )}
            </div>
            <DialogFooter>
              {selectedPaiement.statut !== "Payé" && (
                <Button onClick={() => {
                  markAsPaid(selectedPaiement.id);
                  setIsPaiementDialogOpen(false);
                }}>
                  Marquer comme payé
                </Button>
              )}
            </DialogFooter>
        </DialogContent>
      </Dialog>
      )}

      {/* Dialog d'assignation de responsable */}
      {selectedPaiementForResponsable && (
        <Dialog open={isResponsableDialogOpen} onOpenChange={setIsResponsableDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
              <DialogTitle>Assigner un responsable de closing</DialogTitle>
          </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Client à assigner</Label>
                <div className="bg-secondary/50 p-3 rounded-lg">
                  <p className="text-sm font-medium">{selectedPaiementForResponsable.client}</p>
                  <p className="text-sm text-muted-foreground">{selectedPaiementForResponsable.formation}</p>
                  <p className="text-sm font-semibold text-primary">{selectedPaiementForResponsable.montant.toLocaleString()}€</p>
                  <p className="text-xs text-muted-foreground">Référence: {selectedPaiementForResponsable.reference}</p>
                  {selectedPaiementForResponsable.id < 0 && (
                    <p className="text-xs text-blue-600 mt-1">
                      ⓘ Assignation globale pour le suivi de ce client
                    </p>
                  )}
                </div>
              </div>
              
              <div>
                <Label>Responsable disponible</Label>
                {responsables.length > 0 ? (
                  <Select onValueChange={(value) => assignResponsable(selectedPaiementForResponsable.id, parseInt(value))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un responsable" />
                    </SelectTrigger>
                    <SelectContent>
                      {responsables.map((r) => (
                        <SelectItem key={r.id} value={r.id.toString()}>
                          <div className="flex items-center space-x-2">
                            <span>{r.nom}</span>
                            <Badge variant="outline" className="text-xs">
                              {r.role === "Admin" ? "Admin" : r.specialite}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      Aucun responsable disponible. Veuillez configurer des utilisateurs avec le rôle "Admin" ou "Responsable Closing" dans les paramètres.
                    </p>
                    <Button 
                      variant="link" 
                      className="text-xs p-0 h-auto"
                      onClick={() => window.location.href = '/config'}
                    >
                      Aller aux paramètres
                    </Button>
                  </div>
                )}
              </div>
              
              {responsables.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  <p>• Les <strong>Admins</strong> peuvent gérer tous les types de formations</p>
                  <p>• Les <strong>Responsables Closing</strong> sont spécialisés dans le suivi des paiements</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsResponsableDialogOpen(false)}>
                Annuler
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de relance */}
      {selectedClientForRelance && (
        <Dialog open={isRelanceDialogOpen} onOpenChange={setIsRelanceDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Enregistrer une relance</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Client</Label>
                <p className="text-sm">{selectedClientForRelance.client}</p>
                <p className="text-sm text-muted-foreground">{selectedClientForRelance.telephone}</p>
              </div>
              
              <div>
                <Label>Date de relance</Label>
                <Input
                  type="date"
                  defaultValue={selectedClientForRelance.relanceDate || new Date().toISOString().split('T')[0]}
                  onChange={(e) => {
                    setSelectedClientForRelance({
                      ...selectedClientForRelance,
                      relanceDate: e.target.value
                    });
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRelanceDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => saveRelance(selectedClientForRelance.id, selectedClientForRelance.relanceDate)}>
                Enregistrer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de notes */}
      {selectedClientForNotes && (
        <Dialog open={isNotesDialogOpen} onOpenChange={setIsNotesDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Notes de closing</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Client</Label>
                <p className="text-sm">{selectedClientForNotes.client}</p>
                <p className="text-sm text-muted-foreground">{selectedClientForNotes.formation}</p>
              </div>
              
              <div>
                <Label>Notes</Label>
                <Textarea
                  placeholder="Ajouter des notes sur le suivi de ce client..."
                  defaultValue={selectedClientForNotes.closingNotes}
                  rows={4}
                  onChange={(e) => {
                    setSelectedClientForNotes({
                      ...selectedClientForNotes,
                      closingNotes: e.target.value
                    });
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsNotesDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => saveNote(selectedClientForNotes.id, selectedClientForNotes.closingNotes)}>
                Enregistrer
              </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      )}
    </div>
  );
};

export default Closing; 