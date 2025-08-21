import { useState, useEffect } from "react";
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
  Phone, 
  Mail,
  MapPin,
  Calendar,
  Euro,
  FileText,
  Table as TableIcon,
  Grid,
  Trash2,
  Upload,
  Download,
  CheckCircle,
  AlertTriangle,
  Users,
  Briefcase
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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Devis } from "@/components/Invoice";
import { generateSimpleReference, exportToCSV } from "@/lib/utils";
import { useMetierTypes } from "@/hooks/useMetierTypes";
import { useAppConfig } from "@/hooks/useAppConfig";
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

const Clients = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const { config } = useAppConfig();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any>(null);
  // Charger les données depuis localStorage ou utiliser un tableau vide
  const [clients, setClients] = useState(() => {
    const savedClients = localStorage.getItem('clients');
    return savedClients ? JSON.parse(savedClients) : [];
  });

  // États pour l'édition et la suppression
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editClient, setEditClient] = useState<any>(null);

  // États pour l'import de fichiers
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importedData, setImportedData] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isConfirmImportOpen, setIsConfirmImportOpen] = useState(false);

  // États pour la génération de devis
  const [isDevisDialogOpen, setIsDevisDialogOpen] = useState(false);
  const [selectedClientForDevis, setSelectedClientForDevis] = useState<any>(null);
  const [selectedFormationForDevis, setSelectedFormationForDevis] = useState<any>(null);
  const { getMetierOptions, getDefaultMetier } = useMetierTypes();
  const [selectedMetier, setSelectedMetier] = useState<string>(getDefaultMetier());
  const [selectedPays, setSelectedPays] = useState<string>("France");
  const [selectedDepartement, setSelectedDepartement] = useState<string>("");

  // Synchroniser les données avec localStorage
  useEffect(() => {
    const handleStorageChange = () => {
      const savedClients = localStorage.getItem('clients');
      if (savedClients) {
        setClients(JSON.parse(savedClients));
      }
    };

    const handleConfigChange = (event: CustomEvent) => {
      if (event.detail?.type === 'metierTypes') {
        // Forcer la mise à jour des sélecteurs de métier
        setSelectedMetier(getDefaultMetier());
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('configChange', handleConfigChange as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('configChange', handleConfigChange as EventListener);
    };
  }, [getDefaultMetier]);

  // Gabarit pour l'import - basé sur le formulaire d'ajout
  const clientTemplate = [
    {
      prenom: "Marie",
      nom: "Dubois",
      email: "marie.dubois@email.com",
      telephone: "06 12 34 56 78",
      adresse: "123 Rue de la Paix",
      ville: "Paris",
      codePostal: "75001",
      departement: "75",
      pays: "France",
      metier: "Infirmier/Infirmière",
      notes: "Cliente VIP, très satisfaite des formations"
    }
  ];

  // Colonnes obligatoires pour l'import
  const requiredColumns = ['prenom', 'nom', 'email', 'telephone', 'adresse', 'ville', 'codePostal', 'departement', 'pays', 'metier'];

  // Fonction pour télécharger le gabarit
  const downloadTemplate = () => {
    // Créer le contenu CSV manuellement avec gestion optimisée des accents
    const headers = ['Prénom', 'Nom', 'Email', 'Téléphone', 'Adresse', 'Ville', 'Code postal', 'Département', 'Pays', 'Métier', 'Notes'];
    const csvContent = [
      headers.join(','),
      ...clientTemplate.map(row => 
        headers.map(header => {
          const value = row[header.toLowerCase()] || '';
          const escapedCell = String(value).replace(/"/g, '""');
          return `"${escapedCell}"`;
        }).join(',')
      )
    ].join('\r\n');

    // Ajouter le BOM UTF-8 pour Excel
    const BOM = '\uFEFF';
    const csvWithBOM = BOM + csvContent;
    
    const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'gabarit_clients.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Fonction unifiée pour exporter les clients en CSV
  const exportClientsToCSV = () => {
    if (clients.length === 0) {
      alert('Aucun client à exporter');
      return;
    }

    // Vérifier l'intégrité des données avant export
    const clientsWithIssues = clients.filter(client => !client.prenom || !client.nom);
    if (clientsWithIssues.length > 0) {
      console.warn('Clients avec données manquantes:', clientsWithIssues);
      if (!confirm(`Attention: ${clientsWithIssues.length} client(s) ont des données manquantes. Continuer l'export ?`)) {
        return;
      }
    }

    // En-têtes avec accents corrects
    const headers = [
      'Prénom',
      'Nom', 
      'Email',
      'Téléphone',
      'Adresse',
      'Ville',
      'Code postal',
      'Département',
      'Pays',
      'Métier',
      'Statut',
      'Date d\'inscription',
      'Dernière activité',
      'Total dépensé (€)',
      'Nombre de formations',
      'Formations suivies',
      'Notes'
    ];

    // Préparer les lignes de données avec vérification
    const rows = clients.map(client => {
      // Vérifier que les données essentielles existent
      if (!client.prenom || !client.nom) {
        console.warn(`Client avec ID ${client.id} a des données manquantes:`, client);
      }
      
      return [
        client.prenom || 'N/A',
        client.nom || 'N/A',
        client.email || 'N/A',
        client.telephone || 'N/A',
        client.adresse || 'N/A',
        client.ville || 'N/A',
        client.codePostal || 'N/A',
        client.departement || 'N/A',
        client.pays || 'France',
        client.metier || 'N/A',
        client.statut || 'Nouveau',
        client.dateInscription || new Date().toISOString().slice(0, 10),
        client.derniereActivite || new Date().toISOString().slice(0, 10),
        client.totalDepense || 0,
        client.formations ? client.formations.length : 0,
        client.formations && client.formations.length > 0 ? client.formations.join('; ') : 'Aucune',
        client.notes || ''
      ];
    });

    // Créer le contenu CSV manuellement avec gestion optimisée des accents
    const csvContent = [
      headers.join(','),
      ...rows.map(row => 
        row.map(cell => {
          // Échapper les guillemets et préserver les accents
          const escapedCell = String(cell).replace(/"/g, '""');
          return `"${escapedCell}"`;
        }).join(',')
      )
    ].join('\r\n'); // Utiliser \r\n pour une meilleure compatibilité Excel

    // Ajouter le BOM UTF-8 pour Excel
    const BOM = '\uFEFF';
    const csvWithBOM = BOM + csvContent;
    
    // Créer et télécharger le fichier avec l'encodage correct
    const blob = new Blob([csvWithBOM], { 
      type: 'text/csv;charset=utf-8' 
    });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `clients_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    // Notification de succès
    alert(`Export terminé avec succès ! ${clients.length} clients exportés.`);
  };

  // Fonction pour gérer l'import de fichiers
  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      
      if (file.name.endsWith('.csv')) {
        Papa.parse(content, {
          header: true,
          encoding: 'UTF-8',
          complete: (results) => {
            validateAndProcessData(results.data);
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
          validateAndProcessData(data);
        } catch (error) {
          setImportErrors([`Erreur Excel: ${error}`]);
        }
      }
    };
    
    // Utiliser readAsText pour les CSV pour mieux gérer les accents
    if (file.name.endsWith('.csv')) {
      reader.readAsText(file, 'UTF-8');
    } else {
      reader.readAsBinaryString(file);
    }
  };

  // Fonction pour valider et traiter les données importées
  const validateAndProcessData = (data: any[]) => {
    const errors: string[] = [];
    const validData: any[] = [];
    const skippedRows: number[] = [];

    data.forEach((row, index) => {
      const rowNumber = index + 2; // +2 car l'en-tête est la ligne 1 et l'index commence à 0
      let hasError = false;
      
      // Nettoyer et normaliser les données
      const cleanRow: any = {};
      Object.keys(row).forEach(key => {
        const value = row[key];
        if (typeof value === 'string') {
          // Nettoyer les espaces et normaliser les caractères
          cleanRow[key] = value.trim().replace(/\s+/g, ' ');
        } else {
          cleanRow[key] = value;
        }
      });
      
      // Vérifier les colonnes obligatoires
      const missingColumns = requiredColumns.filter(col => !cleanRow[col] || cleanRow[col] === '');
      if (missingColumns.length > 0) {
        errors.push(`Ligne ${rowNumber}: Colonnes manquantes: ${missingColumns.join(', ')}`);
        skippedRows.push(rowNumber);
        hasError = true;
      }

      // Valider l'email seulement si les colonnes obligatoires sont présentes
      if (!hasError) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanRow.email)) {
          errors.push(`Ligne ${rowNumber}: Email invalide: ${cleanRow.email}`);
          skippedRows.push(rowNumber);
          hasError = true;
        }
      }

      // Vérifier si l'email existe déjà seulement si l'email est valide
      if (!hasError) {
        const existingClient = clients.find((c: any) => c.email.toLowerCase() === cleanRow.email.toLowerCase());
        if (existingClient) {
          errors.push(`Ligne ${rowNumber}: Email déjà existant: ${cleanRow.email}`);
          skippedRows.push(rowNumber);
          hasError = true;
        }
      }

      // Ajouter les données valides seulement si aucune erreur
      if (!hasError) {
        validData.push({
          prenom: cleanRow.prenom || '',
          nom: cleanRow.nom || '',
          email: cleanRow.email.toLowerCase(),
          telephone: cleanRow.telephone || '',
          adresse: cleanRow.adresse || '',
          ville: cleanRow.ville || '',
          codePostal: cleanRow.codePostal || '',
          departement: cleanRow.departement || '',
          pays: cleanRow.pays || 'France',
          metier: cleanRow.metier || getDefaultMetier(),
          notes: cleanRow.notes || "",
          dateInscription: new Date().toISOString().slice(0, 10),
          formations: [],
          totalDepense: 0,
          statut: "Nouveau",
          derniereActivite: new Date().toISOString().slice(0, 10)
        });
      }
    });

    // Ajouter un résumé des lignes ignorées
    if (skippedRows.length > 0) {
      errors.unshift(`⚠️ ${skippedRows.length} ligne(s) ignorée(s) à cause d'erreurs (lignes: ${skippedRows.join(', ')})`);
    }

    setImportErrors(errors);
    setImportedData(validData);
  };

  // Fonction pour confirmer l'import
  const confirmImport = () => {
    if (importedData.length > 0) {
      const newClients = [...clients, ...importedData.map((client, index) => ({
        ...client,
        id: Math.max(0, ...clients.map(c => c.id)) + index + 1
      }))];
      
      setClients(newClients);
      localStorage.setItem('clients', JSON.stringify(newClients));
      
      // Déclencher un événement pour notifier les autres composants
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'clients',
        newValue: JSON.stringify(newClients)
      }));
      
      setImportedData([]);
      setImportErrors([]);
      setIsImportOpen(false);
      setIsConfirmImportOpen(true);
    }
  };

  // Fonction pour annuler l'import
  const cancelImport = () => {
    setImportedData([]);
    setImportErrors([]);
    setIsImportOpen(false);
    setIsConfirmImportOpen(false);
  };

  // Fonction pour générer un devis
  const generateDevis = (client: any, formation: any) => {
    setSelectedClientForDevis(client);
    setSelectedFormationForDevis(formation);
    setIsDevisDialogOpen(true);
  };

  // Fonction pour fermer le dialog de devis
  const closeDevisDialog = () => {
    setIsDevisDialogOpen(false);
    setSelectedClientForDevis(null);
    setSelectedFormationForDevis(null);
  };

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case "Actif":
        return "bg-success text-success-foreground";
      case "En cours":
        return "bg-warning text-warning-foreground";
      case "Nouveau":
        return "bg-primary text-primary-foreground";
      case "Inactif":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const filteredClients = clients.filter(client =>
    `${client.prenom} ${client.nom}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.formations.some(f => f.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const clientColumns = [
    {
      key: "nom_complet",
      label: "Nom",
      sortable: true,
      render: (value: any, row: any) => (
        <div className="flex items-center space-x-2">
          <div>
            <div className="font-medium">{row.prenom} {row.nom}</div>
            <div className="text-sm text-muted-foreground">{row.email}</div>
          </div>
        </div>
      )
    },
    {
      key: "telephone",
      label: "Téléphone",
      sortable: true,
    },
    {
      key: "statut",
      label: "Statut",
      sortable: true,
      render: (value: string) => (
        <Badge className={getStatusColor(value)}>
          {value}
        </Badge>
      )
    },
    {
      key: "formations",
      label: "Formations",
      render: (value: string[]) => (
        <div className="flex flex-wrap gap-1">
          {value.slice(0, 2).map((formation, index) => (
            <Badge key={index} variant="outline" className="text-xs">
              {formation}
            </Badge>
          ))}
          {value.length > 2 && (
            <Badge variant="outline" className="text-xs">
              +{value.length - 2}
            </Badge>
          )}
        </div>
      )
    },
    {
      key: "totalDepense",
      label: "Total dépensé",
      sortable: true,
      render: (value: number) => (
        <span className="font-semibold text-primary">{value.toLocaleString()} €</span>
      )
    },
    {
      key: "dateInscription",
      label: "Inscrit le",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString('fr-FR')
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Clients</h1>
          <p className="text-muted-foreground">Gérez votre base clients et leur historique</p>
          {clients.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600">Sauvegarde automatique activée</span>
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button onClick={downloadTemplate} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Gabarit
          </Button>
          <Button onClick={exportClientsToCSV} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exporter CSV
          </Button>
          <Button onClick={() => setIsImportOpen(true)} variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Importer
          </Button>
          <Button 
            onClick={() => setIsDevisDialogOpen(true)}
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            <FileText className="h-4 w-4 mr-2" />
            Générer Devis
          </Button>
          <Button 
            onClick={() => {
              localStorage.setItem('clients', JSON.stringify(clients));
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
              if (confirm('Êtes-vous sûr de vouloir effacer toutes les données ? Cette action est irréversible.')) {
                setClients([]);
                localStorage.removeItem('clients');
                alert('Toutes les données ont été effacées.');
              }
            }} 
            variant="outline"
            className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Effacer tout
          </Button>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary hover:bg-primary-dark shadow-glow">
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Client
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Ajouter un nouveau client</DialogTitle>
              <DialogDescription>
                Renseignez les informations du client
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="prenom">Prénom</Label>
                  <Input id="prenom" placeholder="Prénom" />
                </div>
                <div>
                  <Label htmlFor="nom">Nom</Label>
                  <Input id="nom" placeholder="Nom" />
                </div>
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="Email" />
              </div>
              <div>
                <Label htmlFor="telephone">Téléphone</Label>
                <Input id="telephone" placeholder="Téléphone" />
              </div>
              <div>
                <Label htmlFor="adresse">Adresse</Label>
                <Textarea id="adresse" placeholder="Adresse complète" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="ville">Ville</Label>
                  <Input id="ville" placeholder="Ville" />
                </div>
                <div>
                  <Label htmlFor="codePostal">Code postal</Label>
                  <Input id="codePostal" placeholder="Code postal" />
                </div>
                <div>
                  <Label htmlFor="departement">Département</Label>
                  <Input id="departement" placeholder="N° département" />
                </div>
              </div>
              <div>
                <Label htmlFor="pays">Pays</Label>
                <Select value={selectedPays} onValueChange={setSelectedPays}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un pays" />
                  </SelectTrigger>
                  <SelectContent>
                    {(config.paysList || ["France", "Belgique", "Suisse", "Luxembourg", "Canada", "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"]).map((pays) => (
                      <SelectItem key={pays} value={pays}>{pays}</SelectItem>
                    ))}
                    <SelectItem value="Autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="metier">Métier</Label>
                <Select value={selectedMetier} onValueChange={setSelectedMetier}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un métier" />
                  </SelectTrigger>
                  <SelectContent>
                    {getMetierOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" placeholder="Notes sur le client" />
              </div>
            </div>
            <div className="flex justify-end space-x-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
                <Button onClick={() => {
                  const prenom = (document.getElementById('prenom') as HTMLInputElement)?.value || "";
                  const nom = (document.getElementById('nom') as HTMLInputElement)?.value || "";
                  const email = (document.getElementById('email') as HTMLInputElement)?.value || "";
                  const telephone = (document.getElementById('telephone') as HTMLInputElement)?.value || "";
                  const adresse = (document.getElementById('adresse') as HTMLTextAreaElement)?.value || "";
                  const ville = (document.getElementById('ville') as HTMLInputElement)?.value || "";
                  const codePostal = (document.getElementById('codePostal') as HTMLInputElement)?.value || "";
                  const departement = (document.getElementById('departement') as HTMLInputElement)?.value || "";
                  const pays = selectedPays;
                  const metier = selectedMetier;
                  const notes = (document.getElementById('notes') as HTMLTextAreaElement)?.value || "";
                  const newClient = {
                    id: Math.max(0, ...clients.map(c => c.id)) + 1,
                    nom,
                    prenom,
                    email,
                    telephone,
                    adresse,
                    ville,
                    codePostal,
                    departement,
                    pays,
                    metier: metier as "Infirmier/Infirmière" | "Praticien/Praticienne" | "Autres",
                    dateInscription: new Date().toISOString().slice(0, 10),
                    formations: [],
                    totalDepense: 0,
                    statut: "Nouveau",
                    derniereActivite: new Date().toISOString().slice(0, 10),
                    notes
                  };
                  const newClients = [...clients, newClient];
                  setClients(newClients);
                  // Sauvegarder dans localStorage
                  localStorage.setItem('clients', JSON.stringify(newClients));
                  
                  // Déclencher un événement pour notifier les autres composants
                  window.dispatchEvent(new StorageEvent('storage', {
                    key: 'clients',
                    newValue: JSON.stringify(newClients)
                  }));
                  
                  setIsDialogOpen(false);
                }}>Ajouter le client</Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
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
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Rechercher un client..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Clients Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredClients.map((client) => (
              <Card key={client.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">
                        {client.prenom} {client.nom}
                      </CardTitle>
                      <Badge className={getStatusColor(client.statut)}>
                        {client.statut}
                      </Badge>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedClient(client)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => { setEditClient(client); setIsEditOpen(true); }}>
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => { setEditClient(client); setIsDeleteOpen(true); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-primary" />
                      <span>{client.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 mr-2 text-primary" />
                      <span>{client.telephone}</span>
                    </div>
                    <div className="flex items-start">
                      <MapPin className="h-4 w-4 mr-2 text-primary mt-0.5" />
                      <span className="text-xs">
                        {client.adresse}
                        {client.ville && `, ${client.ville}`}
                        {client.codePostal && ` ${client.codePostal}`}
                        {client.departement && ` (${client.departement})`}
                        {client.pays && client.pays !== 'France' && `, ${client.pays}`}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <Briefcase className="h-4 w-4 mr-2 text-primary" />
                      <span className="text-xs">{client.metier || "Non renseigné"}</span>
                    </div>
                  </div>

                  <div className="border-t pt-3 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total dépensé:</span>
                      <span className="font-semibold text-primary">{client.totalDepense.toLocaleString()} €</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Formations:</span>
                      <span>{client.formations.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Inscrit le:</span>
                      <span>{new Date(client.dateInscription).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>

                  {client.formations.length > 0 && (
                    <div className="border-t pt-3">
                      <div className="text-sm font-medium mb-2">Formations suivies:</div>
                    <div className="flex flex-wrap gap-1">
                      {client.formations.map((formation, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {formation}
                        </Badge>
                      ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="table" className="space-y-6">
          <DataTable
            data={filteredClients}
            columns={clientColumns}
            onEdit={(client) => { setEditClient(client); setIsEditOpen(true); }}
            onDelete={(client) => { setEditClient(client); setIsDeleteOpen(true); }}
          />
        </TabsContent>
      </Tabs>

      {/* Dialog de détails du client */}
      {selectedClient && (
        <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle>Détails du client - {selectedClient.prenom} {selectedClient.nom}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-3">Informations personnelles</h3>
                  <div className="space-y-2 text-sm">
                    <div><strong>Nom complet:</strong> {selectedClient.prenom} {selectedClient.nom}</div>
                    <div><strong>Email:</strong> {selectedClient.email}</div>
                    <div><strong>Téléphone:</strong> {selectedClient.telephone}</div>
                    <div><strong>Métier:</strong> {selectedClient.metier || "Non renseigné"}</div>
                    <div><strong>Adresse:</strong> {selectedClient.adresse}</div>
                    <div><strong>Ville:</strong> {selectedClient.ville || "Non renseignée"}</div>
                    <div><strong>Code postal:</strong> {selectedClient.codePostal || "Non renseigné"}</div>
                    <div><strong>Département:</strong> {selectedClient.departement || "Non renseigné"}</div>
                    <div><strong>Pays:</strong> {selectedClient.pays || "France"}</div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-3">Informations commerciales</h3>
                  <div className="space-y-2 text-sm">
                    <div><strong>Statut:</strong> <Badge className={getStatusColor(selectedClient.statut)}>{selectedClient.statut}</Badge></div>
                    <div><strong>Date d'inscription:</strong> {new Date(selectedClient.dateInscription).toLocaleDateString('fr-FR')}</div>
                    <div><strong>Dernière activité:</strong> {new Date(selectedClient.derniereActivite).toLocaleDateString('fr-FR')}</div>
                    <div><strong>Total dépensé:</strong> <span className="font-semibold text-primary">{selectedClient.totalDepense.toLocaleString()} €</span></div>
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="font-semibold mb-3">Formations suivies</h3>
                {selectedClient.formations.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedClient.formations.map((formation: string, index: number) => (
                      <Badge key={index} variant="outline">
                        {formation}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Aucune formation suivie</p>
                )}
              </div>
              
              {selectedClient.notes && (
                <div>
                  <h3 className="font-semibold mb-3">Notes</h3>
                  <div className="bg-secondary/50 p-3 rounded-lg text-sm">
                    {selectedClient.notes}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog d'édition du client */}
      {editClient && (
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Modifier le client - {editClient.prenom} {editClient.nom}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-prenom">Prénom</Label>
                  <Input 
                    id="edit-prenom" 
                    defaultValue={editClient.prenom}
                    onChange={(e) => setEditClient({ ...editClient, prenom: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-nom">Nom</Label>
                  <Input 
                    id="edit-nom" 
                    defaultValue={editClient.nom}
                    onChange={(e) => setEditClient({ ...editClient, nom: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input 
                  id="edit-email" 
                  type="email" 
                  defaultValue={editClient.email}
                  onChange={(e) => setEditClient({ ...editClient, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-telephone">Téléphone</Label>
                <Input 
                  id="edit-telephone" 
                  defaultValue={editClient.telephone}
                  onChange={(e) => setEditClient({ ...editClient, telephone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-metier">Métier</Label>
                <Select 
                  value={editClient.metier || getDefaultMetier()} 
                  onValueChange={(value) => setEditClient({ ...editClient, metier: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un métier" />
                  </SelectTrigger>
                  <SelectContent>
                    {getMetierOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-adresse">Adresse</Label>
                <Textarea 
                  id="edit-adresse" 
                  defaultValue={editClient.adresse}
                  onChange={(e) => setEditClient({ ...editClient, adresse: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="edit-ville">Ville</Label>
                  <Input 
                    id="edit-ville" 
                    defaultValue={editClient.ville}
                    onChange={(e) => setEditClient({ ...editClient, ville: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-codePostal">Code postal</Label>
                  <Input 
                    id="edit-codePostal" 
                    defaultValue={editClient.codePostal}
                    onChange={(e) => setEditClient({ ...editClient, codePostal: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-departement">Département</Label>
                  <Input 
                    id="edit-departement" 
                    defaultValue={editClient.departement}
                    onChange={(e) => setEditClient({ ...editClient, departement: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-pays">Pays</Label>
                <Select 
                  value={editClient.pays || "France"} 
                  onValueChange={(value) => setEditClient({ ...editClient, pays: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un pays" />
                  </SelectTrigger>
                  <SelectContent>
                    {(config.paysList || ["France", "Belgique", "Suisse", "Luxembourg", "Canada", "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"]).map((pays) => (
                      <SelectItem key={pays} value={pays}>{pays}</SelectItem>
                    ))}
                    <SelectItem value="Autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-statut">Statut</Label>
                <select 
                  id="edit-statut" 
                  className="w-full border rounded-md p-2"
                  defaultValue={editClient.statut}
                  onChange={(e) => setEditClient({ ...editClient, statut: e.target.value })}
                >
                  <option value="Nouveau">Nouveau</option>
                  <option value="Actif">Actif</option>
                  <option value="En cours">En cours</option>
                  <option value="Inactif">Inactif</option>
                </select>
              </div>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea 
                  id="edit-notes" 
                  defaultValue={editClient.notes}
                  onChange={(e) => setEditClient({ ...editClient, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4">
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => {
                const updatedClients = clients.map(c => c.id === editClient.id ? editClient : c);
                setClients(updatedClients);
                localStorage.setItem('clients', JSON.stringify(updatedClients));
                
                // Déclencher un événement pour notifier les autres composants
                window.dispatchEvent(new StorageEvent('storage', {
                  key: 'clients',
                  newValue: JSON.stringify(updatedClients)
                }));
                
                setIsEditOpen(false);
                setEditClient(null);
              }}>
                Enregistrer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog de suppression */}
      {editClient && (
        <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Supprimer le client</DialogTitle>
            </DialogHeader>
            <div>
              Êtes-vous sûr de vouloir supprimer le client <strong>{editClient.prenom} {editClient.nom}</strong> ?
              <br />
              <span className="text-sm text-muted-foreground">Cette action est irréversible.</span>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
                Annuler
              </Button>
              <Button 
                variant="destructive" 
                onClick={() => {
                  const updatedClients = clients.filter(c => c.id !== editClient.id);
                  setClients(updatedClients);
                  localStorage.setItem('clients', JSON.stringify(updatedClients));
                  
                  // Déclencher un événement pour notifier les autres composants
                  window.dispatchEvent(new StorageEvent('storage', {
                    key: 'clients',
                    newValue: JSON.stringify(updatedClients)
                  }));
                  
                  setIsDeleteOpen(false);
                  setEditClient(null);
                }}
              >
                Supprimer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Dialog d'import de fichiers */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
            <DialogTitle>Import de clients</DialogTitle>
            <DialogDescription>
              Importez des clients depuis un fichier CSV ou Excel.
            </DialogDescription>
            </DialogHeader>
          <div className="flex flex-col gap-4">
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
                  {importedData.length} clients prêts à être importés
                  </div>
                <div className="text-xs text-green-600">
                  Colonnes détectées: {Object.keys(importedData[0]).join(', ')}
                </div>
                {/* Aperçu des données */}
                <div className="mt-3">
                  <p className="text-xs font-medium text-green-700 mb-2">Aperçu des données valides :</p>
                  <div className="max-h-32 overflow-y-auto">
                    {importedData.slice(0, 3).map((client, index) => (
                      <div key={index} className="text-xs text-green-600 bg-green-100 p-2 rounded mb-1">
                        {client.prenom} {client.nom} - {client.email}
                      </div>
                    ))}
                    {importedData.length > 3 && (
                      <div className="text-xs text-green-600 italic">
                        ... et {importedData.length - 3} autres clients
                      </div>
                    )}
                  </div>
                </div>
                {importErrors.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-green-200">
                    <p className="text-xs text-green-700 font-medium">
                      ⚠️ Certaines lignes ont été ignorées à cause d'erreurs, mais les données valides peuvent être importées.
                    </p>
                  </div>
                )}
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
                    <div key={index} className={`text-xs mb-1 ${error.startsWith('⚠️') ? 'text-orange-600 font-medium' : 'text-red-600'}`}>
                      • {error}
                    </div>
                  ))}
                </div>
                {importedData.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-red-200">
                    <p className="text-xs text-red-700 font-medium">
                      💡 Vous pouvez importer les {importedData.length} clients valides malgré ces erreurs.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Boutons d'action */}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={cancelImport}>
                Annuler
              </Button>
              <Button 
                onClick={confirmImport} 
                disabled={importedData.length === 0}
                className={importedData.length > 0 ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {importedData.length === 0 ? "Importer" : `Confirmer l'import (${importedData.length} clients)`}
              </Button>
                  </div>
                </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmation d'import */}
      <Dialog open={isConfirmImportOpen} onOpenChange={setIsConfirmImportOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirmation d'import</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <div className="flex items-center text-green-500 text-sm">
              <CheckCircle className="h-4 w-4 mr-2" />
              {importedData.length} clients importés avec succès.
            </div>
            {importErrors.length > 0 && (
              <div className="flex items-center text-red-500 text-sm">
                <AlertTriangle className="h-4 w-4 mr-2" />
                {importErrors.length} erreurs détectées.
                </div>
              )}
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={cancelImport}>Annuler</Button>
            <Button onClick={confirmImport}>OK</Button>
            </div>
          </DialogContent>
        </Dialog>

      {/* Statistics */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Statistiques Clients</CardTitle>
        </CardHeader>
        <CardContent>
          {clients.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground mb-4">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Aucun client enregistré</p>
                <p className="text-sm">Importez des clients ou ajoutez-en manuellement</p>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">{clients.length}</div>
              <div className="text-sm text-muted-foreground">Total clients</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {clients.filter(c => c.statut === "Actif").length}
              </div>
              <div className="text-sm text-muted-foreground">Clients actifs</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {Math.round(clients.reduce((acc, c) => acc + c.totalDepense, 0)).toLocaleString()} €
              </div>
              <div className="text-sm text-muted-foreground">CA total</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">
                  {clients.length > 0 ? Math.round(clients.reduce((acc, c) => acc + c.totalDepense, 0) / clients.length).toLocaleString() : 0} €
              </div>
              <div className="text-sm text-muted-foreground">Panier moyen</div>
            </div>
          </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Génération de Devis */}
      <Dialog open={isDevisDialogOpen} onOpenChange={setIsDevisDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-600">
              <FileText className="h-5 w-5" />
              Générer un devis
            </DialogTitle>
            <DialogDescription>
              Créez un devis PDF pour un client sur une formation
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="client-select">Sélectionner un client</Label>
              <Select onValueChange={(value) => {
                const clients = JSON.parse(localStorage.getItem('clients') || '[]');
                const selectedClient = clients.find((c: any) => c.id === parseInt(value));
                setSelectedClientForDevis(selectedClient);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un client..." />
                </SelectTrigger>
                <SelectContent>
                  {(() => {
                    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
                    return clients.map((client: any) => (
                      <SelectItem key={client.id} value={client.id.toString()}>
                        {client.prenom} {client.nom} - {client.email}
                      </SelectItem>
                    ));
                  })()}
                </SelectContent>
              </Select>
              {(() => {
                const clients = JSON.parse(localStorage.getItem('clients') || '[]');
                if (clients.length === 0) {
                  return (
                    <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        <strong>Aucun client enregistré.</strong> Veuillez d'abord ajouter un client dans cette page.
                      </p>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {selectedClientForDevis && (
              <div>
                <Label htmlFor="formation-select">Sélectionner une formation</Label>
                <Select onValueChange={(value) => {
                  const formations = JSON.parse(localStorage.getItem('formations') || '[]');
                  const selectedFormation = formations.find((f: any) => f.id === parseInt(value));
                  setSelectedFormationForDevis(selectedFormation);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir une formation..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(() => {
                      const formations = JSON.parse(localStorage.getItem('formations') || '[]');
                      return formations.filter((f: any) => f.statut !== "Annulée").map((formation: any) => (
                        <SelectItem key={formation.id} value={formation.id.toString()}>
                          {formation.nom} - {formation.prix.toLocaleString()}€
                        </SelectItem>
                      ));
                    })()}
                  </SelectContent>
                </Select>
                {(() => {
                  const formations = JSON.parse(localStorage.getItem('formations') || '[]');
                  const activeFormations = formations.filter((f: any) => f.statut !== "Annulée");
                  if (activeFormations.length === 0) {
                    return (
                      <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-sm text-yellow-800">
                          <strong>Aucune formation active.</strong> Veuillez d'abord créer une formation dans la page "Formations".
                        </p>
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
            )}

            {selectedClientForDevis && selectedFormationForDevis && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2">Aperçu du devis :</h4>
                <div className="text-sm space-y-1">
                  <p><strong>Client :</strong> {selectedClientForDevis.prenom} {selectedClientForDevis.nom}</p>
                  <p><strong>Métier :</strong> {selectedClientForDevis.metier || 'Non renseigné'}</p>
                  <p><strong>Email :</strong> {selectedClientForDevis.email}</p>
                  <p><strong>Téléphone :</strong> {selectedClientForDevis.telephone || 'Non renseigné'}</p>
                  <p><strong>Formation :</strong> {selectedFormationForDevis.nom}</p>
                  <p><strong>Prix :</strong> {selectedFormationForDevis.prix.toLocaleString()} € TTC</p>
                  <p><strong>Date de formation :</strong> {new Date(selectedFormationForDevis.dateDebut).toLocaleDateString('fr-FR')} au {new Date(selectedFormationForDevis.dateFin).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            )}

            {!selectedClientForDevis && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-800 mb-2">Étapes à suivre :</h4>
                <div className="text-sm space-y-1">
                  <p>1. <strong>Sélectionnez un client</strong> dans la liste ci-dessus</p>
                  <p>2. <strong>Sélectionnez une formation</strong> pour ce client</p>
                  <p>3. <strong>Vérifiez l'aperçu</strong> du devis</p>
                  <p>4. <strong>Générez le devis</strong> en PDF</p>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeDevisDialog}>
              Annuler
            </Button>
            <Button 
              onClick={() => {
                if (selectedClientForDevis && selectedFormationForDevis) {
                  // Le composant Devis sera affiché automatiquement grâce à la condition
                  // On garde le dialog ouvert pour permettre de générer plusieurs devis
                }
              }}
              disabled={!selectedClientForDevis || !selectedFormationForDevis}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Générer le devis
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Composant Devis */}
      {selectedClientForDevis && selectedFormationForDevis && (
        <Devis
          devisNumber={generateSimpleReference('devis', 0, { 
            clientName: `${selectedClientForDevis.prenom} ${selectedClientForDevis.nom}`, 
            formationName: selectedFormationForDevis.nom 
          })}
          date={new Date().toISOString().split('T')[0]}
          clientName={`${selectedClientForDevis.prenom} ${selectedClientForDevis.nom}`}
          clientEmail={selectedClientForDevis.email}
          clientPhone={selectedClientForDevis.telephone}
          clientAddress={selectedClientForDevis.adresse}
          clientMetier={selectedClientForDevis.metier}
          formationName={selectedFormationForDevis.nom}
          formationPrice={selectedFormationForDevis.prix}
          formationDate={selectedFormationForDevis.dateDebut}
          formationDescription={selectedFormationForDevis.description}
          tvaRate={config.tvaRate}
          validityDays={30}
          onClose={closeDevisDialog}
          onPriceChange={(newPrice) => {
            // Mettre à jour le prix dans la formation sélectionnée
            const updatedFormation = { ...selectedFormationForDevis, prix: newPrice };
            setSelectedFormationForDevis(updatedFormation);
            
            // Mettre à jour le prix dans les inscriptions
            const inscriptions = JSON.parse(localStorage.getItem('inscriptions') || '[]');
            const updatedInscriptions = inscriptions.map((inscription: any) => {
              if (inscription.formation === selectedFormationForDevis.nom && 
                  inscription.client === `${selectedClientForDevis.prenom} ${selectedClientForDevis.nom}`) {
                return { ...inscription, prix: newPrice };
              }
              return inscription;
            });
            localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));
            
            // Déclencher un événement pour notifier les autres composants
            window.dispatchEvent(new CustomEvent('inscriptionChange'));
          }}
        />
      )}
    </div>
  );
};

export default Clients;