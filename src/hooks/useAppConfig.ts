import { useState, useEffect } from 'react';

export interface AppConfig {
  company: string;
  email: string;
  phone: string;
  companyAddress: string;
  billingAddress: string;
  billingDifferent: boolean;
  logoPreview: string | null;
  logo: string | null;
  tvaRate: number;
  devisConditions: string[];
  metierTypes: string[];
  notif: {
    retard: boolean;
    inscription: boolean;
    echeance: boolean;
  };
  paiementModes: {
    cb: boolean;
    paypal: boolean;
    virement: boolean;
    especes: boolean;
  };
  multiEnabled: boolean;
  multiCount: number;
  multiThreshold: number;
  multiMode: {
    paypal: boolean;
    cb: boolean;
  };
  users: Array<{
    id: number;
    nom: string;
    email: string;
    role: string;
    telephone: string;
    specialite: string;
    actif: boolean;
  }>;
  paysList: string[];
}

const defaultConfig: AppConfig = {
  company: "My Esthetic Travel",
  email: "contact@myesthetictravel.com",
  phone: "+33 1 23 45 67 89",
  companyAddress: "123 Rue de la Paix, 75001 Paris, France",
  billingAddress: "123 Rue de la Paix, 75001 Paris, France",
  billingDifferent: false,
  logoPreview: null,
  logo: null,
  tvaRate: 21,
  devisConditions: [
    "Ce devis est valable 30 jours à compter de sa date d'émission",
    "Un acompte de 30% sera demandé à la réservation",
    "Le solde sera à régler avant le début de la formation",
    "Annulation possible jusqu'à 7 jours avant la formation",
    "Modalités de paiement: CB, Virement, PayPal"
  ],
  metierTypes: [
    "Infirmier/Infirmière",
    "Praticien/Praticienne",
    "Médecin",
    "Kinésithérapeute",
    "Ostéopathe",
    "Naturopathe",
    "Esthéticien(ne)",
    "Coiffeur(se)",
    "Autres"
  ],
  notif: {
    retard: true,
    inscription: true,
    echeance: true
  },
  paiementModes: {
    cb: true,
    paypal: true,
    virement: true,
    especes: true
  },
  multiEnabled: true,
  multiCount: 3,
  multiThreshold: 2000,
  multiMode: {
    paypal: true,
    cb: false
  },
  users: [
    { 
      id: 1, 
      nom: "Admin Principal", 
      email: "admin@email.com", 
      role: "Admin",
      telephone: "06 00 00 00 00",
      specialite: "Toutes les formations",
      actif: true
    },
    { 
      id: 2, 
      nom: "Sophie Martin", 
      email: "sophie.martin@company.com", 
      role: "Responsable Closing",
      telephone: "06 12 34 56 78",
      specialite: "Formations Esthétique",
      actif: true
    },
    { 
      id: 3, 
      nom: "Paul Dubois", 
      email: "paul.dubois@company.com", 
      role: "Responsable Closing",
      telephone: "06 98 76 54 32",
      specialite: "Formations Wellness",
      actif: true
    },
    { 
      id: 4, 
      nom: "Marie Laurent", 
      email: "marie.laurent@company.com", 
      role: "Responsable Closing",
      telephone: "06 45 67 89 01",
      specialite: "Formations Premium",
      actif: true
    }
  ],
  paysList: [
    "France", "Belgique", "Suisse", "Luxembourg", "Canada", 
    "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"
  ]
};

export const useAppConfig = () => {
  const [config, setConfig] = useState<AppConfig>(defaultConfig);
  const [isLoading, setIsLoading] = useState(true);

  // Charger la configuration depuis localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('appConfig');
    if (savedConfig) {
      try {
        const parsedConfig = JSON.parse(savedConfig);
        setConfig({ ...defaultConfig, ...parsedConfig });
      } catch (error) {
        console.error('Erreur lors du chargement de la configuration:', error);
        setConfig(defaultConfig);
      }
    }
    setIsLoading(false);
  }, []);

  // Écouter les changements de localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'appConfig' && e.newValue) {
        try {
          const parsedConfig = JSON.parse(e.newValue);
          setConfig({ ...defaultConfig, ...parsedConfig });
        } catch (error) {
          console.error('Erreur lors du chargement de la configuration:', error);
        }
      }
    };

    const handleAppConfigUpdated = (e: CustomEvent) => {
      setConfig(e.detail);
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('appConfigUpdated', handleAppConfigUpdated as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('appConfigUpdated', handleAppConfigUpdated as EventListener);
    };
  }, []);

  // Fonction pour mettre à jour la configuration
  const updateConfig = (newConfig: Partial<AppConfig>) => {
    const updatedConfig = { ...config, ...newConfig };
    setConfig(updatedConfig);
    localStorage.setItem('appConfig', JSON.stringify(updatedConfig));
    
    // Déclencher un événement personnalisé pour notifier les autres composants
    window.dispatchEvent(new CustomEvent('appConfigUpdated', { detail: updatedConfig }));
  };

  // Fonction pour obtenir l'adresse de facturation effective
  const getEffectiveBillingAddress = () => {
    return config.billingDifferent ? config.billingAddress : config.companyAddress;
  };

  return {
    config,
    isLoading,
    updateConfig,
    getEffectiveBillingAddress
  };
}; 