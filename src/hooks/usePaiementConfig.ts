import { useState, useEffect } from 'react';

interface PaiementConfig {
  modes: {
    cb: boolean;
    paypal: boolean;
    virement: boolean;
    especes: boolean;
  };
  multi: {
    enabled: boolean;
    count: number;
    threshold: number;
    modes: {
      paypal: boolean;
      cb: boolean;
    };
  };
}

const defaultConfig: PaiementConfig = {
  modes: {
    cb: true,
    paypal: true,
    virement: true,
    especes: true
  },
  multi: {
    enabled: true,
    count: 3,
    threshold: 2000,
    modes: {
      paypal: true,
      cb: false
    }
  }
};

export const usePaiementConfig = () => {
  const [config, setConfig] = useState<PaiementConfig>(defaultConfig);
  const [isLoading, setIsLoading] = useState(true);

  // Charger la configuration depuis localStorage
  useEffect(() => {
    const loadConfig = () => {
      const savedConfig = localStorage.getItem('paiementConfig');
      if (savedConfig) {
        try {
          const parsedConfig = JSON.parse(savedConfig);
          setConfig({ ...defaultConfig, ...parsedConfig });
        } catch (error) {
          console.error('Erreur lors du chargement de la configuration de paiement:', error);
          setConfig(defaultConfig);
        }
      }
      setIsLoading(false);
    };
    
    loadConfig();
    
    // Écouter les changements de localStorage
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'paiementConfig' && e.newValue) {
        try {
          const parsedConfig = JSON.parse(e.newValue);
          setConfig({ ...defaultConfig, ...parsedConfig });
        } catch (error) {
          console.error('Erreur lors du chargement de la configuration de paiement:', error);
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Obtenir les modes de paiement actifs
  const getActiveModes = () => {
    const activeModes = [];
    if (config.modes.cb) activeModes.push('CB');
    if (config.modes.paypal) activeModes.push('PayPal');
    if (config.modes.virement) activeModes.push('Virement');
    if (config.modes.especes) activeModes.push('Espèces');
    return activeModes;
  };

  // Vérifier si le paiement en plusieurs fois est disponible pour un montant
  const isMultiPaiementAvailable = (montant: number) => {
    return config.multi.enabled && montant >= config.multi.threshold;
  };

  // Obtenir les modes compatibles pour le paiement en plusieurs fois
  const getMultiPaiementModes = () => {
    const modes = [];
    if (config.multi.modes.paypal) modes.push('PayPal');
    if (config.multi.modes.cb) modes.push('CB');
    return modes;
  };

  return {
    config,
    isLoading,
    getActiveModes,
    isMultiPaiementAvailable,
    getMultiPaiementModes
  };
}; 