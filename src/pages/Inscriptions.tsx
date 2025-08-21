import { useState, useEffect } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { 
  INSCRIPTION_STATUS, 
  INSCRIPTION_STATUS_OPTIONS,
  INSCRIPTION_PAYMENT_STATUS,
  INSCRIPTION_PAYMENT_STATUS_OPTIONS,
  getStatusColor,
  getStatusIcon
} from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Plus, 
  Search, 
  Edit, 
  Eye, 
  Calendar,
  User,
  GraduationCap,
  Euro,
  CheckCircle,
  Clock,
  AlertTriangle,
  Trash2,
  Upload,
  Download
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
import { generateSimpleReference, synchronizeInscriptionsWithPayments, calculateInscriptionStats } from "@/lib/utils";
import { usePaiementConfig } from "@/hooks/usePaiementConfig";
import { useMetierTypes } from "@/hooks/useMetierTypes";

const Inscriptions = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedInscription, setSelectedInscription] = useState<any>(null);

  // États pour les filtres
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>("all");
  const [selectedFormationFilter, setSelectedFormationFilter] = useState<string>("all");
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState<string>("all");
  const [customDateRange, setCustomDateRange] = useState<{ start: string; end: string }>({
    start: new Date().toISOString().slice(0, 10),
    end: new Date().toISOString().slice(0, 10)
  });
  const [showFilters, setShowFilters] = useState(false);
  
  // Configuration des paiements
  const { getActiveModes, isMultiPaiementAvailable, getMultiPaiementModes } = usePaiementConfig();
  const { getMetierOptions } = useMetierTypes();
  
  // Charger les données depuis localStorage ou utiliser un tableau vide
  const [inscriptions, setInscriptions] = useState(() => {
    const savedInscriptions = localStorage.getItem('inscriptions');
    return savedInscriptions ? JSON.parse(savedInscriptions) : [];
  });

  const [paiements, setPaiements] = useState(() => {
    const savedPaiements = localStorage.getItem('paiements');
    return savedPaiements ? JSON.parse(savedPaiements) : [];
  });
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editInscription, setEditInscription] = useState<any>(null);
  
  // États pour l'import
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importedData, setImportedData] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isConfirmImportOpen, setIsConfirmImportOpen] = useState(false);
  
  // Nouveaux states pour le formulaire de création
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedFormation, setSelectedFormation] = useState("");
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientTelephone, setNewClientTelephone] = useState("");
  const [newClientAdresse, setNewClientAdresse] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // États pour la plage de dates
  const [useDateRange, setUseDateRange] = useState(false);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  // État pour le prix modifiable dans les inscriptions
  const [editablePrix, setEditablePrix] = useState<number>(0);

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
      const savedPaiements = localStorage.getItem('paiements');
      
      if (savedClients) {
        setClients(JSON.parse(savedClients));
      }
      if (savedFormations) {
        setFormations(JSON.parse(savedFormations));
      }
      
      // Synchroniser les inscriptions avec les paiements
      if (savedPaiements) {
        const updatedInscriptions = synchronizeInscriptionsWithPayments();
        if (updatedInscriptions) {
          setInscriptions(updatedInscriptions);
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Vérifier s'il y a des données temporaires pour pré-remplir le formulaire
  useEffect(() => {
    const tempData = localStorage.getItem('tempInscriptionData');
    if (tempData) {
      const data = JSON.parse(tempData);
      setSelectedClient(data.client);
      setSelectedFormation(data.formation);
      setIsDialogOpen(true);
      localStorage.removeItem('tempInscriptionData'); // Nettoyer après utilisation
    }
  }, []);
  //     statut: "Confirmée",
  //     paiementStatut: "Partiel",
  //     modalitePaiement: "PayPal 2 fois",
  //     notes: "Paiement PayPal en 2 fois, prochain paiement le 15/02"
  //   }
  // ];

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "Confirmée":
        return "bg-success text-success-foreground";
      case "En cours":
        return "bg-primary text-primary-foreground";
      case "En attente":
        return "bg-warning text-warning-foreground";
      case "Annulée":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getPaiementColor = (statut: string) => {
    switch (statut) {
      case "Payé":
        return "bg-success text-success-foreground";
      case "Partiel":
        return "bg-warning text-warning-foreground";
      case "En attente":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case "Confirmée":
        return <CheckCircle className="h-4 w-4" />;
      case "En cours":
        return <Clock className="h-4 w-4" />;
      case "En attente":
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  // Fonction pour obtenir les dates de début et fin selon la période sélectionnée
  const getDateRangeFromPeriod = (period: string) => {
    const today = new Date();
    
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

  // Fonction pour filtrer les inscriptions selon tous les critères
  const getFilteredInscriptions = () => {
    let filtered = inscriptions;

    // Filtre par recherche textuelle
    if (searchTerm) {
      filtered = filtered.filter(inscription =>
        inscription.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inscription.formation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inscription.statut.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtre par client
    if (selectedClientFilter !== "all") {
      filtered = filtered.filter(inscription => inscription.client === selectedClientFilter);
    }

    // Filtre par formation
    if (selectedFormationFilter !== "all") {
      filtered = filtered.filter(inscription => inscription.formation === selectedFormationFilter);
    }

    // Filtre par période
    if (selectedPeriodFilter !== "all") {
      const dateRange = getDateRangeFromPeriod(selectedPeriodFilter);
      filtered = filtered.filter(inscription => {
        const inscriptionDate = inscription.dateInscription;
        if (!inscriptionDate) return false;
        return inscriptionDate >= dateRange.start && inscriptionDate <= dateRange.end;
      });
    }

    return filtered;
  };

  const filteredInscriptions = getFilteredInscriptions();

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

  const statutOptions = INSCRIPTION_STATUS_OPTIONS;
  const paiementStatutOptions = INSCRIPTION_PAYMENT_STATUS_OPTIONS;
  // Options pour les filtres
  const periodOptions = [
    { value: "all", label: "Toutes les périodes" },
    { value: "thisMonth", label: "Ce mois" },
    { value: "thisQuarter", label: "Ce trimestre" },
    { value: "thisYear", label: "Cette année" },
    { value: "custom", label: "Période personnalisée" }
  ];

  // Options dynamiques pour les filtres
  const clientOptions = Array.from(new Set(inscriptions.map(i => i.client)));
  const formationOptions = formations.map(f => f.nom);

  // Options de modalité de paiement dynamiques basées sur la configuration
  const modaliteOptions = () => {
    const activeModes = getActiveModes();
    const options = [...activeModes];
    
    // Ajouter les options de paiement en plusieurs fois si disponible
    const multiModes = getMultiPaiementModes();
    multiModes.forEach(mode => {
      if (!options.includes(mode)) {
        options.push(mode);
      }
      // Ajouter les variantes en plusieurs fois
      options.push(`${mode} 2 fois`);
      options.push(`${mode} 3 fois`);
    });
    
    return options;
  };

  // Gabarit pour l'import - basé sur le formulaire d'ajout
  const inscriptionTemplate = [
    {
      prenom: "Marie",
      nom: "Dubois",
      email: "marie.dubois@email.com",
      telephone: "06 12 34 56 78",
      adresse: "123 Rue de la Paix, 75001 Paris",
      formation: "Esthétique Avancée",
      dateInscription: "2024-01-15",
      acompte: 500,
      modalitePaiement: "Carte bancaire",
      statut: "Confirmée",
      paiementStatut: "Partiel",
      notes: "Inscription VIP, paiement échelonné sur 3 mois"
    }
  ];

  const requiredColumns = ["prenom", "nom", "email", "formation", "dateInscription", "acompte", "modalitePaiement", "statut", "paiementStatut"];

  // Fonction pour télécharger le gabarit
  const downloadTemplate = () => {
    const csv = Papa.unparse(inscriptionTemplate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'gabarit_inscriptions.csv');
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
      if (!row.prenom || !row.nom || !row.formation) {
        errors.push(`Ligne ${rowNumber}: Prénom, nom et formation requis`);
        return;
      }

      // Conversion des types
      const acompte = parseFloat(row.acompte || 0);
      if (isNaN(acompte) || acompte < 0) {
        errors.push(`Ligne ${rowNumber}: Acompte invalide`);
        return;
      }

      // Récupérer le prix de la formation depuis les données dynamiques
      const formationData = getFormationData(row.formation);
      const prix = formationData.prix;

      // Créer l'objet inscription
      const inscription = {
        id: Math.max(0, ...inscriptions.map(i => i.id)) + validData.length + 1,
        client: `${row.prenom} ${row.nom}`,
        clientEmail: row.email || "",
        formation: row.formation,
        dateInscription: row.dateInscription || new Date().toISOString().slice(0, 10),
        dateFormation: "",
        prix: prix,
        acompte: acompte,
        solde: prix - acompte,
        statut: row.statut || "En attente",
        paiementStatut: row.paiementStatut || "En attente",
        modalitePaiement: row.modalitePaiement || "Carte bancaire",
        notes: row.notes || ""
      };

      validData.push(inscription);
    });

    setImportedData(validData);
    setImportErrors(errors);
  };

  // Fonction pour confirmer l'import
  const confirmImport = () => {
    if (importedData.length > 0) {
      const newInscriptions = [...inscriptions, ...importedData];
      setInscriptions(newInscriptions);
      // Sauvegarder dans localStorage
      localStorage.setItem('inscriptions', JSON.stringify(newInscriptions));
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



  // Fonction pour obtenir les données d'une formation par nom
  const getFormationData = (formationName: string) => {
    const formation = formations.find(f => f.nom === formationName);
    return formation ? { prix: formation.prix, duree: formation.duree } : { prix: 0, duree: "Non spécifiée" };
  };

  // Fonction pour obtenir le nom complet d'un client
  const getClientFullName = (clientId: number) => {
    const client = clients.find(c => c.id === clientId);
    return client ? `${client.prenom} ${client.nom}` : "";
  };

  // Fonction pour obtenir les données d'un client par nom complet
  const getClientByName = (fullName: string) => {
    return clients.find(c => `${c.prenom} ${c.nom}` === fullName);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Inscriptions</h1>
          <p className="text-muted-foreground">Suivez les inscriptions et leur statut de paiement</p>
          {inscriptions.length > 0 && (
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
              localStorage.setItem('inscriptions', JSON.stringify(inscriptions));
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
              if (confirm('Êtes-vous sûr de vouloir effacer toutes les inscriptions ? Cette action est irréversible.')) {
                setInscriptions([]);
                localStorage.removeItem('inscriptions');
                alert('Toutes les inscriptions ont été effacées.');
              }
            }} 
            variant="outline"
            className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Effacer tout
          </Button>
                  </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary hover:bg-primary-dark shadow-glow">
              <Plus className="h-4 w-4 mr-2" />
              Nouvelle Inscription
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Créer une nouvelle inscription</DialogTitle>
              <DialogDescription>
                Enregistrez une nouvelle inscription
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="client">Client</Label>
                {!showNewClientForm ? (
                  <div className="space-y-2">
                    <select 
                      id="client" 
                      value={selectedClient} 
                      onChange={e => setSelectedClient(e.target.value)}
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
                            // SYNCHRONISATION - Créer le nouveau client
                            const [prenom, ...nomParts] = newClientName.trim().split(' ');
                            const nom = nomParts.join(' ');
                            
                            const newClient = {
                              id: Math.max(0, ...clients.map(c => c.id)) + 1,
                              prenom: prenom,
                              nom: nom,
                              email: newClientEmail.trim(),
                              telephone: newClientTelephone.trim(),
                              adresse: newClientAdresse.trim(),
                              dateInscription: new Date().toISOString().slice(0, 10),
                              formations: [],
                              totalDepense: 0,
                              statut: "Nouveau",
                              derniereActivite: new Date().toISOString().slice(0, 10),
                              notes: ""
                            };
                            
                            const newClients = [...clients, newClient];
                            setClients(newClients);
                            localStorage.setItem('clients', JSON.stringify(newClients));
                            
                            setSelectedClient(newClientName);
                            setShowNewClientForm(false);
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
                  onChange={e => setSelectedFormation(e.target.value)}
                  className="w-full border rounded-md p-2"
                >
                  <option value="">Sélectionnez une formation</option>
                  {formationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="acompte">Acompte (€)</Label>
                  <Input id="acompte" type="number" placeholder="Montant acompte" />
                </div>
                <div>
                  <Label htmlFor="modalite">Modalité de paiement</Label>
                  <select id="modalite" className="w-full border rounded-md p-2">
                    {modaliteOptions().map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="statut">Statut</Label>
                  <select id="statut" className="w-full border rounded-md p-2">
                    {statutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="paiementStatut">Statut paiement</Label>
                  <select id="paiementStatut" className="w-full border rounded-md p-2">
                    {paiementStatutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" placeholder="Notes sur l'inscription" />
              </div>
            </div>
            <div className="flex justify-end space-x-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => {
                // Récupère les valeurs des champs du formulaire d'ajout
                const client = selectedClient || "";
                const clientEmail = newClientEmail || "";
                const formation = selectedFormation || "";
                const formationData = getFormationData(formation);
                const prix = formationData.prix;
                const acompte = Number((document.getElementById('acompte') as HTMLInputElement)?.value || 0);
                const solde = prix - acompte;
                const statut = (document.getElementById('statut') as HTMLSelectElement)?.value || "En attente";
                const paiementStatut = (document.getElementById('paiementStatut') as HTMLSelectElement)?.value || "En attente";
                const modalitePaiement = (document.getElementById('modalite') as HTMLSelectElement)?.value || "";
                const notes = (document.getElementById('notes') as HTMLTextAreaElement)?.value || "";
                
                const newInscription = {
                  id: Math.max(0, ...inscriptions.map(i => i.id)) + 1,
                  client,
                  clientEmail,
                  formation,
                  dateInscription: new Date().toISOString().slice(0, 10),
                  dateFormation: new Date().toISOString().slice(0, 10),
                  prix,
                  acompte,
                  solde,
                  statut,
                  paiementStatut,
                  modalitePaiement,
                  notes
                };
                
                const newInscriptions = [...inscriptions, newInscription];
                setInscriptions(newInscriptions);
                localStorage.setItem('inscriptions', JSON.stringify(newInscriptions));

                // SYNCHRONISATION COMPLÈTE - Créer automatiquement le paiement pour l'acompte
                if (acompte > 0) {
                  const newPaiement = {
                    id: Math.max(0, ...paiements.map(p => p.id)) + 1,
                    client,
                    formation,
                    montant: acompte,
                    datePaiement: new Date().toISOString().slice(0, 10), // Paiement immédiat pour l'acompte
                    dateEcheance: new Date().toISOString().slice(0, 10),
                    typePaiement: "Acompte",
                    modePaiement: modalitePaiement,
                    statut: "Payé", // L'acompte est considéré comme payé
                    reference: generateSimpleReference('inscription', Math.max(0, ...paiements.map(p => p.id)) + 1),
                    notes: `Acompte pour inscription - ${notes}`
                  };
                  
                  const newPaiements = [...paiements, newPaiement];
                  setPaiements(newPaiements);
                  localStorage.setItem('paiements', JSON.stringify(newPaiements));
                }

                // SYNCHRONISATION - Mettre à jour le nombre d'inscrits dans la formation
                const updatedFormations = formations.map(f => {
                  if (f.nom === formation) {
                    return {
                      ...f,
                      inscrits: (f.inscrits || 0) + 1
                    };
                  }
                  return f;
                });
                setFormations(updatedFormations);
                localStorage.setItem('formations', JSON.stringify(updatedFormations));

                // SYNCHRONISATION - Ajouter la formation dans la liste des formations du client
                const updatedClients = clients.map(c => {
                  const clientFullName = `${c.prenom} ${c.nom}`;
                  if (clientFullName === client) {
                    return {
                      ...c,
                      formations: [...(c.formations || []), formation],
                      totalDepense: (c.totalDepense || 0) + prix,
                      derniereActivite: new Date().toISOString().slice(0, 10)
                    };
                  }
                  return c;
                });
                setClients(updatedClients);
                localStorage.setItem('clients', JSON.stringify(updatedClients));
                
                // Reset form
                setSelectedClient("");
                setSelectedFormation("");
                setShowNewClientForm(false);
                setNewClientName("");
                setNewClientEmail("");
                setNewClientTelephone("");
                setNewClientAdresse("");
                setIsDialogOpen(false);
              }}>Créer l'inscription</Button>
            </div>
          </DialogContent>
        </Dialog>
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
              {filteredInscriptions.length} inscription{filteredInscriptions.length > 1 ? 's' : ''} trouvée{filteredInscriptions.length > 1 ? 's' : ''} sur {inscriptions.length} total
            </div>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Total inscriptions
                  {(selectedClientFilter !== "all" || selectedFormationFilter !== "all" || selectedPeriodFilter !== "all" || searchTerm) && (
                    <span className="ml-1 text-xs text-blue-600">(filtré)</span>
                  )}
                </p>
                <p className="text-2xl font-bold text-primary">{filteredInscriptions.length}</p>
              </div>
              <GraduationCap className="h-8 w-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Confirmées</p>
                <p className="text-2xl font-bold text-success">
                  {filteredInscriptions.filter(i => i.statut === "Confirmée").length}
                </p>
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
                <p className="text-2xl font-bold text-warning">
                  {filteredInscriptions.filter(i => i.statut === "En attente").length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-warning/60" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total CA</p>
                <p className="text-2xl font-bold text-primary">
                  {filteredInscriptions.reduce((acc, i) => acc + i.prix, 0).toLocaleString()} €
                </p>
              </div>
              <Euro className="h-8 w-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inscriptions List */}
      <div className="space-y-4">
        {filteredInscriptions.map((inscription) => (
          <Card key={inscription.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    {getStatutIcon(inscription.statut)}
                    <h3 className="text-lg font-semibold">{inscription.client}</h3>
                    <Badge className={getStatutColor(inscription.statut)}>
                      {inscription.statut}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                    <div className="flex items-center">
                      <GraduationCap className="h-4 w-4 mr-2 text-primary" />
                      <span>{inscription.formation}</span>
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2 text-primary" />
                      <span>{new Date(inscription.dateFormation).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <div className="flex items-center">
                      <Euro className="h-4 w-4 mr-2 text-primary" />
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold">{inscription.prix.toLocaleString()} €</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-xs"
                          onClick={() => {
                            setEditablePrix(inscription.prix);
                            // Ouvrir un dialog pour modifier le prix
                            const newPrix = prompt(`Modifier le prix pour ${inscription.client} - ${inscription.formation}`, inscription.prix.toString());
                            if (newPrix && !isNaN(parseFloat(newPrix))) {
                              const updatedInscriptions = inscriptions.map(i => 
                                i.id === inscription.id 
                                  ? { ...i, prix: parseFloat(newPrix) }
                                  : i
                              );
                              setInscriptions(updatedInscriptions);
                              localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));
                              
                              // Déclencher un événement pour notifier les autres composants
                              window.dispatchEvent(new StorageEvent('storage', {
                                key: 'inscriptions',
                                newValue: JSON.stringify(updatedInscriptions)
                              }));
                            }
                          }}
                        >
                          ✏️
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-2 text-primary" />
                      <span className="text-xs">{inscription.clientEmail}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
                  <div className="text-right space-y-2">
                    {(() => {
                      const stats = calculateInscriptionStats(inscription, paiements);
                      return (
                        <>
                          <div className="text-sm">
                            <span className="text-muted-foreground">Total payé: </span>
                            <span className="font-semibold text-success">{stats.totalPaye.toLocaleString()} €</span>
                          </div>
                          <div className="text-sm">
                            <span className="text-muted-foreground">Solde: </span>
                            <span className={stats.soldeRestant > 0 ? "font-semibold text-destructive" : "font-semibold text-success"}>
                              {stats.soldeRestant.toLocaleString()} €
                            </span>
                          </div>
                          <Badge className={getPaiementColor(stats.paiementStatut)}>
                            {stats.paiementStatut}
                          </Badge>
                        </>
                      );
                    })()}
                  </div>

                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedInscription(inscription)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { setEditInscription(inscription); setIsEditOpen(true); }}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => { setEditInscription(inscription); setIsDeleteOpen(true); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {inscription.notes && (
                <div className="mt-4 p-3 bg-secondary/50 rounded-lg">
                  <p className="text-sm text-muted-foreground">{inscription.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Inscription Details Modal */}
      {selectedInscription && (() => {
        // Calculer les statistiques en temps réel
        const stats = calculateInscriptionStats(selectedInscription, paiements);
        
        return (
          <Dialog open={!!selectedInscription} onOpenChange={() => setSelectedInscription(null)}>
            <DialogContent className="sm:max-w-[700px]">
              <DialogHeader>
                <DialogTitle>
                  Détails de l'inscription - {selectedInscription.client}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-3">Informations client</h3>
                    <div className="space-y-2 text-sm">
                      <div><strong>Nom:</strong> {selectedInscription.client}</div>
                      <div><strong>Email:</strong> {selectedInscription.clientEmail}</div>
                      <div><strong>Date inscription:</strong> {new Date(selectedInscription.dateInscription).toLocaleDateString('fr-FR')}</div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Formation</h3>
                    <div className="space-y-2 text-sm">
                      <div><strong>Formation:</strong> {selectedInscription.formation}</div>
                      <div><strong>Date formation:</strong> {new Date(selectedInscription.dateFormation).toLocaleDateString('fr-FR')}</div>
                      <div><strong>Statut:</strong> <Badge className={getStatutColor(selectedInscription.statut)}>{selectedInscription.statut}</Badge></div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-3">Paiement</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 text-sm">
                      <div><strong>Prix total:</strong> {selectedInscription.prix.toLocaleString()} €</div>
                      <div><strong>Total payé:</strong> <span className="text-success">{stats.totalPaye.toLocaleString()} €</span></div>
                      <div><strong>Solde restant:</strong> <span className={stats.soldeRestant > 0 ? "text-destructive" : "text-success"}>{stats.soldeRestant.toLocaleString()} €</span></div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div><strong>Modalité paiement:</strong> {selectedInscription.modalitePaiement}</div>
                      <div><strong>Statut paiement:</strong> <Badge className={getPaiementColor(stats.paiementStatut)}>{stats.paiementStatut}</Badge></div>
                      <div><strong>Paiements:</strong> {stats.paiementsPayes}/{stats.nombrePaiements} payés</div>
                    </div>
                  </div>
                </div>
                
                {selectedInscription.notes && (
                  <div>
                    <h3 className="font-semibold mb-3">Notes</h3>
                    <div className="bg-secondary/50 p-3 rounded-lg text-sm">
                      {selectedInscription.notes}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        );
      })()}

      {/* Dialog édition (pré-rempli) */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Modifier l'inscription</DialogTitle>
          </DialogHeader>
          {editInscription && (
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="edit-client">Client</Label>
                <select id="edit-client" value={editInscription.client} onChange={e => setEditInscription({ ...editInscription, client: e.target.value })} className="w-full border rounded-md p-2">
                  {clientOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
    </div>
              <div>
                <Label htmlFor="edit-formation">Formation</Label>
                <select 
                  id="edit-formation" 
                  value={editInscription.formation} 
                  onChange={e => {
                    const formationChoisie = e.target.value;
                    const formationData = getFormationData(formationChoisie);
                    setEditInscription({ 
                      ...editInscription, 
                      formation: formationChoisie,
                      prix: formationData.prix,
                      solde: formationData.prix - editInscription.acompte
                    });
                  }} 
                  className="w-full border rounded-md p-2"
                >
                  {formationOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-dateInscription">Date inscription</Label>
                <Input 
                  id="edit-dateInscription" 
                  type="date" 
                  value={editInscription.dateInscription} 
                  onChange={e => setEditInscription({ ...editInscription, dateInscription: e.target.value })} 
                />
              </div>
              <div>
                <Label htmlFor="edit-dateFormation">Date formation</Label>
                <Input id="edit-dateFormation" type="date" value={editInscription.dateFormation} onChange={e => setEditInscription({ ...editInscription, dateFormation: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="edit-prix">Prix (€) - Modifiable pour prix exceptionnel</Label>
                <Input 
                  id="edit-prix" 
                  type="number" 
                  value={editInscription.prix} 
                  onChange={e => {
                    const nouveauPrix = Number(e.target.value);
                    setEditInscription({ 
                      ...editInscription, 
                      prix: nouveauPrix,
                      solde: nouveauPrix - editInscription.acompte
                    });
                  }} 
                />
              </div>
              <div>
                <Label htmlFor="edit-acompte">Acompte (€)</Label>
                <Input 
                  id="edit-acompte" 
                  type="number" 
                  value={editInscription.acompte} 
                  onChange={e => {
                    const acompte = Number(e.target.value);
                    setEditInscription({ 
                      ...editInscription, 
                      acompte: acompte,
                      solde: editInscription.prix - acompte
                    });
                  }} 
                />
              </div>
              <div>
                <Label htmlFor="edit-solde">Solde (€) - Calculé automatiquement</Label>
                <Input 
                  id="edit-solde" 
                  type="number" 
                  value={editInscription.solde} 
                  disabled 
                  className="bg-gray-100"
                />
              </div>
              <div>
                <Label htmlFor="edit-statut">Statut</Label>
                <select id="edit-statut" value={editInscription.statut} onChange={e => setEditInscription({ ...editInscription, statut: e.target.value })} className="w-full border rounded-md p-2">
                  {statutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-paiementStatut">Statut paiement</Label>
                <select id="edit-paiementStatut" value={editInscription.paiementStatut} onChange={e => setEditInscription({ ...editInscription, paiementStatut: e.target.value })} className="w-full border rounded-md p-2">
                  {paiementStatutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-modalitePaiement">Modalité paiement</Label>
                                  <select id="edit-modalitePaiement" value={editInscription.modalitePaiement} onChange={e => setEditInscription({ ...editInscription, modalitePaiement: e.target.value })} className="w-full border rounded-md p-2">
                    {modaliteOptions().map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
              </div>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea id="edit-notes" value={editInscription.notes} onChange={e => setEditInscription({ ...editInscription, notes: e.target.value })} />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const oldInscription = inscriptions.find(i => i.id === editInscription.id);
              const updatedInscriptions = inscriptions.map(i => i.id === editInscription.id ? editInscription : i);
              setInscriptions(updatedInscriptions);
              localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));

              // SYNCHRONISATION - Mettre à jour les paiements si l'acompte a changé
              if (oldInscription && oldInscription.acompte !== editInscription.acompte) {
                const updatedPaiements = paiements.map(p => {
                  if (p.client === editInscription.client && 
                      p.formation === editInscription.formation && 
                      p.typePaiement === "Acompte") {
                    return {
                      ...p,
                      montant: editInscription.acompte,
                      statut: editInscription.acompte > 0 ? "Payé" : "En attente"
                    };
                  }
                  return p;
                });
                setPaiements(updatedPaiements);
                localStorage.setItem('paiements', JSON.stringify(updatedPaiements));
              }

              // SYNCHRONISATION - Mettre à jour le total dépense du client si le prix a changé
              if (oldInscription && oldInscription.prix !== editInscription.prix) {
                const differencePrix = editInscription.prix - oldInscription.prix;
                const updatedClients = clients.map(c => {
                  const clientFullName = `${c.prenom} ${c.nom}`;
                  if (clientFullName === editInscription.client) {
                    return {
                      ...c,
                      totalDepense: (c.totalDepense || 0) + differencePrix
                    };
                  }
                  return c;
                });
                setClients(updatedClients);
                localStorage.setItem('clients', JSON.stringify(updatedClients));
              }

              setIsEditOpen(false);
              setEditInscription(null);
            }}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog suppression */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Supprimer l'inscription</DialogTitle>
          </DialogHeader>
          <div>Voulez-vous vraiment supprimer cette inscription ?</div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => {
              const inscriptionToDelete = inscriptions.find(i => i.id === editInscription.id);
              const updatedInscriptions = inscriptions.filter(i => i.id !== editInscription.id);
              setInscriptions(updatedInscriptions);
              localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));

              // SYNCHRONISATION - Supprimer le paiement d'acompte associé
              if (inscriptionToDelete) {
                const updatedPaiements = paiements.filter(p => 
                  !(p.client === inscriptionToDelete.client && 
                    p.formation === inscriptionToDelete.formation && 
                    p.typePaiement === "Acompte")
                );
                setPaiements(updatedPaiements);
                localStorage.setItem('paiements', JSON.stringify(updatedPaiements));

                // SYNCHRONISATION - Diminuer le nombre d'inscrits dans la formation
                const updatedFormations = formations.map(f => {
                  if (f.nom === inscriptionToDelete.formation) {
                    return {
                      ...f,
                      inscrits: Math.max(0, (f.inscrits || 0) - 1)
                    };
                  }
                  return f;
                });
                setFormations(updatedFormations);
                localStorage.setItem('formations', JSON.stringify(updatedFormations));

                // SYNCHRONISATION - Retirer la formation de la liste du client et ajuster le total
                const updatedClients = clients.map(c => {
                  const clientFullName = `${c.prenom} ${c.nom}`;
                  if (clientFullName === inscriptionToDelete.client) {
                    return {
                      ...c,
                      formations: (c.formations || []).filter(f => f !== inscriptionToDelete.formation),
                      totalDepense: Math.max(0, (c.totalDepense || 0) - inscriptionToDelete.prix)
                    };
                  }
                  return c;
                });
                setClients(updatedClients);
                localStorage.setItem('clients', JSON.stringify(updatedClients));
              }

              setIsDeleteOpen(false);
              setEditInscription(null);
            }}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Import */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Import d'inscriptions</DialogTitle>
            <DialogDescription>
              Importez des inscriptions depuis un fichier CSV ou Excel.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {/* Zone de téléchargement du gabarit */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">Télécharger le gabarit</h4>
                  <p className="text-sm text-blue-700">Téléchargez le modèle CSV pour voir le format attendu</p>
                </div>
                <Button onClick={downloadTemplate} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Télécharger
                </Button>
              </div>
            </div>

            {/* Zone de sélection de fichier */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileImport}
                className="hidden"
                id="file-import-inscriptions"
              />
              <label htmlFor="file-import-inscriptions" className="cursor-pointer">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-gray-600">
                  Cliquez pour sélectionner un fichier ou glissez-déposez
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Formats acceptés : CSV, Excel (.xlsx, .xls)
                </p>
              </label>
            </div>

            {/* Aperçu des données importées */}
            {importedData.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-2">
                  Données importées ({importedData.length} inscriptions)
                </h4>
                <div className="max-h-40 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-1">Prénom</th>
                        <th className="text-left p-1">Nom</th>
                        <th className="text-left p-1">Formation</th>
                        <th className="text-left p-1">Acompte</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importedData.slice(0, 5).map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="p-1">{item.prenom}</td>
                          <td className="p-1">{item.nom}</td>
                          <td className="p-1">{item.formation}</td>
                          <td className="p-1">{item.acompte}€</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {importedData.length > 5 && (
                    <p className="text-xs text-green-700 mt-2">
                      ... et {importedData.length - 5} autres inscriptions
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Liste des erreurs */}
            {importErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-900 mb-2">
                  Erreurs détectées ({importErrors.length})
                </h4>
                <div className="max-h-40 overflow-y-auto">
                  <ul className="text-sm text-red-700 space-y-1">
                    {importErrors.map((error, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-red-500 mr-2">•</span>
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={cancelImport}>
              Annuler
            </Button>
            {importedData.length > 0 && (
              <Button onClick={confirmImport} className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="h-4 w-4 mr-2" />
                Confirmer l'import ({importedData.length} inscriptions)
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inscriptions;