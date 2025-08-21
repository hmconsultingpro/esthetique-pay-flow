import { useAppConfig } from './useAppConfig';
import { useState, useEffect } from 'react';

export const useMetierTypes = () => {
  const { config } = useAppConfig();
  const [metierTypes, setMetierTypes] = useState<string[]>([]);

  // Initialiser les types de métiers
  useEffect(() => {
    setMetierTypes(config.metierTypes || [
      "Infirmier/Infirmière",
      "Praticien/Praticienne",
      "Autres"
    ]);
  }, [config.metierTypes]);

  // Écouter les changements de configuration
  useEffect(() => {
    const handleConfigChange = (event: CustomEvent) => {
      if (event.detail?.type === 'metierTypes') {
        setMetierTypes(event.detail.value);
      }
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'appConfig' && event.newValue) {
        try {
          const newConfig = JSON.parse(event.newValue);
          if (newConfig.metierTypes) {
            setMetierTypes(newConfig.metierTypes);
          }
        } catch (error) {
          console.error('Erreur lors du parsing de la configuration:', error);
        }
      }
    };

    window.addEventListener('configChange', handleConfigChange as EventListener);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('configChange', handleConfigChange as EventListener);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Récupérer les types de métiers depuis la configuration
  const getMetierTypes = () => {
    return metierTypes.length > 0 ? metierTypes : (config.metierTypes || [
      "Infirmier/Infirmière",
      "Praticien/Praticienne",
      "Autres"
    ]);
  };

  // Vérifier si un métier est valide
  const isValidMetier = (metier: string) => {
    const types = getMetierTypes();
    return types.includes(metier);
  };

  // Obtenir le métier par défaut (premier de la liste ou "Autres")
  const getDefaultMetier = () => {
    const types = getMetierTypes();
    return types.length > 0 ? types[0] : "Autres";
  };

  // Obtenir les options pour les sélecteurs
  const getMetierOptions = () => {
    return getMetierTypes().map(metier => ({
      value: metier,
      label: metier
    }));
  };

  return {
    getMetierTypes,
    isValidMetier,
    getDefaultMetier,
    getMetierOptions
  };
}; 