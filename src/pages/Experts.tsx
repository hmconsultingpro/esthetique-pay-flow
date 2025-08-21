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
  Briefcase,
  Star,
  Award,
  Filter,
  GraduationCap,
  Save,
  Archive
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
import { useMetierTypes } from "@/hooks/useMetierTypes";
import { useAppConfig } from "@/hooks/useAppConfig";
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface Expert {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  adresse: string;
  ville: string;
  codePostal: string;
  departement: string;
  pays: string;
  metier: string;
  specialite: string;
  formationsSuivies: string[];
  dateCertification: string;
  statut: string;
  notes: string;
  experience: number; // années d'expérience
  disponibilite: string; // "Disponible", "Occupé", "Partiel"
  tarifHoraire: number;
  derniereActivite: string;
  dateArchivage?: string; // Date d'archivage si l'expert est archivé
  archive?: boolean; // Indique si l'expert est archivé
}

const Experts = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null);
  const [experts, setExperts] = useState<Expert[]>([]);
  const [archivedExperts, setArchivedExperts] = useState<Expert[]>([]);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [editExpert, setEditExpert] = useState<Expert | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importedData, setImportedData] = useState<Expert[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isConfirmImportOpen, setIsConfirmImportOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  // États pour les filtres
  const [selectedMetier, setSelectedMetier] = useState("all");
  const [selectedSpecialite, setSelectedSpecialite] = useState("all");
  const [selectedDepartement, setSelectedDepartement] = useState("all");
  const [selectedVille, setSelectedVille] = useState("all");
  const [selectedPays, setSelectedPays] = useState("all");
  const [selectedStatut, setSelectedStatut] = useState("all");
  const [selectedDisponibilite, setSelectedDisponibilite] = useState("all");

  const { getMetierOptions, getDefaultMetier } = useMetierTypes();
  const { config } = useAppConfig();

  // Charger les données depuis localStorage
  useEffect(() => {
    const savedExperts = localStorage.getItem('experts');
    const savedArchivedExperts = localStorage.getItem('archivedExperts');
    
    if (savedExperts) {
      const expertsData = JSON.parse(savedExperts);
      // Séparer les experts actifs des archivés
      const activeExperts = expertsData.filter((expert: Expert) => !expert.archive);
      const archived = expertsData.filter((expert: Expert) => expert.archive);
      setExperts(activeExperts);
      setArchivedExperts(archived);
    }
    
    if (savedArchivedExperts) {
      setArchivedExperts(JSON.parse(savedArchivedExperts));
    }
  }, []);

  // Synchroniser les données avec localStorage
  useEffect(() => {
    const handleStorageChange = () => {
      const savedExperts = localStorage.getItem('experts');
      if (savedExperts) {
        setExperts(JSON.parse(savedExperts));
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Gabarit pour l'import
  const expertTemplate = [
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
      specialite: "Soins esthétiques",
      formationsSuivies: "Massage Relaxant,Soins Visage",
      dateCertification: "2024-01-15",
      statut: "Certifié",
      experience: "3",
      disponibilite: "Disponible",
      tarifHoraire: "45",
      notes: "Excellente praticienne, très appréciée des clients"
    }
  ];

  // Colonnes obligatoires pour l'import
  const requiredColumns = ['prenom', 'nom', 'email', 'telephone', 'metier', 'specialite', 'dateCertification'];

  // Fonction pour télécharger le gabarit
  const downloadTemplate = () => {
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
      'Spécialité',
      'Formations suivies',
      'Date certification',
      'Statut',
      'Expérience (années)',
      'Disponibilité',
      'Tarif horaire (€)',
      'Notes'
    ];

    // Données d'exemple
    const data = [
      [
        'Marie',
        'Dubois',
        'marie.dubois@email.com',
        '06 12 34 56 78',
        '123 Rue de la Paix',
        'Paris',
        '75001',
        '75',
        'France',
        'Infirmier/Infirmière',
        'Soins esthétiques',
        'Massage Relaxant;Soins Visage',
        '2024-01-15',
        'Certifié',
        '3',
        'Disponible',
        '45',
        'Excellente praticienne, très appréciée des clients'
      ]
    ];

    // Créer le contenu CSV manuellement avec gestion des accents
    const csvContent = [
      headers.join(','),
      ...data.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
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
    link.setAttribute('download', 'gabarit_experts.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Fonction pour exporter les experts en CSV
  const exportExpertsToCSV = () => {
    if (experts.length === 0) {
      alert('Aucun expert à exporter');
      return;
    }

    // Vérifier l'intégrité des données avant export
    const expertsWithIssues = experts.filter(expert => !expert.prenom || !expert.nom);
    if (expertsWithIssues.length > 0) {
      console.warn('Experts avec données manquantes:', expertsWithIssues);
      if (!confirm(`Attention: ${expertsWithIssues.length} expert(s) ont des données manquantes. Continuer l'export ?`)) {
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
      'Spécialité',
      'Formations suivies',
      'Date certification',
      'Statut',
      'Expérience (années)',
      'Disponibilité',
      'Tarif horaire (€)',
      'Notes'
    ];

    // Préparer les lignes de données avec vérification
    const rows = experts.map(expert => {
      if (!expert.prenom || !expert.nom) {
        console.warn(`Expert avec ID ${expert.id} a des données manquantes:`, expert);
      }
      
      return [
        expert.prenom || 'N/A',
        expert.nom || 'N/A',
        expert.email || 'N/A',
        expert.telephone || 'N/A',
        expert.adresse || 'N/A',
        expert.ville || 'N/A',
        expert.codePostal || 'N/A',
        expert.departement || 'N/A',
        expert.pays || 'France',
        expert.metier || 'N/A',
        expert.specialite || 'N/A',
        expert.formationsSuivies && expert.formationsSuivies.length > 0 ? expert.formationsSuivies.join('; ') : 'Aucune',
        expert.dateCertification || 'N/A',
        expert.statut || 'Certifié',
        expert.experience || 0,
        expert.disponibilite || 'Disponible',
        expert.tarifHoraire || 0,
        expert.notes || ''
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
    link.setAttribute('download', `experts_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    // Notification de succès
    alert(`Export réussi ! ${experts.length} experts exportés.`);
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
    const validData: Expert[] = [];
    const skippedRows: number[] = [];

    data.forEach((row, index) => {
      const rowNumber = index + 2;
      let hasError = false;
      
      // Nettoyer et normaliser les données
      const cleanRow: any = {};
      Object.keys(row).forEach(key => {
        const value = row[key];
        if (typeof value === 'string') {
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

      // Valider l'email
      if (!hasError) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanRow.email)) {
          errors.push(`Ligne ${rowNumber}: Email invalide: ${cleanRow.email}`);
          skippedRows.push(rowNumber);
          hasError = true;
        }
      }

      // Vérifier si l'email existe déjà
      if (!hasError) {
        const existingExpert = experts.find((e: Expert) => e.email.toLowerCase() === cleanRow.email.toLowerCase());
        if (existingExpert) {
          errors.push(`Ligne ${rowNumber}: Email déjà existant: ${cleanRow.email}`);
          skippedRows.push(rowNumber);
          hasError = true;
        }
      }

      // Ajouter les données valides
      if (!hasError) {
        validData.push({
          id: Math.max(0, ...experts.map(e => e.id)) + validData.length + 1,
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
          specialite: cleanRow.specialite || '',
          formationsSuivies: cleanRow.formationsSuivies ? cleanRow.formationsSuivies.split(';').map((f: string) => f.trim()) : [],
          dateCertification: cleanRow.dateCertification || new Date().toISOString().slice(0, 10),
          statut: cleanRow.statut || 'Certifié',
          notes: cleanRow.notes || "",
          experience: parseInt(cleanRow.experience) || 0,
          disponibilite: cleanRow.disponibilite || 'Disponible',
          tarifHoraire: parseFloat(cleanRow.tarifHoraire) || 0,
          derniereActivite: new Date().toISOString().slice(0, 10)
        });
      }
    });

    if (skippedRows.length > 0) {
      errors.unshift(`⚠️ ${skippedRows.length} ligne(s) ignorée(s) à cause d'erreurs (lignes: ${skippedRows.join(', ')})`);
    }

    setImportErrors(errors);
    setImportedData(validData);
  };

  // Fonction pour confirmer l'import
  const confirmImport = () => {
    if (importedData.length > 0) {
      const newExperts = [...experts, ...importedData];
      setExperts(newExperts);
      setHasUnsavedChanges(true);
      
      // Sauvegarder immédiatement
      localStorage.setItem('experts', JSON.stringify(newExperts));
      
      setImportedData([]);
      setImportErrors([]);
      setIsImportOpen(false);
      setIsConfirmImportOpen(true);
      
      // Notification de succès
      alert(`Import réussi ! ${importedData.length} experts importés.`);
    }
  };

  // Fonction pour annuler l'import
  const cancelImport = () => {
    setImportedData([]);
    setImportErrors([]);
    setIsImportOpen(false);
    setIsConfirmImportOpen(false);
  };

  // Fonction pour archiver tous les experts
  const archiveAllExperts = () => {
    if (experts.length === 0) {
      alert('Aucun expert à archiver');
      return;
    }

    const confirmArchive = confirm(`Êtes-vous sûr de vouloir archiver tous les ${experts.length} experts ? Ils seront déplacés dans la section "Experts Archivés".`);
    
    if (confirmArchive) {
      const expertsToArchive = experts.map(expert => ({
        ...expert,
        archive: true,
        dateArchivage: new Date().toISOString().slice(0, 10)
      }));
      
      setArchivedExperts(prev => [...prev, ...expertsToArchive]);
      setExperts([]);
      setHasUnsavedChanges(true);
      
      // Sauvegarder immédiatement
      localStorage.setItem('experts', JSON.stringify([]));
      localStorage.setItem('archivedExperts', JSON.stringify([...archivedExperts, ...expertsToArchive]));
      
      alert(`Tous les ${expertsToArchive.length} experts ont été archivés avec succès !`);
    }
  };

  // Fonction pour archiver un expert
  const archiveExpert = (expert: Expert) => {
    const expertToArchive = {
      ...expert,
      archive: true,
      dateArchivage: new Date().toISOString().slice(0, 10)
    };
    
    setArchivedExperts(prev => [...prev, expertToArchive]);
    setExperts(prev => prev.filter(e => e.id !== expert.id));
    setHasUnsavedChanges(true);
    setIsArchiveOpen(false);
    setEditExpert(null);
    
    // Sauvegarder immédiatement
    const allExperts = [...experts.filter(e => e.id !== expert.id), expertToArchive];
    localStorage.setItem('experts', JSON.stringify(experts.filter(e => e.id !== expert.id)));
    localStorage.setItem('archivedExperts', JSON.stringify([...archivedExperts, expertToArchive]));
    
    alert(`L'expert ${expert.prenom} ${expert.nom} a été archivé avec succès !`);
  };

  // Fonction pour restaurer un expert
  const restoreExpert = (expert: Expert) => {
    const expertToRestore = {
      ...expert,
      archive: false,
      dateArchivage: undefined
    };
    
    setExperts(prev => [...prev, expertToRestore]);
    setArchivedExperts(prev => prev.filter(e => e.id !== expert.id));
    setHasUnsavedChanges(true);
    
    // Sauvegarder immédiatement
    const allExperts = [...experts, expertToRestore, ...archivedExperts.filter(e => e.id !== expert.id)];
    localStorage.setItem('experts', JSON.stringify(allExperts));
    localStorage.setItem('archivedExperts', JSON.stringify(archivedExperts.filter(e => e.id !== expert.id)));
    
    alert(`L'expert ${expert.prenom} ${expert.nom} a été restauré avec succès !`);
  };

  // Fonction pour restaurer tous les experts archivés
  const restoreAllArchivedExperts = () => {
    if (archivedExperts.length === 0) {
      alert('Aucun expert archivé à restaurer');
      return;
    }

    const confirmRestore = confirm(`Êtes-vous sûr de vouloir restaurer tous les ${archivedExperts.length} experts archivés ?`);
    
    if (confirmRestore) {
      const expertsToRestore = archivedExperts.map(expert => ({
        ...expert,
        archive: false,
        dateArchivage: undefined
      }));
      
      setExperts(prev => [...prev, ...expertsToRestore]);
      setArchivedExperts([]);
      setHasUnsavedChanges(true);
      
      // Sauvegarder immédiatement
      const allExperts = [...experts, ...expertsToRestore];
      localStorage.setItem('experts', JSON.stringify(allExperts));
      localStorage.setItem('archivedExperts', JSON.stringify([]));
      
      alert(`Tous les ${expertsToRestore.length} experts ont été restaurés avec succès !`);
    }
  };

  // Fonction pour supprimer définitivement un expert archivé
  const deleteArchivedExpert = (expert: Expert) => {
    const confirmDelete = confirm(`Êtes-vous sûr de vouloir supprimer définitivement l'expert ${expert.prenom} ${expert.nom} ? Cette action est irréversible.`);
    
    if (confirmDelete) {
      setArchivedExperts(prev => prev.filter(e => e.id !== expert.id));
      setHasUnsavedChanges(true);
      
      // Sauvegarder immédiatement
      const allExperts = [...experts, ...archivedExperts.filter(e => e.id !== expert.id)];
      localStorage.setItem('experts', JSON.stringify(allExperts));
      localStorage.setItem('archivedExperts', JSON.stringify(archivedExperts.filter(e => e.id !== expert.id)));
      
      alert(`L'expert ${expert.prenom} ${expert.nom} a été supprimé définitivement.`);
    }
  };

  // Fonction pour supprimer définitivement tous les experts archivés
  const deleteAllArchivedExperts = () => {
    if (archivedExperts.length === 0) {
      alert('Aucun expert archivé à supprimer');
      return;
    }

    const confirmDelete = confirm(`Êtes-vous sûr de vouloir supprimer définitivement tous les ${archivedExperts.length} experts archivés ? Cette action est irréversible.`);
    
    if (confirmDelete) {
      setArchivedExperts([]);
      setHasUnsavedChanges(true);
      
      // Sauvegarder immédiatement
      localStorage.setItem('experts', JSON.stringify(experts));
      localStorage.setItem('archivedExperts', JSON.stringify([]));
      
      alert(`Tous les ${archivedExperts.length} experts archivés ont été supprimés définitivement.`);
    }
  };

  // Fonction pour vérifier les doublons
  const checkDuplicates = () => {
    const allExperts = [...experts, ...archivedExperts];
    const emails = allExperts.map(expert => expert.email.toLowerCase());
    const duplicateEmails = emails.filter((email, index) => emails.indexOf(email) !== index);
    
    if (duplicateEmails.length > 0) {
      const uniqueDuplicates = [...new Set(duplicateEmails)];
      const duplicateExperts = allExperts.filter(expert => 
        uniqueDuplicates.includes(expert.email.toLowerCase())
      );
      
      alert(`Attention : ${duplicateExperts.length} experts ont des emails en double :\n${duplicateExperts.map(e => `${e.prenom} ${e.nom} (${e.email})`).join('\n')}`);
    } else {
      alert('Aucun doublon détecté dans les experts.');
    }
  };

  // Fonction pour sauvegarder manuellement
  const saveExperts = () => {
    // Sauvegarder les experts actifs et archivés
    const allExperts = [...experts, ...archivedExperts];
    localStorage.setItem('experts', JSON.stringify(allExperts));
    localStorage.setItem('archivedExperts', JSON.stringify(archivedExperts));
    
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'experts',
      newValue: JSON.stringify(allExperts)
    }));

    setHasUnsavedChanges(false);
    alert(`Sauvegarde effectuée ! ${experts.length} experts actifs et ${archivedExperts.length} experts archivés sauvegardés.`);
  };

  // Fonction pour migrer les clients vers les experts
  const migrateClientsToExperts = () => {
    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
    const inscriptions = JSON.parse(localStorage.getItem('inscriptions') || '[]');
    
    if (clients.length === 0) {
      alert('Aucun client à migrer');
      return;
    }

    // Vérifier les doublons dans les clients
    const clientEmails = clients.map((client: any) => client.email.toLowerCase());
    const duplicateEmails = clientEmails.filter((email: string, index: number) => clientEmails.indexOf(email) !== index);
    
    if (duplicateEmails.length > 0) {
      alert(`Attention : ${duplicateEmails.length} clients ont des emails en double : ${duplicateEmails.join(', ')}`);
    }

    // Trouver les clients qui ont des inscriptions (formations)
    const clientsWithInscriptions = clients.filter((client: any) => {
      const clientInscriptions = inscriptions.filter((inscription: any) => 
        inscription.client === `${client.prenom} ${client.nom}`
      );
      return clientInscriptions.length > 0;
    });

    if (clientsWithInscriptions.length === 0) {
      alert('Aucun client avec des formations trouvé');
      return;
    }

    const newExperts: Expert[] = clientsWithInscriptions.map((client: any) => {
      // Trouver les inscriptions de ce client
      const clientInscriptions = inscriptions.filter((inscription: any) => 
        inscription.client === `${client.prenom} ${client.nom}`
      );

      // Calculer la date de certification (date de la dernière formation)
      const lastFormationDate = clientInscriptions.length > 0 
        ? clientInscriptions[clientInscriptions.length - 1].dateInscription 
        : new Date().toISOString().slice(0, 10);

      // Récupérer les formations suivies depuis les inscriptions
      const formationsSuivies = clientInscriptions.map((inscription: any) => inscription.formation);

      return {
        id: Math.max(0, ...experts.map(e => e.id), ...archivedExperts.map(e => e.id)) + client.id,
        prenom: client.prenom,
        nom: client.nom,
        email: client.email,
        telephone: client.telephone,
        adresse: client.adresse || '',
        ville: client.ville || '',
        codePostal: client.codePostal || '',
        departement: client.departement || '',
        pays: client.pays || 'France',
        metier: client.metier || 'Infirmier/Infirmière', // Métier par défaut si non défini
        specialite: 'Formation complétée',
        formationsSuivies: formationsSuivies,
        dateCertification: lastFormationDate,
        statut: 'Certifié',
        notes: `Migré depuis les clients - ${client.notes || ''}`,
        experience: 0,
        disponibilite: 'Disponible',
        tarifHoraire: 0,
        derniereActivite: new Date().toISOString().slice(0, 10)
      };
    });

    // Filtrer les experts qui existent déjà (par email) - incluant les archivés
    const existingEmails = [...experts, ...archivedExperts].map(e => e.email.toLowerCase());
    const newUniqueExperts = newExperts.filter(expert => 
      !existingEmails.includes(expert.email.toLowerCase())
    );

    if (newUniqueExperts.length === 0) {
      alert('Tous les clients sont déjà dans la liste des experts (actifs ou archivés)');
      return;
    }

    const updatedExperts = [...experts, ...newUniqueExperts];
    setExperts(updatedExperts);
    setHasUnsavedChanges(true);
    
    // Sauvegarder immédiatement
    localStorage.setItem('experts', JSON.stringify(updatedExperts));
    
    alert(`Migration réussie ! ${newUniqueExperts.length} clients migrés vers les experts.`);
  };

  // Filtrer les experts selon les critères
  const getFilteredExperts = () => {
    return experts.filter(expert => {
      // Filtre par recherche
      const matchesSearch = 
        `${expert.prenom} ${expert.nom}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.specialite.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expert.formationsSuivies.some(f => f.toLowerCase().includes(searchTerm.toLowerCase()));

      // Filtres spécifiques
      const matchesMetier = selectedMetier === "all" || expert.metier === selectedMetier;
      const matchesSpecialite = selectedSpecialite === "all" || expert.specialite === selectedSpecialite;
      const matchesDepartement = selectedDepartement === "all" || expert.departement === selectedDepartement;
      const matchesVille = selectedVille === "all" || expert.ville === selectedVille;
      const matchesPays = selectedPays === "all" || expert.pays === selectedPays;
      const matchesStatut = selectedStatut === "all" || expert.statut === selectedStatut;
      const matchesDisponibilite = selectedDisponibilite === "all" || expert.disponibilite === selectedDisponibilite;

      return matchesSearch && matchesMetier && matchesSpecialite && matchesDepartement && 
             matchesVille && matchesPays && matchesStatut && matchesDisponibilite;
    });
  };

  const filteredExperts = getFilteredExperts();

  // Colonnes pour le tableau
  const expertColumns = [
    {
      key: "nom_complet",
      label: "Expert",
      sortable: true,
      render: (value: any, row: Expert) => (
        <div className="flex items-center space-x-2">
          <div>
            <div className="font-medium">{row.prenom} {row.nom}</div>
            <div className="text-sm text-muted-foreground">{row.email}</div>
            <div className="text-xs text-blue-600">{row.telephone}</div>
          </div>
        </div>
      )
    },
    {
      key: "metier",
      label: "Métier",
      sortable: true,
      render: (value: string) => (
        <div>
          <div className="font-medium">{value}</div>
        </div>
      )
    },
    {
      key: "specialite",
      label: "Spécialité",
      sortable: true,
      render: (value: string) => (
        <Badge variant="outline" className="text-xs">
          {value}
        </Badge>
      )
    },
    {
      key: "localisation",
      label: "Localisation",
      sortable: true,
      render: (value: any, row: Expert) => (
        <div className="text-sm">
          <div>{row.ville}</div>
          <div className="text-muted-foreground">{row.departement} - {row.pays}</div>
        </div>
      )
    },
    {
      key: "statut",
      label: "Statut",
      sortable: true,
      render: (value: string) => (
        <Badge className={
          value === "Certifié" ? "bg-green-100 text-green-800" :
          value === "En formation" ? "bg-yellow-100 text-yellow-800" :
          "bg-gray-100 text-gray-800"
        }>
          {value}
        </Badge>
      )
    },
    {
      key: "disponibilite",
      label: "Disponibilité",
      sortable: true,
      render: (value: string) => (
        <Badge className={
          value === "Disponible" ? "bg-green-100 text-green-800" :
          value === "Occupé" ? "bg-red-100 text-red-800" :
          "bg-yellow-100 text-yellow-800"
        }>
          {value}
        </Badge>
      )
    },
    {
      key: "tarifHoraire",
      label: "Tarif/h",
      sortable: true,
      render: (value: number) => (
        <span className="font-semibold text-primary">{value} €</span>
      )
    },
    {
      key: "dateCertification",
      label: "Certifié le",
      sortable: true,
      render: (value: string) => new Date(value).toLocaleDateString('fr-FR')
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Experts</h1>
          <p className="text-muted-foreground">Gérez votre réseau d'experts certifiés</p>
          {experts.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              {hasUnsavedChanges ? (
                <>
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-orange-600">Modifications non sauvegardées</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600">Sauvegarde automatique activée</span>
                </>
              )}
            </div>
          )}
        </div>
        
         <div className="flex gap-2">
           <Button onClick={downloadTemplate} variant="outline">
             <Download className="h-4 w-4 mr-2" />
             Gabarit
           </Button>
           <Button onClick={exportExpertsToCSV} variant="outline">
             <Download className="h-4 w-4 mr-2" />
             Exporter CSV
           </Button>
           <Button onClick={() => setIsImportOpen(true)} variant="outline">
             <Upload className="h-4 w-4 mr-2" />
             Importer
           </Button>
           <Button onClick={migrateClientsToExperts} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100">
             <Users className="h-4 w-4 mr-2" />
             Migrer Clients
           </Button>
           <Button 
             onClick={saveExperts} 
             variant="outline" 
             disabled={!hasUnsavedChanges}
             className={hasUnsavedChanges ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100" : "bg-gray-50 text-gray-400 border-gray-200"}
           >
             <Save className="h-4 w-4 mr-2" />
             Sauvegarder
           </Button>
           <Button onClick={archiveAllExperts} variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100">
             <Trash2 className="h-4 w-4 mr-2" />
             Tout Archiver
           </Button>
           <Button 
             onClick={() => setShowArchived(!showArchived)} 
             variant="outline" 
             className={showArchived ? "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100" : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"}
           >
             <Archive className="h-4 w-4 mr-2" />
             {showArchived ? "Masquer Archivés" : `Archivés (${archivedExperts.length})`}
           </Button>
           <Button 
             onClick={checkDuplicates} 
             variant="outline" 
             className="bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
           >
             <AlertTriangle className="h-4 w-4 mr-2" />
             Vérifier Doublons
           </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary hover:bg-primary-dark shadow-glow">
                <Plus className="h-4 w-4 mr-2" />
                Nouvel Expert
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Ajouter un nouvel expert</DialogTitle>
                <DialogDescription>
                  Renseignez les informations de l'expert certifié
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
                  <Select defaultValue="France">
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
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="metier">Métier</Label>
                    <Select defaultValue={getDefaultMetier()}>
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
                    <Label htmlFor="specialite">Spécialité</Label>
                    <Input id="specialite" placeholder="Spécialité" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dateCertification">Date de certification</Label>
                    <Input id="dateCertification" type="date" />
                  </div>
                  <div>
                    <Label htmlFor="experience">Expérience (années)</Label>
                    <Input id="experience" type="number" placeholder="0" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="disponibilite">Disponibilité</Label>
                    <Select defaultValue="Disponible">
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Disponible">Disponible</SelectItem>
                        <SelectItem value="Partiel">Partiel</SelectItem>
                        <SelectItem value="Occupé">Occupé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="tarifHoraire">Tarif horaire (€)</Label>
                    <Input id="tarifHoraire" type="number" placeholder="0" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea id="notes" placeholder="Notes sur l'expert" />
                </div>
              </div>
              <div className="flex justify-end space-x-4">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={() => {
                  // Récupérer les valeurs des champs
                  const prenom = (document.getElementById('prenom') as HTMLInputElement)?.value;
                  const nom = (document.getElementById('nom') as HTMLInputElement)?.value;
                  const email = (document.getElementById('email') as HTMLInputElement)?.value;
                  const telephone = (document.getElementById('telephone') as HTMLInputElement)?.value;
                  const adresse = (document.getElementById('adresse') as HTMLTextAreaElement)?.value;
                  const ville = (document.getElementById('ville') as HTMLInputElement)?.value;
                  const codePostal = (document.getElementById('codePostal') as HTMLInputElement)?.value;
                  const departement = (document.getElementById('departement') as HTMLInputElement)?.value;
                  const pays = (document.querySelector('select[data-radix-select-trigger]') as HTMLSelectElement)?.value || 'France';
                  const metier = (document.querySelector('select[data-radix-select-trigger]') as HTMLSelectElement)?.value || getDefaultMetier();
                  const specialite = (document.getElementById('specialite') as HTMLInputElement)?.value;
                  const dateCertification = (document.getElementById('dateCertification') as HTMLInputElement)?.value;
                  const experience = parseInt((document.getElementById('experience') as HTMLInputElement)?.value || '0');
                  const disponibilite = (document.querySelector('select[data-radix-select-trigger]') as HTMLSelectElement)?.value || 'Disponible';
                  const tarifHoraire = parseInt((document.getElementById('tarifHoraire') as HTMLInputElement)?.value || '0');
                  const notes = (document.getElementById('notes') as HTMLTextAreaElement)?.value;

                  // Validation
                  if (!prenom || !nom || !email) {
                    alert('Veuillez remplir au moins le prénom, nom et email');
                    return;
                  }

                  // Créer le nouvel expert
                  const newExpert: Expert = {
                    id: Math.max(0, ...experts.map(e => e.id)) + 1,
                    prenom,
                    nom,
                    email,
                    telephone: telephone || '',
                    adresse: adresse || '',
                    ville: ville || '',
                    codePostal: codePostal || '',
                    departement: departement || '',
                    pays: pays || 'France',
                    metier: metier || getDefaultMetier(),
                    specialite: specialite || '',
                    formationsSuivies: [],
                    dateCertification: dateCertification || new Date().toISOString().slice(0, 10),
                    statut: 'Certifié',
                    experience: experience || 0,
                    disponibilite: disponibilite || 'Disponible',
                    tarifHoraire: tarifHoraire || 0,
                    notes: notes || '',
                    derniereActivite: new Date().toISOString().slice(0, 10)
                  };

                  // Ajouter à la liste
                  const updatedExperts = [...experts, newExpert];
                  setExperts(updatedExperts);
                  setHasUnsavedChanges(true);
                  
                  // Sauvegarder immédiatement
                  localStorage.setItem('experts', JSON.stringify(updatedExperts));
                  
                  // Réinitialiser le formulaire
                  (document.getElementById('prenom') as HTMLInputElement).value = '';
                  (document.getElementById('nom') as HTMLInputElement).value = '';
                  (document.getElementById('email') as HTMLInputElement).value = '';
                  (document.getElementById('telephone') as HTMLInputElement).value = '';
                  (document.getElementById('adresse') as HTMLTextAreaElement).value = '';
                  (document.getElementById('ville') as HTMLInputElement).value = '';
                  (document.getElementById('codePostal') as HTMLInputElement).value = '';
                  (document.getElementById('departement') as HTMLInputElement).value = '';
                  (document.getElementById('specialite') as HTMLInputElement).value = '';
                  (document.getElementById('dateCertification') as HTMLInputElement).value = '';
                  (document.getElementById('experience') as HTMLInputElement).value = '';
                  (document.getElementById('tarifHoraire') as HTMLInputElement).value = '';
                  (document.getElementById('notes') as HTMLTextAreaElement).value = '';

                  setIsDialogOpen(false);
                  alert('Expert ajouté avec succès !');
                }}>Ajouter l'expert</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label>Recherche</Label>
              <Input
                placeholder="Nom, email, spécialité..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <Label>Métier</Label>
              <Select value={selectedMetier} onValueChange={setSelectedMetier}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les métiers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les métiers</SelectItem>
                  {getMetierOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Département</Label>
              <Select value={selectedDepartement} onValueChange={setSelectedDepartement}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous les départements" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les départements</SelectItem>
                  {Array.from(new Set(experts.map(e => e.departement).filter(Boolean))).map((dept) => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Disponibilité</Label>
              <Select value={selectedDisponibilite} onValueChange={setSelectedDisponibilite}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="Disponible">Disponible</SelectItem>
                  <SelectItem value="Partiel">Partiel</SelectItem>
                  <SelectItem value="Occupé">Occupé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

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
          {/* Experts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredExperts.map((expert) => (
              <Card key={expert.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">
                        {expert.prenom} {expert.nom}
                      </CardTitle>
                      <div className="flex gap-2 mt-2">
                        <Badge className={
                          expert.statut === "Certifié" ? "bg-green-100 text-green-800" :
                          "bg-yellow-100 text-yellow-800"
                        }>
                          {expert.statut}
                        </Badge>
                        <Badge className={
                          expert.disponibilite === "Disponible" ? "bg-green-100 text-green-800" :
                          expert.disponibilite === "Occupé" ? "bg-red-100 text-red-800" :
                          "bg-yellow-100 text-yellow-800"
                        }>
                          {expert.disponibilite}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedExpert(expert)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => { setEditExpert(expert); setIsEditOpen(true); }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => { setEditExpert(expert); setIsDeleteOpen(true); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-primary" />
                      <span>{expert.email}</span>
                    </div>
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 mr-2 text-primary" />
                      <span>{expert.telephone}</span>
                    </div>
                    <div className="flex items-start">
                      <MapPin className="h-4 w-4 mr-2 text-primary mt-0.5" />
                      <span className="text-xs">
                        {expert.adresse}
                        {expert.ville && `, ${expert.ville}`}
                        {expert.codePostal && ` ${expert.codePostal}`}
                        {expert.departement && ` (${expert.departement})`}
                        {expert.pays && expert.pays !== 'France' && `, ${expert.pays}`}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <Briefcase className="h-4 w-4 mr-2 text-primary" />
                      <span className="text-xs">{expert.metier} - {expert.specialite}</span>
                    </div>
                  </div>

                  <div className="border-t pt-3 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tarif horaire:</span>
                      <span className="font-semibold text-primary">{expert.tarifHoraire} €</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Expérience:</span>
                      <span>{expert.experience} ans</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Certifié le:</span>
                      <span>{new Date(expert.dateCertification).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>

                  {expert.formationsSuivies.length > 0 && (
                    <div className="border-t pt-3">
                      <div className="text-sm font-medium mb-2">Formations certifiées:</div>
                      <div className="flex flex-wrap gap-1">
                        {expert.formationsSuivies.map((formation, index) => (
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
            data={filteredExperts}
            columns={expertColumns}
            onEdit={(expert) => { setEditExpert(expert); setIsEditOpen(true); }}
            onDelete={(expert) => { setEditExpert(expert); setIsDeleteOpen(true); }}
          />
        </TabsContent>
      </Tabs>

      {/* Section des experts archivés */}
      {showArchived && (
        <div className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center text-purple-600">
                  <Archive className="h-5 w-5 mr-2" />
                  Experts Archivés ({archivedExperts.length})
                </CardTitle>
                {archivedExperts.length > 0 && (
                  <div className="flex gap-2">
                    <Button 
                      onClick={restoreAllArchivedExperts} 
                      variant="outline" 
                      size="sm"
                      className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Tout Restaurer
                    </Button>
                    <Button 
                      onClick={deleteAllArchivedExperts} 
                      variant="outline" 
                      size="sm"
                      className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Tout Supprimer
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {archivedExperts.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground mb-4">
                    <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Aucun expert archivé</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {archivedExperts.map((expert) => (
                    <Card key={expert.id} className="border-2 border-purple-200 bg-purple-50/30">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg text-purple-900">
                              {expert.prenom} {expert.nom}
                            </CardTitle>
                            <p className="text-sm text-purple-700">{expert.email}</p>
                          </div>
                          <Badge variant="outline" className="text-purple-600 border-purple-300">
                            Archivé
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center text-sm text-purple-700">
                          <Phone className="h-4 w-4 mr-2" />
                          {expert.telephone}
                        </div>
                        <div className="flex items-center text-sm text-purple-700">
                          <MapPin className="h-4 w-4 mr-2" />
                          {expert.ville}, {expert.departement}
                        </div>
                        <div className="flex items-center text-sm text-purple-700">
                          <Briefcase className="h-4 w-4 mr-2" />
                          {expert.metier} - {expert.specialite}
                        </div>
                        <div className="flex items-center text-sm text-purple-700">
                          <Calendar className="h-4 w-4 mr-2" />
                          Archivé le {expert.dateArchivage}
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                            onClick={() => restoreExpert(expert)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Restaurer
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                            onClick={() => deleteArchivedExpert(expert)}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            Supprimer
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Statistics */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Statistiques Experts</CardTitle>
        </CardHeader>
        <CardContent>
          {experts.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground mb-4">
                <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Aucun expert enregistré</p>
                <p className="text-sm">Importez des experts ou ajoutez-en manuellement</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="text-center p-4 bg-gradient-secondary rounded-lg">
                <div className="text-2xl font-bold text-primary">{experts.length}</div>
                <div className="text-sm text-muted-foreground">Experts actifs</div>
              </div>
              <div className="text-center p-4 bg-gradient-secondary rounded-lg">
                <div className="text-2xl font-bold text-primary">
                  {experts.filter(e => e.disponibilite === "Disponible").length}
                </div>
                <div className="text-sm text-muted-foreground">Disponibles</div>
              </div>
              <div className="text-center p-4 bg-gradient-secondary rounded-lg">
                <div className="text-2xl font-bold text-primary">
                  {experts.filter(e => e.statut === "Certifié").length}
                </div>
                <div className="text-sm text-muted-foreground">Certifiés</div>
              </div>
              <div className="text-center p-4 bg-gradient-secondary rounded-lg">
                <div className="text-2xl font-bold text-primary">
                  {experts.length > 0 ? Math.round(experts.reduce((acc, e) => acc + e.tarifHoraire, 0) / experts.length) : 0} €
                </div>
                <div className="text-sm text-muted-foreground">Tarif moyen/h</div>
              </div>
              <div className="text-center p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{archivedExperts.length}</div>
                <div className="text-sm text-purple-600">Archivés</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog d'import */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Import d'experts</DialogTitle>
            <DialogDescription>
              Importez des experts depuis un fichier CSV ou Excel.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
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

            {importedData.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center text-green-600 text-sm mb-2">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {importedData.length} experts prêts à être importés
                </div>
              </div>
            )}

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

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={cancelImport}>
                Annuler
              </Button>
              <Button 
                onClick={confirmImport} 
                disabled={importedData.length === 0}
                className={importedData.length > 0 ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {importedData.length === 0 ? "Importer" : `Confirmer l'import (${importedData.length} experts)`}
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
              {importedData.length} experts importés avec succès.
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
            <Button onClick={cancelImport}>OK</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de modification d'expert */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Modifier l'expert</DialogTitle>
            <DialogDescription>
              Modifiez les informations de l'expert
            </DialogDescription>
          </DialogHeader>
          {editExpert && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-prenom">Prénom</Label>
                  <Input 
                    id="edit-prenom" 
                    placeholder="Prénom" 
                    defaultValue={editExpert.prenom}
                    onChange={(e) => setEditExpert({...editExpert, prenom: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-nom">Nom</Label>
                  <Input 
                    id="edit-nom" 
                    placeholder="Nom" 
                    defaultValue={editExpert.nom}
                    onChange={(e) => setEditExpert({...editExpert, nom: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input 
                  id="edit-email" 
                  type="email" 
                  placeholder="Email" 
                  defaultValue={editExpert.email}
                  onChange={(e) => setEditExpert({...editExpert, email: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-telephone">Téléphone</Label>
                <Input 
                  id="edit-telephone" 
                  placeholder="Téléphone" 
                  defaultValue={editExpert.telephone}
                  onChange={(e) => setEditExpert({...editExpert, telephone: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-adresse">Adresse</Label>
                <Textarea 
                  id="edit-adresse" 
                  placeholder="Adresse complète" 
                  defaultValue={editExpert.adresse}
                  onChange={(e) => setEditExpert({...editExpert, adresse: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="edit-ville">Ville</Label>
                  <Input 
                    id="edit-ville" 
                    placeholder="Ville" 
                    defaultValue={editExpert.ville}
                    onChange={(e) => setEditExpert({...editExpert, ville: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-codePostal">Code postal</Label>
                  <Input 
                    id="edit-codePostal" 
                    placeholder="Code postal" 
                    defaultValue={editExpert.codePostal}
                    onChange={(e) => setEditExpert({...editExpert, codePostal: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-departement">Département</Label>
                  <Input 
                    id="edit-departement" 
                    placeholder="N° département" 
                    defaultValue={editExpert.departement}
                    onChange={(e) => setEditExpert({...editExpert, departement: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-pays">Pays</Label>
                <Select 
                  defaultValue={editExpert.pays}
                  onValueChange={(value) => setEditExpert({...editExpert, pays: value})}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-metier">Métier</Label>
                  <Select 
                    defaultValue={editExpert.metier}
                    onValueChange={(value) => setEditExpert({...editExpert, metier: value})}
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
                  <Label htmlFor="edit-specialite">Spécialité</Label>
                  <Input 
                    id="edit-specialite" 
                    placeholder="Spécialité" 
                    defaultValue={editExpert.specialite}
                    onChange={(e) => setEditExpert({...editExpert, specialite: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-dateCertification">Date de certification</Label>
                  <Input 
                    id="edit-dateCertification" 
                    type="date" 
                    defaultValue={editExpert.dateCertification}
                    onChange={(e) => setEditExpert({...editExpert, dateCertification: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-experience">Expérience (années)</Label>
                  <Input 
                    id="edit-experience" 
                    type="number" 
                    placeholder="0" 
                    defaultValue={editExpert.experience}
                    onChange={(e) => setEditExpert({...editExpert, experience: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit-disponibilite">Disponibilité</Label>
                  <Select 
                    defaultValue={editExpert.disponibilite}
                    onValueChange={(value) => setEditExpert({...editExpert, disponibilite: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Disponible">Disponible</SelectItem>
                      <SelectItem value="Partiel">Partiel</SelectItem>
                      <SelectItem value="Occupé">Occupé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="edit-tarifHoraire">Tarif horaire (€)</Label>
                  <Input 
                    id="edit-tarifHoraire" 
                    type="number" 
                    placeholder="0" 
                    defaultValue={editExpert.tarifHoraire}
                    onChange={(e) => setEditExpert({...editExpert, tarifHoraire: parseInt(e.target.value) || 0})}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea 
                  id="edit-notes" 
                  placeholder="Notes sur l'expert" 
                  defaultValue={editExpert.notes}
                  onChange={(e) => setEditExpert({...editExpert, notes: e.target.value})}
                />
              </div>
            </div>
          )}
          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Annuler
            </Button>
            <Button onClick={() => {
              if (editExpert) {
                const updatedExperts = experts.map(e => 
                  e.id === editExpert.id ? editExpert : e
                );
                setExperts(updatedExperts);
                setHasUnsavedChanges(true);
                
                // Sauvegarder immédiatement
                localStorage.setItem('experts', JSON.stringify(updatedExperts));
                
                setIsEditOpen(false);
                setEditExpert(null);
                alert('Expert modifié avec succès !');
              }
            }}>
              Modifier l'expert
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog d'archivage d'expert */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Archiver l'expert</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir archiver cet expert ? Il sera déplacé dans la section "Experts Archivés" et pourra être restauré plus tard.
            </DialogDescription>
          </DialogHeader>
          {editExpert && (
            <div className="py-4">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="font-medium text-orange-900">
                  {editExpert.prenom} {editExpert.nom}
                </div>
                <div className="text-sm text-orange-700">
                  {editExpert.email}
                </div>
                <div className="text-sm text-orange-600">
                  {editExpert.metier} - {editExpert.specialite}
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Annuler
            </Button>
            <Button 
              variant="outline"
              className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100"
              onClick={() => {
                if (editExpert) {
                  archiveExpert(editExpert);
                }
              }}
            >
              Archiver
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Experts;
