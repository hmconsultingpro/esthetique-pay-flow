import { useState, useEffect } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { 
  FORMATION_STATUS, 
  FORMATION_STATUS_OPTIONS,
  getStatusColor
} from "@/lib/constants";
import { generateSimpleReference } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Users, 
  Euro, 
  Calendar,
  MapPin,
  Eye,
  Archive,
  Filter,
  Upload,
  Download,
  CheckCircle,
  AlertTriangle,
  Printer,
  XCircle,
  AlertCircle,
  FileText,
  Copy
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
import { useMetierTypes } from "@/hooks/useMetierTypes";
import { useAppConfig } from "@/hooks/useAppConfig";

// Import des données centralisées
import { mockClients, mockFormations, getClientByName, getFormationByName } from "@/lib/data";

const Formations = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const { config } = useAppConfig();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [filterArchive, setFilterArchive] = useState("active"); // "active", "archived", "all"
  const [isInscritsOpen, setIsInscritsOpen] = useState(false);
  const [selectedFormation, setSelectedFormation] = useState<any>(null);
  
  // Champs supplémentaires
  const [formateur, setFormateur] = useState("");
  const [typeFormation, setTypeFormation] = useState("présentiel");
  // Sessions multiples
  const [sessions, setSessions] = useState([{ dateDebut: "", dateFin: "" }]);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDuplicateOpen, setIsDuplicateOpen] = useState(false);
  
  // États pour l'import
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importedData, setImportedData] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [isConfirmImportOpen, setIsConfirmImportOpen] = useState(false);
  
  // États pour l'annulation de formation
  const [isCancelFormationOpen, setIsCancelFormationOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  
  // États pour l'impression
  const [isPrinting, setIsPrinting] = useState(false);
  
  // États pour la génération de devis
  const [isDevisDialogOpen, setIsDevisDialogOpen] = useState(false);
  const [selectedClientForDevis, setSelectedClientForDevis] = useState<any>(null);
  const [selectedFormationForDevis, setSelectedFormationForDevis] = useState<any>(null);
  const { getMetierOptions } = useMetierTypes();

  // Fonction pour obtenir le nom du mois en français
  const getMonthName = (date: string) => {
    const months = [
      "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
      "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
    ];
    return months[new Date(date).getMonth()];
  };

  // Fonction pour créer automatiquement des formations pour chaque session
  const createFormationsForSessions = (baseFormation: any, sessions: any[]) => {
    const newFormations = [];
    
    sessions.forEach((session, index) => {
      if (session.dateDebut && session.dateFin) {
        const monthName = getMonthName(session.dateDebut);
        const formationName = `${baseFormation.nom} - ${monthName}`;
        
        const newFormation = {
          id: Math.max(0, ...formations.map(f => f.id)) + index + 1,
          nom: formationName,
          description: baseFormation.description,
          prix: baseFormation.prix,
          duree: baseFormation.duree,
          capacite: baseFormation.capacite,
          inscrits: 0,
          lieu: baseFormation.lieu,
          dateDebut: session.dateDebut,
          dateFin: session.dateFin,
          statut: baseFormation.statut,
          categorie: baseFormation.categorie,
          formateur: baseFormation.formateur,
          typeFormation: baseFormation.typeFormation
        };
        
        newFormations.push(newFormation);
      }
    });
    
    return newFormations;
  };

  // Fonction pour dupliquer une formation
  const duplicateFormation = (formation: any) => {
    const duplicatedFormation = {
      ...formation,
      id: Math.max(0, ...formations.map(f => f.id)) + 1,
      nom: `${formation.nom} (Copie)`,
      inscrits: 0,
      dateDebut: "",
      dateFin: ""
    };
    
    const newFormations = [...formations, duplicatedFormation];
    setFormations(newFormations);
    localStorage.setItem('formations', JSON.stringify(newFormations));
    setIsDuplicateOpen(false);
    setSelectedFormation(null);
  };

  // Ajoute les états pour le formulaire d'édition
  const [editNom, setEditNom] = useState("");
  const [editPrix, setEditPrix] = useState("");
  const [editCapacite, setEditCapacite] = useState("");
  const [editLieu, setEditLieu] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDateDebut, setEditDateDebut] = useState("");
  const [editDateFin, setEditDateFin] = useState("");
  const [editStatut, setEditStatut] = useState("");
  const [editCategorie, setEditCategorie] = useState("");

  // Charger les données depuis localStorage ou utiliser un tableau vide
  const [formations, setFormations] = useState(() => {
    const savedFormations = localStorage.getItem('formations');
    return savedFormations ? JSON.parse(savedFormations) : [];
  });

  // Charger les vraies données d'inscriptions depuis localStorage
  const [inscriptions, setInscriptions] = useState(() => {
    const savedInscriptions = localStorage.getItem('inscriptions');
    return savedInscriptions ? JSON.parse(savedInscriptions) : [];
  });

  // Charger les vraies données de paiements depuis localStorage
  const [paiements, setPaiements] = useState(() => {
    const savedPaiements = localStorage.getItem('paiements');
    return savedPaiements ? JSON.parse(savedPaiements) : [];
  });

  // Synchroniser les données quand elles changent
  useEffect(() => {
    const handleStorageChange = () => {
      const savedInscriptions = localStorage.getItem('inscriptions');
      const savedPaiements = localStorage.getItem('paiements');
      
      if (savedInscriptions) {
        setInscriptions(JSON.parse(savedInscriptions));
      }
      if (savedPaiements) {
        setPaiements(JSON.parse(savedPaiements));
      }
    };

    // Écouter les changements de localStorage
    window.addEventListener('storage', handleStorageChange);
    
    // Écouter les changements personnalisés pour les paiements
    const handlePaiementChange = () => {
      const savedPaiements = localStorage.getItem('paiements');
      if (savedPaiements) {
        setPaiements(JSON.parse(savedPaiements));
      }
    };
    
    window.addEventListener('paiementChange', handlePaiementChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('paiementChange', handlePaiementChange);
    };
  }, []);

  // Fonction pour obtenir les inscrits d'une formation (données réelles)
  const getInscritsForFormation = (formationId: number) => {
    const formation = formations.find(f => f.id === formationId);
    if (!formation) return [];
    
    return inscriptions.filter(inscription => inscription.formation === formation.nom);
  };

  // Fonction pour calculer le statut de paiement d'un inscrit en temps réel
  const getInscritPaiementStatus = (inscrit: any) => {
    const paiementsClient = paiements.filter(p => 
      p.client === inscrit.client && 
      p.formation === inscrit.formation && 
      p.statut === "Payé"
    );
    const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
    
    if (totalPaye >= inscrit.prix) {
      return "Payé";
    } else if (totalPaye > 0) {
      return "Partiel";
    } else {
      return "En attente";
    }
  };

  // Fonction pour calculer les montants de paiement d'un inscrit en temps réel
  const getInscritPaiementAmounts = (inscrit: any) => {
    const paiementsClient = paiements.filter(p => 
      p.client === inscrit.client && 
      p.formation === inscrit.formation && 
      p.statut === "Payé"
    );
    const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
    const acompte = inscrit.acompte || 0;
    const solde = inscrit.prix - totalPaye;
    
    return {
      totalPaye,
      acompte,
      solde
    };
  };

  // Fonction pour obtenir les statistiques de paiement (calcul dynamique)
  const getPaiementStats = (inscrits: any[]) => {
    const total = inscrits.length;
    
    // Calculer les statistiques basées sur les paiements réels
    const payes = inscrits.filter(inscription => {
      const paiementsClient = paiements.filter(p => 
        p.client === inscription.client && 
        p.formation === inscription.formation && 
        p.statut === "Payé"
      );
      const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
      return totalPaye >= inscription.prix;
    }).length;
    
    const partiels = inscrits.filter(inscription => {
      const paiementsClient = paiements.filter(p => 
        p.client === inscription.client && 
        p.formation === inscription.formation && 
        p.statut === "Payé"
      );
      const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
      return totalPaye > 0 && totalPaye < inscription.prix;
    }).length;
    
    const enAttente = total - payes - partiels;
    
    const totalCA = inscrits.reduce((acc, i) => acc + i.prix, 0);
    
    // Calculer le total encaissé basé sur les paiements réels
    const totalEncaissé = inscrits.reduce((acc, inscription) => {
      const paiementsClient = paiements.filter(p => 
        p.client === inscription.client && 
        p.formation === inscription.formation && 
        p.statut === "Payé"
      );
      return acc + paiementsClient.reduce((sum, p) => sum + p.montant, 0);
    }, 0);
    
    return { total, payes, partiels, enAttente, totalCA, totalEncaissé };
  };

  // Remplit les champs à l'ouverture du modal d'édition
  useEffect(() => {
    if (isEditOpen && selectedFormation) {
      setEditNom(selectedFormation.nom || "");
      setEditPrix(selectedFormation.prix?.toString() || "");
      setEditCapacite(selectedFormation.capacite?.toString() || "");
      setEditLieu(selectedFormation.lieu || "");
      setEditDescription(selectedFormation.description || "");
      setEditDateDebut(selectedFormation.dateDebut || "");
      setEditDateFin(selectedFormation.dateFin || "");
      setEditStatut(selectedFormation.statut || "");
      setEditCategorie(selectedFormation.categorie || "");
    }
  }, [isEditOpen, selectedFormation]);

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case "Active":
        return "bg-success text-success-foreground";
      case "Complète":
        return "bg-warning text-warning-foreground";
      case "Archivée":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-primary text-primary-foreground";
    }
  };

  const getCategoryColor = (categorie: string) => {
    switch (categorie) {
      case "Esthétique":
        return "bg-primary/10 text-primary border-primary/20";
      case "Voyage":
        return "bg-accent/10 text-accent border-accent/20";
      case "Premium":
        return "bg-warning/10 text-warning border-warning/20";
      default:
        return "bg-muted text-muted-foreground";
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

  // Fonction pour annuler une formation et créer des remboursements automatiques
  const cancelFormation = () => {
    if (!selectedFormation || !cancelReason.trim()) return;
    
    // 1. Marquer la formation comme annulée
    const updatedFormations = formations.map(f => {
      if (f.id === selectedFormation.id) {
        return {
          ...f,
          statut: "Annulée",
          dateAnnulation: new Date().toISOString().split('T')[0],
          raisonAnnulation: cancelReason
        };
      }
      return f;
    });
    setFormations(updatedFormations);
    localStorage.setItem('formations', JSON.stringify(updatedFormations));
    
    // 2. Obtenir tous les inscrits de cette formation
    const inscritsFormation = getInscritsForFormation(selectedFormation.id);
    
    // 3. Créer des paiements de remboursement pour chaque inscrit
    const newPaiements = [...paiements];
    inscritsFormation.forEach(inscription => {
      // Calculer le montant à rembourser (total des paiements payés)
      const paiementsPayes = paiements.filter(p => 
        p.client === inscription.client && 
        p.formation === inscription.formation && 
        p.statut === "Payé"
      );
      const montantARembourser = paiementsPayes.reduce((sum, p) => sum + p.montant, 0);
      
      if (montantARembourser > 0) {
        const remboursement = {
          id: Math.max(0, ...paiements.map(p => p.id)) + newPaiements.length + 1,
          client: inscription.client,
          formation: inscription.formation,
          montant: montantARembourser,
          datePaiement: new Date().toISOString().split('T')[0],
          dateEcheance: new Date().toISOString().split('T')[0],
          typePaiement: "Remboursement",
          modePaiement: "Remboursement",
          statut: "Payé",
          reference: `R${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}-${String(newPaiements.length + 1).padStart(3, '0')}`,
          notes: `Remboursement formation annulée: ${cancelReason}`
        };
        newPaiements.push(remboursement);
      }
      
      // Marquer l'inscription comme annulée
      const updatedInscriptions = inscriptions.map(i => {
        if (i.id === inscription.id) {
          return {
            ...i,
            statut: "Annulée",
            paiementStatut: "Remboursé",
            notes: `${i.notes ? i.notes + ' - ' : ''}Formation annulée: ${cancelReason}`
          };
        }
        return i;
      });
      setInscriptions(updatedInscriptions);
      localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));
    });
    
    setPaiements(newPaiements);
    localStorage.setItem('paiements', JSON.stringify(newPaiements));
    
    // Fermer le modal
    setIsCancelFormationOpen(false);
    setCancelReason("");
    setSelectedFormation(null);
  };

  // Fonction pour migrer les inscrits vers les experts
  const migrateInscritsToExperts = () => {
    if (!selectedFormation) return;
    
    const inscrits = getInscritsForFormation(selectedFormation.id);
    if (inscrits.length === 0) {
      alert('Aucun inscrit à migrer vers les experts');
      return;
    }

    // Charger les données clients et experts existants
    const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
    const existingExperts = JSON.parse(localStorage.getItem('experts') || '[]');
    
    // Fonction pour récupérer les informations complètes d'un client
    const getClientInfo = (clientName: string) => {
      const client = clientsData.find((c: any) => `${c.prenom} ${c.nom}` === clientName);
      return client || null;
    };

    // Créer les nouveaux experts à partir des inscrits
    const newExperts = inscrits
      .filter(inscrit => {
        const paiementStatus = getInscritPaiementStatus(inscrit);
        return paiementStatus === "Payé";
      })
      .map(inscrit => {
        const clientInfo = getClientInfo(inscrit.client);
        
        // Vérifier si l'expert existe déjà (par email)
        const existingExpert = existingExperts.find((e: any) => 
          e.email.toLowerCase() === (clientInfo?.email || '').toLowerCase()
        );
        
        if (existingExpert) {
          return null; // Skip si déjà expert
        }

        return {
          id: Math.max(0, ...existingExperts.map((e: any) => e.id)) + inscrit.id,
          prenom: clientInfo?.prenom || inscrit.client.split(' ')[0] || '',
          nom: clientInfo?.nom || inscrit.client.split(' ').slice(1).join(' ') || '',
          email: clientInfo?.email || '',
          telephone: clientInfo?.telephone || inscrit.telephone || '',
          adresse: clientInfo?.adresse || '',
          ville: clientInfo?.ville || '',
          codePostal: clientInfo?.codePostal || '',
          departement: clientInfo?.departement || '',
          pays: clientInfo?.pays || 'France',
          metier: clientInfo?.metier || 'Infirmier/Infirmière',
          specialite: 'Formation complétée',
          formationsSuivies: [selectedFormation.nom],
          dateCertification: inscrit.dateInscription,
          statut: 'Certifié',
          notes: `Migré depuis la formation "${selectedFormation.nom}" - ${inscrit.notes || ''}`,
          experience: 0,
          disponibilite: 'Disponible',
          tarifHoraire: 0,
          derniereActivite: new Date().toISOString().slice(0, 10)
        };
      })
      .filter(expert => expert !== null);

    if (newExperts.length === 0) {
      alert('Tous les inscrits sont déjà dans la liste des experts ou n\'ont pas payé intégralement');
      return;
    }

    // Ajouter les nouveaux experts
    const updatedExperts = [...existingExperts, ...newExperts];
    localStorage.setItem('experts', JSON.stringify(updatedExperts));
    
    // Déclencher un événement pour notifier les autres composants
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'experts',
      newValue: JSON.stringify(updatedExperts)
    }));

    alert(`Migration réussie ! ${newExperts.length} inscrits migrés vers les experts.`);
  };

  // Fonction pour imprimer la liste des inscrits
  const printInscritsList = () => {
    if (!selectedFormation) return;
    
    setIsPrinting(true);
    
    const inscrits = getInscritsForFormation(selectedFormation.id);
    const stats = getPaiementStats(inscrits);
    
    // Charger les données clients pour récupérer les informations complètes
    const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
    
    // Fonction pour récupérer les informations complètes d'un client
    const getClientInfo = (clientName: string) => {
      const client = clientsData.find((c: any) => `${c.prenom} ${c.nom}` === clientName);
      return client || null;
    };
    
    // Vérifier dynamiquement quelles colonnes afficher
    const hasEmails = inscrits.some(inscrit => {
      const clientInfo = getClientInfo(inscrit.client);
      return inscrit.clientEmail || (clientInfo && clientInfo.email);
    });
    
    const hasPhones = inscrits.some(inscrit => {
      const clientInfo = getClientInfo(inscrit.client);
      return inscrit.telephone || (clientInfo && clientInfo.telephone);
    });
    
    // Générer les en-têtes de colonnes dynamiquement
    const tableHeaders = [
      '<th>N°</th>',
      '<th>Nom</th>'
    ];
    
    if (hasEmails) tableHeaders.push('<th>Email</th>');
    if (hasPhones) tableHeaders.push('<th>Téléphone</th>');
    
    tableHeaders.push(
      '<th>Date inscription</th>',
      '<th>Prix</th>',
      '<th>Statut paiement</th>',
      '<th>Présence</th>'
    );
    
    // Générer les lignes de données dynamiquement
    const tableRows = inscrits.map((inscrit, index) => {
      const clientInfo = getClientInfo(inscrit.client);
      const email = inscrit.clientEmail || (clientInfo ? clientInfo.email : '');
      const phone = inscrit.telephone || (clientInfo ? clientInfo.telephone : '');
      
      const rowData = [
        `<td>${index + 1}</td>`,
        `<td>${inscrit.client}</td>`
      ];
      
      if (hasEmails) rowData.push(`<td>${email || '-'}</td>`);
      if (hasPhones) rowData.push(`<td>${phone || '-'}</td>`);
      
      const paiementStatus = getInscritPaiementStatus(inscrit);
      
      rowData.push(
        `<td>${new Date(inscrit.dateInscription).toLocaleDateString('fr-FR')}</td>`,
        `<td>${inscrit.prix}€</td>`,
        `<td>${paiementStatus}</td>`,
        `<td>□</td>`
      );
      
      return `<tr>${rowData.join('')}</tr>`;
    });
    
    // Créer le contenu HTML pour l'impression
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Liste des inscrits - ${selectedFormation.nom}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            font-size: 12px;
          }
          .header { 
            text-align: center; 
            margin-bottom: 30px; 
            border-bottom: 2px solid #333;
            padding-bottom: 15px;
          }
          .header h1 { 
            margin: 0; 
            color: #333; 
            font-size: 24px;
          }
          .header h2 { 
            margin: 10px 0; 
            color: #666; 
            font-size: 18px;
          }
          .header p { 
            margin: 5px 0; 
            color: #888; 
            font-size: 14px;
          }
          .stats { 
            display: flex; 
            justify-content: space-around; 
            margin-bottom: 30px; 
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
          }
          .stat-item { 
            text-align: center; 
            padding: 0 10px;
          }
          .stat-item strong { 
            display: block; 
            font-size: 14px; 
            color: #333;
          }
          .stat-item span { 
            font-size: 18px; 
            font-weight: bold; 
            color: #007bff;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px; 
            font-size: 11px;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 6px; 
            text-align: left; 
            vertical-align: middle;
          }
          th { 
            background-color: #f2f2f2; 
            font-weight: bold; 
            color: #333;
          }
          .presence-cell { 
            text-align: center; 
            font-size: 16px;
          }
          .footer { 
            margin-top: 30px; 
            text-align: center; 
            font-size: 10px; 
            color: #666;
            border-top: 1px solid #ddd;
            padding-top: 10px;
          }
          @media print {
            body { margin: 10px; }
            .stats { background: #f8f9fa !important; }
            th { background-color: #f2f2f2 !important; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Liste des inscrits</h1>
          <h2>${selectedFormation.nom}</h2>
          <p>Date d'impression: ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
        
        <div class="stats">
          <div class="stat-item">
            <strong>Total inscrits</strong>
            <span>${stats.total}</span>
          </div>
          <div class="stat-item">
            <strong>Payés</strong>
            <span style="color: #28a745;">${stats.payes}</span>
          </div>
          <div class="stat-item">
            <strong>Partiels</strong>
            <span style="color: #ffc107;">${stats.partiels}</span>
          </div>
          <div class="stat-item">
            <strong>En attente</strong>
            <span style="color: #dc3545;">${stats.enAttente}</span>
          </div>
          <div class="stat-item">
            <strong>CA total</strong>
            <span style="color: #007bff;">${stats.totalCA.toLocaleString()}€</span>
          </div>
          <div class="stat-item">
            <strong>Encaissé</strong>
            <span style="color: #28a745;">${stats.totalEncaissé.toLocaleString()}€</span>
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              ${tableHeaders.join('')}
            </tr>
          </thead>
          <tbody>
            ${tableRows.join('')}
          </tbody>
        </table>
        
        <div class="footer">
          <p>Document généré automatiquement le ${new Date().toLocaleString('fr-FR')}</p>
          <p>Formation: ${selectedFormation.nom} | Total: ${inscrits.length} inscrit(s)</p>
        </div>
      </body>
      </html>
    `;
    
    // Ouvrir une nouvelle fenêtre pour l'impression
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
    
    setIsPrinting(false);
  };

  // Filtre les formations selon l'archive et la recherche
  const filteredFormations = formations.filter(formation => {
    const matchesSearch = formation.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    formation.categorie.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         formation.lieu.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesArchive = filterArchive === "all" || 
                          (filterArchive === "active" && formation.statut !== "Archivée") ||
                          (filterArchive === "archived" && formation.statut === "Archivée");
    
    return matchesSearch && matchesArchive;
  });

  const statutOptions = FORMATION_STATUS_OPTIONS;
  const categorieOptions = ["Esthétique", "Voyage", "Premium"];
  const typeFormationOptions = ["présentiel", "en ligne", "hybride"];

  // Gabarit pour l'import - basé sur le formulaire d'ajout
  const formationTemplate = [
    {
      nom: "Formation Esthétique Avancée",
      prix: 2500,
      capacite: 50,
      lieu: "Paris",
      description: "Formation complète en techniques esthétiques avancées avec certification",
      formateur: "Marie Dupont",
      typeFormation: "présentiel",
      dateDebut: "2024-02-15",
      dateFin: "2024-02-19",
      statut: "Active",
      categorie: "Esthétique"
    }
  ];

  const requiredColumns = ["nom", "prix", "capacite", "lieu", "description", "formateur", "typeFormation", "statut", "categorie"];

  // Fonction pour télécharger le gabarit
  const downloadTemplate = () => {
    const csv = Papa.unparse(formationTemplate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'gabarit_formations.csv');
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
      if (!row.nom || !row.prix || !row.capacite) {
        errors.push(`Ligne ${rowNumber}: Nom, prix et capacité requis`);
        return;
      }

      // Conversion des types
      const prix = parseFloat(row.prix);
      if (isNaN(prix) || prix < 0) {
        errors.push(`Ligne ${rowNumber}: Prix invalide`);
        return;
      }

      const capacite = parseInt(row.capacite);
      if (isNaN(capacite) || capacite < 1) {
        errors.push(`Ligne ${rowNumber}: Capacité invalide`);
        return;
      }

      // Créer l'objet formation
      const formation = {
        id: Math.max(0, ...formations.map(f => f.id)) + validData.length + 1,
        nom: row.nom,
        description: row.description || "",
        prix: prix,
        duree: "Non spécifiée",
        capacite: capacite,
        inscrits: 0,
        lieu: row.lieu || "",
        dateDebut: row.dateDebut || "",
        dateFin: row.dateFin || "",
        statut: row.statut || "Active",
        categorie: row.categorie || "Esthétique",
        formateur: row.formateur || "",
        typeFormation: row.typeFormation || "présentiel"
      };

      validData.push(formation);
    });

    setImportedData(validData);
    setImportErrors(errors);
  };

  // Fonction pour confirmer l'import
  const confirmImport = () => {
    if (importedData.length > 0) {
      const newFormations = [...formations, ...importedData];
      setFormations(newFormations);
      // Sauvegarder dans localStorage
      localStorage.setItem('formations', JSON.stringify(newFormations));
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
    // Ne pas réinitialiser selectedFormation car il peut être utilisé pour d'autres fonctionnalités
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestion des Formations</h1>
          <p className="text-muted-foreground">Créez et gérez vos formations</p>
          {formations.length > 0 && (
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
            onClick={() => setIsDevisDialogOpen(true)}
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
          >
            <FileText className="h-4 w-4 mr-2" />
            Générer Devis
          </Button>
          <Button 
            onClick={() => {
              localStorage.setItem('formations', JSON.stringify(formations));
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
              if (confirm('Êtes-vous sûr de vouloir effacer toutes les formations ? Cette action est irréversible.')) {
                setFormations([]);
                localStorage.removeItem('formations');
                alert('Toutes les formations ont été effacées.');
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
              Nouvelle Formation
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Créer une nouvelle formation</DialogTitle>
              <DialogDescription>
                Renseignez les informations de la formation
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nom">Nom de la formation</Label>
                  <Input id="nom" placeholder="Ex : Formation Esthétique Avancée" />
                </div>
                <div>
                  <Label htmlFor="prix">Prix (€)</Label>
                  <Input id="prix" type="number" placeholder="Ex : 2500" />
                </div>
                <div>
                  <Label htmlFor="capacite">Capacité</Label>
                  <Input id="capacite" type="number" placeholder="Nombre de places" />
                </div>
                <div>
                  <Label htmlFor="lieu">Lieu</Label>
                  <Input id="lieu" placeholder="Ex : Paris, En ligne..." />
                </div>
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" placeholder="Description détaillée de la formation" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="formateur">Formateur / Formatrice (facultatif)</Label>
                  <Input id="formateur" value={formateur} onChange={e => setFormateur(e.target.value)} placeholder="Nom du formateur ou formatrice" />
                </div>
                <div>
                  <Label htmlFor="typeFormation">Type de formation</Label>
                  <select id="typeFormation" value={typeFormation} onChange={e => setTypeFormation(e.target.value)} className="w-full border rounded-md p-2">
                    {typeFormationOptions.map(opt => <option key={opt} value={opt}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <Label>Sessions (périodes)</Label>
                {sessions.map((session, idx) => (
                  <div key={idx} className="flex gap-2 items-center mb-2">
                    <Input type="date" value={session.dateDebut} onChange={e => setSessions(sessions => sessions.map((s, i) => i === idx ? { ...s, dateDebut: e.target.value } : s))} placeholder="Début" />
                    <span>au</span>
                    <Input type="date" value={session.dateFin} onChange={e => setSessions(sessions => sessions.map((s, i) => i === idx ? { ...s, dateFin: e.target.value } : s))} placeholder="Fin" />
                    {sessions.length > 1 && (
                      <Button variant="outline" size="sm" onClick={() => setSessions(sessions => sessions.filter((_, i) => i !== idx))}>Supprimer</Button>
                    )}
                  </div>
                ))}
                <Button variant="secondary" size="sm" onClick={() => setSessions([...sessions, { dateDebut: "", dateFin: "" }])}>Ajouter une session</Button>
                <div className="text-xs text-muted-foreground mt-1">
                  💡 <strong>Astuce :</strong> Si vous ajoutez plusieurs sessions, une formation sera automatiquement créée pour chaque session avec le mois dans le nom (ex: "Formation - Janvier", "Formation - Février")
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="statut">Statut</Label>
                  <select id="statut" className="w-full border rounded-md p-2">
                    {statutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="categorie">Catégorie</Label>
                  <select id="categorie" className="w-full border rounded-md p-2">
                    {categorieOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-4">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button onClick={() => {
                const nom = (document.getElementById('nom') as HTMLInputElement)?.value || "";
                const prix = (document.getElementById('prix') as HTMLInputElement)?.value || "";
                const capacite = (document.getElementById('capacite') as HTMLInputElement)?.value || "";
                const lieu = (document.getElementById('lieu') as HTMLInputElement)?.value || "";
                const description = (document.getElementById('description') as HTMLTextAreaElement)?.value || "";
                const statut = (document.getElementById('statut') as HTMLSelectElement)?.value || "Active";
                const categorie = (document.getElementById('categorie') as HTMLSelectElement)?.value || "Esthétique";
                
                const baseFormation = {
                  nom,
                  description,
                  prix: Number(prix),
                  duree: "Non spécifiée",
                  capacite: Number(capacite),
                  inscrits: 0,
                  lieu,
                  dateDebut: sessions[0]?.dateDebut || "",
                  dateFin: sessions[0]?.dateFin || "",
                  statut,
                  categorie,
                  formateur: formateur,
                  typeFormation: typeFormation
                };

                // Filtrer les sessions qui ont des dates
                const validSessions = sessions.filter(session => session.dateDebut && session.dateFin);
                
                let newFormations = [];
                
                if (validSessions.length > 1) {
                  // Créer une formation pour chaque session avec le mois dans le nom
                  newFormations = createFormationsForSessions(baseFormation, validSessions);
                } else {
                  // Créer une seule formation (comportement original)
                  const newFormation = {
                    ...baseFormation,
                    id: Math.max(0, ...formations.map(f => f.id)) + 1
                  };
                  newFormations = [newFormation];
                }
                
                const updatedFormations = [...formations, ...newFormations];
                setFormations(updatedFormations);
                localStorage.setItem('formations', JSON.stringify(updatedFormations));
                
                // Afficher un message de confirmation
                if (validSessions.length > 1) {
                  alert(`${newFormations.length} formations ont été créées pour les sessions définies !`);
                } else {
                  alert('Formation créée avec succès !');
                }
                
                setIsDialogOpen(false);
                setFormateur("");
                setTypeFormation("présentiel");
                setSessions([{ dateDebut: "", dateFin: "" }]);
              }}>
                Créer la formation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
        <Input
          placeholder="Rechercher une formation..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
        </div>
        <Select value={filterArchive} onValueChange={setFilterArchive}>
          <SelectTrigger className="w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filtrer par statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Formations actives</SelectItem>
            <SelectItem value="archived">Formations archivées</SelectItem>
            <SelectItem value="all">Toutes les formations</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Formations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFormations.map((formation) => (
          <Card key={formation.id} className="shadow-card hover:shadow-elegant transition-all duration-300">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <CardTitle className="text-lg">{formation.nom}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className={getCategoryColor(formation.categorie)}>
                      {formation.categorie}
                    </Badge>
                    <Badge className={getStatusColor(formation.statut)}>
                      {formation.statut}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{formation.description}</p>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center">
                  <Euro className="h-4 w-4 mr-2 text-primary" />
                  <span className="font-semibold">{formation.prix.toLocaleString()} €</span>
                </div>
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-2 text-primary" />
                  <span>{formation.inscrits}/{formation.capacite}</span>
                </div>
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-2 text-primary" />
                  <span>{formation.duree}</span>
                </div>
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2 text-primary" />
                  <span>{formation.lieu}</span>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                Du {new Date(formation.dateDebut).toLocaleDateString('fr-FR')} 
                au {new Date(formation.dateFin).toLocaleDateString('fr-FR')}
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" onClick={() => { setSelectedFormation(formation); setIsInscritsOpen(true); }}>
                    <Users className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setSelectedFormation(formation); setIsViewOpen(true); }}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setSelectedFormation(formation); setIsEditOpen(true); }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setSelectedFormation(formation); setIsDuplicateOpen(true); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => { setSelectedFormation(formation); setIsDeleteOpen(true); }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Taux de remplissage</div>
                  <div className="text-sm font-semibold">
                    {Math.round((formation.inscrits / formation.capacite) * 100)}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Statistics Summary */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Résumé des Formations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">{formations.filter(f => f.statut !== "Archivée").length}</div>
              <div className="text-sm text-muted-foreground">Formations actives</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">{formations.filter(f => f.statut === "Archivée").length}</div>
              <div className="text-sm text-muted-foreground">Formations archivées</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {formations.reduce((acc, f) => acc + f.inscrits, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total inscrits</div>
            </div>
            <div className="text-center p-4 bg-gradient-secondary rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {Math.round((formations.reduce((acc, f) => acc + f.inscrits, 0) / formations.reduce((acc, f) => acc + f.capacite, 0)) * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Taux global</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Consultation des Inscrits */}
      <Dialog open={isInscritsOpen} onOpenChange={setIsInscritsOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Liste des inscrits - {selectedFormation?.nom}</DialogTitle>
            <DialogDescription>
              Détails des participants et de leurs paiements
            </DialogDescription>
          </DialogHeader>
          {selectedFormation && (
            <div className="space-y-6">
              {/* Statistiques de la formation */}
              {(() => {
                const inscrits = getInscritsForFormation(selectedFormation.id);
                const stats = getPaiementStats(inscrits);
                
                // Calculer le nombre d'inscrits éligibles pour la migration
                const existingExperts = JSON.parse(localStorage.getItem('experts') || '[]');
                const clientsData = JSON.parse(localStorage.getItem('clients') || '[]');
                
                const getClientInfo = (clientName: string) => {
                  const client = clientsData.find((c: any) => `${c.prenom} ${c.nom}` === clientName);
                  return client || null;
                };
                
                const inscritsEligibles = inscrits.filter(inscrit => {
                  const clientInfo = getClientInfo(inscrit.client);
                  const paiementStatus = getInscritPaiementStatus(inscrit);
                  const isPaye = paiementStatus === "Payé";
                  const isNotAlreadyExpert = !existingExperts.find((e: any) => 
                    e.email.toLowerCase() === (clientInfo?.email || '').toLowerCase()
                  );
                  return isPaye && isNotAlreadyExpert;
                }).length;
                
                return (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Statistiques</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{stats.total}</div>
                          <div className="text-muted-foreground">Inscrits</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-success">{stats.payes}</div>
                          <div className="text-muted-foreground">Payés</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-warning">{stats.partiels}</div>
                          <div className="text-muted-foreground">Partiels</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-destructive">{stats.enAttente}</div>
                          <div className="text-muted-foreground">En attente</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{inscritsEligibles}</div>
                          <div className="text-muted-foreground">Éligibles Experts</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                        <div className="text-center">
                          <div className="text-lg font-bold text-primary">{stats.totalCA.toLocaleString()} €</div>
                          <div className="text-muted-foreground">CA total</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-success">{stats.totalEncaissé.toLocaleString()} €</div>
                          <div className="text-muted-foreground">Encaissé</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* Actions */}
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">Liste des participants</h3>
                <div className="flex gap-2">
                  <Button 
                    onClick={printInscritsList} 
                    variant="outline" 
                    disabled={isPrinting}
                    className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    {isPrinting ? 'Impression...' : 'Imprimer liste'}
                  </Button>
                  <Button 
                    onClick={migrateInscritsToExperts} 
                    variant="outline"
                    className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Migrer vers Experts
                  </Button>
                  {selectedFormation?.statut === "Active" && (
                    <Button 
                      onClick={() => setIsCancelFormationOpen(true)} 
                      variant="outline"
                      className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Annuler formation
                    </Button>
                  )}
                </div>
              </div>

              {/* Liste des inscrits */}
              <div className="space-y-4">
                {getInscritsForFormation(selectedFormation.id).map((inscrit) => {
                  const paiementStatus = getInscritPaiementStatus(inscrit);
                  const paiementAmounts = getInscritPaiementAmounts(inscrit);
                  
                  return (
                    <Card key={inscrit.id} className="shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <h4 className="font-semibold">{inscrit.client}</h4>
                              <Badge className={getPaiementColor(paiementStatus)}>
                                {paiementStatus}
                              </Badge>
                              <Badge variant="outline">{inscrit.statut}</Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                              <div className="flex items-center">
                                <Calendar className="h-4 w-4 mr-2 text-primary" />
                                <span>Inscrit le {new Date(inscrit.dateInscription).toLocaleDateString('fr-FR')}</span>
                              </div>
                              <div className="flex items-center">
                                <Euro className="h-4 w-4 mr-2 text-primary" />
                                <span className="font-semibold">{inscrit.prix.toLocaleString()} €</span>
                              </div>
                              <div className="flex items-center">
                                <span className="text-muted-foreground">Payé: </span>
                                <span className="font-semibold text-success ml-1">{paiementAmounts.totalPaye.toLocaleString()} €</span>
                              </div>
                              <div className="flex items-center">
                                <span className="text-muted-foreground">Reste: </span>
                                <span className={`font-semibold ml-1 ${paiementAmounts.solde > 0 ? "text-destructive" : "text-success"}`}>
                                  {paiementAmounts.solde.toLocaleString()} €
                                </span>
                              </div>
                            </div>
                            
                            <div className="text-sm text-muted-foreground">
                              <div>Email: {inscrit.email}</div>
                              <div>Téléphone: {inscrit.telephone}</div>
                              <div>Paiement: {inscrit.modalitePaiement}</div>
                            </div>
                          </div>
                        </div>

                        {inscrit.notes && (
                          <div className="mt-3 p-2 bg-secondary/50 rounded text-sm">
                            <strong>Notes:</strong> {inscrit.notes}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
                
                {getInscritsForFormation(selectedFormation.id).length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Aucun inscrit pour cette formation</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Voir */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Détails de la formation</DialogTitle>
          </DialogHeader>
          {selectedFormation && (
            <div className="space-y-2">
              <div><strong>Nom :</strong> {selectedFormation.nom}</div>
              <div><strong>Description :</strong> {selectedFormation.description}</div>
              <div><strong>Prix :</strong> {selectedFormation.prix} €</div>
              <div><strong>Capacité :</strong> {selectedFormation.capacite}</div>
              <div><strong>Lieu :</strong> {selectedFormation.lieu}</div>
              <div><strong>Statut :</strong> {selectedFormation.statut}</div>
              <div><strong>Catégorie :</strong> {selectedFormation.categorie}</div>
              <div><strong>Formateur :</strong> {selectedFormation.formateur || "Non assigné"}</div>
              <div><strong>Type :</strong> {selectedFormation.typeFormation}</div>
              <div><strong>Dates :</strong> Du {selectedFormation.dateDebut} au {selectedFormation.dateFin}</div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog Modifier (réutilise le formulaire, pré-rempli) */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Modifier la formation</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="edit-nom">Nom</Label>
              <Input id="edit-nom" value={editNom} onChange={e => setEditNom(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="edit-prix">Prix (€)</Label>
              <Input id="edit-prix" type="number" value={editPrix} onChange={e => setEditPrix(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="edit-capacite">Capacité</Label>
              <Input id="edit-capacite" type="number" value={editCapacite} onChange={e => setEditCapacite(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="edit-lieu">Lieu</Label>
              <Input id="edit-lieu" value={editLieu} onChange={e => setEditLieu(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea id="edit-description" value={editDescription} onChange={e => setEditDescription(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <div>
                <Label htmlFor="edit-dateDebut">Début</Label>
                <Input id="edit-dateDebut" type="date" value={editDateDebut} onChange={e => setEditDateDebut(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="edit-dateFin">Fin</Label>
                <Input id="edit-dateFin" type="date" value={editDateFin} onChange={e => setEditDateFin(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-typeFormation">Type de formation</Label>
              <select id="edit-typeFormation" value={typeFormation} onChange={e => setTypeFormation(e.target.value)} className="w-full border rounded-md p-2">
                {typeFormationOptions.map(opt => <option key={opt} value={opt}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <div>
                <Label htmlFor="edit-statut">Statut</Label>
                <select id="edit-statut" value={editStatut} onChange={e => setEditStatut(e.target.value)} className="w-full border rounded-md p-2">
                  {statutOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-categorie">Catégorie</Label>
                <select id="edit-categorie" value={editCategorie} onChange={e => setEditCategorie(e.target.value)} className="w-full border rounded-md p-2">
                  {categorieOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const updatedFormations = formations.map(f => f.id === selectedFormation.id ? {
                ...f,
                nom: editNom,
                prix: Number(editPrix),
                capacite: Number(editCapacite),
                lieu: editLieu,
                description: editDescription,
                dateDebut: editDateDebut,
                dateFin: editDateFin,
                statut: editStatut,
                categorie: editCategorie,
                typeFormation: typeFormation
              } : f);
              setFormations(updatedFormations);
              // Sauvegarder dans localStorage
              localStorage.setItem('formations', JSON.stringify(updatedFormations));
              setIsEditOpen(false);
              setSelectedFormation(null);
            }}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Dupliquer */}
      <Dialog open={isDuplicateOpen} onOpenChange={setIsDuplicateOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Dupliquer la formation</DialogTitle>
          </DialogHeader>
          <div>
            Voulez-vous dupliquer la formation <strong>"{selectedFormation?.nom}"</strong> ?
            <br />
            <br />
            Une copie sera créée avec le nom "{selectedFormation?.nom} (Copie)" et les dates seront réinitialisées.
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDuplicateOpen(false)}>Annuler</Button>
            <Button onClick={() => duplicateFormation(selectedFormation)}>Dupliquer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Supprimer */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Supprimer la formation</DialogTitle>
          </DialogHeader>
          <div>Voulez-vous vraiment supprimer cette formation ?</div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => {
              const updatedFormations = formations.filter(f => f.id !== selectedFormation.id);
              setFormations(updatedFormations);
              // Sauvegarder dans localStorage
              localStorage.setItem('formations', JSON.stringify(updatedFormations));
              setIsDeleteOpen(false);
              setSelectedFormation(null);
            }}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Import */}
      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Import de formations</DialogTitle>
            <DialogDescription>
              Importez des formations depuis un fichier CSV ou Excel.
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
                  {importedData.length} formations prêtes à être importées
                </div>
                <div className="text-xs text-green-600">
                  Colonnes détectées: {Object.keys(importedData[0]).join(', ')}
                </div>
                {/* Aperçu des données */}
                <div className="mt-3">
                  <p className="text-xs font-medium text-green-700 mb-2">Aperçu des données :</p>
                  <div className="max-h-32 overflow-y-auto">
                    {importedData.slice(0, 3).map((formation, index) => (
                      <div key={index} className="text-xs text-green-600 bg-green-100 p-2 rounded mb-1">
                        {formation.nom} - {formation.prix}€ - {formation.lieu}
                      </div>
                    ))}
                    {importedData.length > 3 && (
                      <div className="text-xs text-green-600 italic">
                        ... et {importedData.length - 3} autres formations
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
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={cancelImport}>
                Annuler
              </Button>
              <Button
                onClick={confirmImport}
                disabled={importedData.length === 0 || importErrors.length > 0}
                className={importedData.length > 0 ? "bg-green-600 hover:bg-green-700" : ""}
              >
                {importedData.length === 0 ? "Importer" : `Confirmer l'import (${importedData.length} formations)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Annulation de Formation */}
      <Dialog open={isCancelFormationOpen} onOpenChange={setIsCancelFormationOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              Annuler la formation
            </DialogTitle>
            <DialogDescription>
              Cette action va annuler la formation "{selectedFormation?.nom}" et créer automatiquement des remboursements pour tous les inscrits.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="cancel-reason">Raison de l'annulation</Label>
              <Textarea 
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ex: Problème technique, manque de participants, annulation du formateur..."
                rows={3}
              />
            </div>
            
            {selectedFormation && (() => {
              const inscrits = getInscritsForFormation(selectedFormation.id);
              const stats = getPaiementStats(inscrits);
              return (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h4 className="font-medium text-red-800 mb-2">Impact de l'annulation :</h4>
                  <ul className="text-sm text-red-700 space-y-1">
                    <li>• {inscrits.length} inscrit(s) seront notifiés</li>
                    <li>• {stats.totalEncaissé.toLocaleString()}€ seront remboursés</li>
                    <li>• {stats.payes} personne(s) ayant payé intégralement</li>
                    <li>• {stats.partiels} personne(s) avec paiement partiel</li>
                    <li>• {stats.enAttente} personne(s) en attente de paiement</li>
                  </ul>
                </div>
              );
            })()}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => {
              setIsCancelFormationOpen(false);
              setCancelReason("");
            }}>
              Annuler
            </Button>
            <Button 
              onClick={cancelFormation}
              disabled={!cancelReason.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              Confirmer l'annulation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
                        {client.prenom} {client.nom} - {client.email} ({client.metier || "Non renseigné"})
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
                        <strong>Aucun client enregistré.</strong> Veuillez d'abord ajouter un client dans la page "Clients".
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

export default Formations;