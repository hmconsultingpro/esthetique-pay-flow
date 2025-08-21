// Données centralisées pour l'application
// Ce fichier contient toutes les données mock qui doivent être partagées entre les modules

export interface Client {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  adresse: string;
  metier: "Infirmier/Infirmière" | "Praticien/Praticienne" | "Autres";
  dateInscription: string;
  formations: string[];
  totalDepense: number;
  statut: "Actif" | "En cours" | "Nouveau" | "Inactif";
  derniereActivite: string;
  notes?: string;
}

export interface Formation {
  id: number;
  nom: string;
  prix: number;
  duree: string;
  capacite: number;
  lieu: string;
  description: string;
  formateur?: string;
  typeFormation: "presentiel" | "en ligne" | "hybride";
  statut: "Active" | "En cours" | "Terminée" | "Annulée";
  categorie: "Esthétique" | "Wellness" | "Premium" | "Basic";
  sessions?: Array<{
    dateDebut: string;
    dateFin: string;
  }>;
}

export interface Paiement {
  id: number;
  client: string;
  formation: string;
  montant: number;
  datePaiement: string | null;
  dateEcheance: string;
  typePaiement: "Acompte" | "Écheance" | "Intégral" | "Solde";
  modePaiement: "CB" | "Virement" | "PayPal" | "Espèces";
  statut: "Payé" | "En attente" | "Retard" | "Programmé";
  reference: string;
  notes?: string;
}

export interface Inscription {
  id: number;
  client: string;
  clientEmail: string;
  formation: string;
  dateInscription: string;
  dateFormation: string;
  prix: number;
  acompte: number;
  solde: number;
  statut: "Confirmée" | "En cours" | "En attente" | "Annulée";
  paiementStatut: "Payé" | "Partiel" | "En attente";
  modalitePaiement: string;
  notes?: string;
}

// Données mock centralisées
export const mockClients: Client[] = [
  {
    id: 1,
    prenom: "Marie",
    nom: "Dubois",
    email: "marie.dubois@email.com",
    telephone: "06 12 34 56 78",
    adresse: "123 Rue de la Paix, 75001 Paris",
    metier: "Infirmier/Infirmière",
    dateInscription: "2024-01-15",
    formations: ["Esthétique Avancée", "Formation Premium"],
    totalDepense: 5700,
    statut: "Actif",
    derniereActivite: "2024-01-20",
    notes: "Cliente VIP, très satisfaite des formations"
  },
  {
    id: 2,
    prenom: "Jean",
    nom: "Martin",
    email: "jean.martin@email.com",
    telephone: "06 98 76 54 32",
    adresse: "456 Avenue des Champs, 69000 Lyon",
    metier: "Praticien/Praticienne",
    dateInscription: "2024-01-10",
    formations: ["Voyage Wellness"],
    totalDepense: 1800,
    statut: "En cours",
    derniereActivite: "2024-01-18",
    notes: "Paiement en plusieurs fois accepté"
  },
  {
    id: 3,
    prenom: "Sophie",
    nom: "Leclerc",
    email: "sophie.leclerc@email.com",
    telephone: "06 55 44 33 22",
    adresse: "789 Boulevard du Sud, 13000 Marseille",
    metier: "Autres",
    dateInscription: "2023-12-20",
    formations: ["Formation Premium", "Esthétique Basic"],
    totalDepense: 4700,
    statut: "Actif",
    derniereActivite: "2024-01-19",
    notes: "Recommandée par Marie Dubois"
  },
  {
    id: 4,
    prenom: "Paul",
    nom: "Moreau",
    email: "paul.moreau@email.com",
    telephone: "06 11 22 33 44",
    adresse: "321 Rue de Nice, 06000 Nice",
    metier: "Infirmier/Infirmière",
    dateInscription: "2024-01-05",
    formations: ["Esthétique Basic"],
    totalDepense: 1500,
    statut: "Nouveau",
    derniereActivite: "2024-01-17",
    notes: "Premier client, très motivé"
  }
];

export const mockFormations: Formation[] = [
  {
    id: 1,
    nom: "Esthétique Avancée",
    prix: 2500,
    duree: "5 jours",
    capacite: 12,
    lieu: "Paris",
    description: "Formation complète en esthétique avancée avec techniques professionnelles",
    formateur: "Marie Dupont",
    typeFormation: "presentiel",
    statut: "Active",
    categorie: "Esthétique",
    sessions: [
      { dateDebut: "2024-02-15", dateFin: "2024-02-19" },
      { dateDebut: "2024-03-15", dateFin: "2024-03-19" }
    ]
  },
  {
    id: 2,
    nom: "Voyage Wellness",
    prix: 1800,
    duree: "3 jours",
    capacite: 8,
    lieu: "Bali",
    description: "Retraite bien-être et développement personnel",
    formateur: "Sophie Martin",
    typeFormation: "hybride",
    statut: "Active",
    categorie: "Wellness",
    sessions: [
      { dateDebut: "2024-03-01", dateFin: "2024-03-03" }
    ]
  },
  {
    id: 3,
    nom: "Formation Premium",
    prix: 3200,
    duree: "7 jours",
    capacite: 6,
    lieu: "Paris",
    description: "Formation premium avec accompagnement personnalisé",
    formateur: "Jean Dubois",
    typeFormation: "presentiel",
    statut: "Active",
    categorie: "Premium",
    sessions: [
      { dateDebut: "2024-01-20", dateFin: "2024-01-26" }
    ]
  },
  {
    id: 4,
    nom: "Esthétique Basic",
    prix: 1500,
    duree: "3 jours",
    capacite: 15,
    lieu: "En ligne",
    description: "Formation de base en esthétique",
    formateur: "Paul Martin",
    typeFormation: "en ligne",
    statut: "Active",
    categorie: "Basic",
    sessions: [
      { dateDebut: "2024-04-10", dateFin: "2024-04-12" }
    ]
  }
];

// Options pour les selects
export const statutOptions = ["Confirmée", "En cours", "En attente", "Annulée"];
export const paiementStatutOptions = ["Payé", "Partiel", "En attente"];
export const modaliteOptions = ["Carte bancaire", "PayPal", "Virement", "Espèces", "Paiement combiné"];
export const typePaiementOptions = ["Acompte", "Écheance", "Intégral", "Solde"];
export const modePaiementOptions = ["CB", "Virement", "PayPal", "Espèces"];
export const statutPaiementOptions = ["Payé", "En attente", "Retard", "Programmé"];
export const typeFormationOptions = ["presentiel", "en ligne", "hybride"];
export const categorieOptions = ["Esthétique", "Wellness", "Premium", "Basic"];
export const statutFormationOptions = ["Active", "En cours", "Terminée", "Annulée"];

// Fonctions utilitaires
export const getClientFullName = (client: Client) => `${client.prenom} ${client.nom}`;
export const getClientByName = (fullName: string) => mockClients.find(c => getClientFullName(c) === fullName);
export const getFormationByName = (nom: string) => mockFormations.find(f => f.nom === nom); 