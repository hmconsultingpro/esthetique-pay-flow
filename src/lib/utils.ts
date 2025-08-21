import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Fonction centralisée pour générer des références simplifiées
export const generateSimpleReference = (type: 'paiement' | 'inscription' | 'facture' | 'import' | 'devis', id: number, options?: {
  typePaiement?: string;
  modePaiement?: string;
  clientName?: string;
  formationName?: string;
}) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  
  switch (type) {
    case 'paiement':
      if (options?.typePaiement && options?.modePaiement) {
        // Codes simplifiés pour les types de paiement
        const typeCodes: Record<string, string> = {
          'Acompte': 'A',
          'Solde': 'S',
          'Intégral': 'I',
          'Écheance': 'E'
        };
        
        // Codes simplifiés pour les modes de paiement
        const modeCodes: Record<string, string> = {
          'CB': 'C',
          'Virement': 'V',
          'PayPal': 'P',
          'Espèces': 'E'
        };
        
        const typeCode = typeCodes[options.typePaiement] || 'P';
        const modeCode = modeCodes[options.modePaiement] || 'X';
        
        return `${typeCode}${modeCode}${year}${month}${day}-${String(id).padStart(3, '0')}`;
      }
      return `P${year}${month}${day}-${String(id).padStart(3, '0')}`;
      
    case 'inscription':
      return `I${year}${month}${day}-${String(id).padStart(3, '0')}`;
      
    case 'facture':
      if (options?.clientName && options?.formationName) {
        // Facture globale : initiales client + formation + date
        const clientInitials = options.clientName.split(' ').map(n => n[0]).join('').toUpperCase();
        const formationInitials = options.formationName.split(' ').map(n => n[0]).join('').toUpperCase();
        return `F${clientInitials}${formationInitials}${year}${month}${day}`;
      }
      return `F${year}${month}${day}-${String(id).padStart(3, '0')}`;
      
    case 'import':
      return `IMP${year}${month}${day}-${String(id).padStart(3, '0')}`;
      
    case 'devis':
      if (options?.clientName && options?.formationName) {
        // Devis : initiales client + formation + date
        const clientInitials = options.clientName.split(' ').map(n => n[0]).join('').toUpperCase();
        const formationInitials = options.formationName.split(' ').map(n => n[0]).join('').toUpperCase();
        return `D${clientInitials}${formationInitials}${year}${month}${day}`;
      }
      return `D${year}${month}${day}-${String(id).padStart(3, '0')}`;
      
    default:
      return `REF${year}${month}${day}-${String(id).padStart(3, '0')}`;
  }
};

// Fonction pour synchroniser les inscriptions avec les paiements
export const synchronizeInscriptionsWithPayments = () => {
  try {
    // Récupérer les données depuis localStorage
    const inscriptionsData = localStorage.getItem('inscriptions');
    const paiementsData = localStorage.getItem('paiements');
    
    if (!inscriptionsData || !paiementsData) {
      console.log('Données manquantes pour la synchronisation');
      return;
    }
    
    const inscriptions = JSON.parse(inscriptionsData);
    const paiements = JSON.parse(paiementsData);
    
    // Mettre à jour chaque inscription
    const updatedInscriptions = inscriptions.map((inscription: any) => {
      // Trouver tous les paiements pour cette inscription (même client + formation)
      const inscriptionPayments = paiements.filter((paiement: any) => 
        paiement.client === inscription.client && 
        paiement.formation === inscription.formation
      );
      
      if (inscriptionPayments.length === 0) {
        return inscription;
      }
      
      // Calculer le total payé
      const totalPaye = inscriptionPayments
        .filter((p: any) => p.statut === "Payé")
        .reduce((sum: number, p: any) => sum + p.montant, 0);
      
      // Calculer le solde restant
      const soldeRestant = inscription.prix - totalPaye;
      
      // Déterminer le statut de paiement
      let paiementStatut = "En attente";
      if (totalPaye >= inscription.prix) {
        paiementStatut = "Payé";
      } else if (totalPaye > 0) {
        paiementStatut = "Partiel";
      }
      
      // Mettre à jour l'inscription
      return {
        ...inscription,
        acompte: inscriptionPayments
          .filter((p: any) => p.typePaiement === "Acompte" && p.statut === "Payé")
          .reduce((sum: number, p: any) => sum + p.montant, 0),
        solde: soldeRestant,
        paiementStatut: paiementStatut,
        totalPaye: totalPaye
      };
    });
    
    // Sauvegarder les inscriptions mises à jour
    localStorage.setItem('inscriptions', JSON.stringify(updatedInscriptions));
    
    // Déclencher un événement pour notifier les autres composants
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'inscriptions',
      newValue: JSON.stringify(updatedInscriptions)
    }));
    
    console.log('Synchronisation des inscriptions terminée');
    return updatedInscriptions;
  } catch (error) {
    console.error('Erreur lors de la synchronisation des inscriptions:', error);
  }
};

// Fonction pour calculer les statistiques d'une inscription
export const calculateInscriptionStats = (inscription: any, paiements: any[]) => {
  const inscriptionPayments = paiements.filter((paiement: any) => 
    paiement.client === inscription.client && 
    paiement.formation === inscription.formation
  );
  
  const totalPaye = inscriptionPayments
    .filter((p: any) => p.statut === "Payé")
    .reduce((sum: number, p: any) => sum + p.montant, 0);
  
  const soldeRestant = inscription.prix - totalPaye;
  
  let paiementStatut = "En attente";
  if (totalPaye >= inscription.prix) {
    paiementStatut = "Payé";
  } else if (totalPaye > 0) {
    paiementStatut = "Partiel";
  }
  
  return {
    totalPaye,
    soldeRestant,
    paiementStatut,
    nombrePaiements: inscriptionPayments.length,
    paiementsPayes: inscriptionPayments.filter((p: any) => p.statut === "Payé").length
  };
};

// Fonction utilitaire pour arrondir les montants à 2 décimales
export const roundToTwoDecimals = (amount: number): number => {
  return Math.round(amount * 100) / 100;
};

// Fonction utilitaire pour formater un montant en euros
export const formatAmount = (amount: number): string => {
  return roundToTwoDecimals(amount).toFixed(2);
};

// Fonction utilitaire pour exporter en CSV avec gestion optimisée des accents
export const exportToCSV = (data: any[], headers: string[], filename: string) => {
  if (data.length === 0) {
    alert('Aucune donnée à exporter');
    return;
  }

  // Préparer les lignes de données avec vérification et nettoyage des accents
  const rows = data.map(row => 
    headers.map(header => {
      const value = row[header] || row[header.toLowerCase()] || '';
      // Nettoyer et formater les valeurs avec préservation des accents
      if (value === null || value === undefined) return 'N/A';
      if (typeof value === 'string') {
        // Nettoyer les caractères spéciaux mais préserver les accents
        return value.trim().replace(/[\r\n]/g, ' ');
      }
      return String(value);
    })
  );

  // Créer le contenu CSV avec gestion optimisée des accents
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
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
  
  // Notification de succès
  alert(`Export terminé avec succès ! ${data.length} entrées exportées.`);
};
