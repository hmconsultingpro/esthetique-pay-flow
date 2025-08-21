import { useState, useEffect, useMemo } from 'react';

export interface Notification {
  id: string;
  type: 'retard' | 'inscription' | 'echeance' | 'formation';
  title: string;
  message: string;
  date: Date;
  read: boolean;
  priority: 'high' | 'medium' | 'low';
}

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Générer les notifications basées sur les données réelles
  const generateNotifications = useMemo(() => {
    const newNotifications: Notification[] = [];
    
    try {
      // Récupérer les données depuis localStorage
      const paiements = JSON.parse(localStorage.getItem('paiements') || '[]');
      const inscriptions = JSON.parse(localStorage.getItem('inscriptions') || '[]');
      const formations = JSON.parse(localStorage.getItem('formations') || '[]');
      
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      // 1. Paiements en retard
      const paiementsRetard = paiements.filter((p: any) => {
        if (p.statut === 'Payé') return false;
        const dateEcheance = new Date(p.dateEcheance);
        return dateEcheance < today;
      });
      
      paiementsRetard.forEach((paiement: any) => {
        newNotifications.push({
          id: `retard-${paiement.id}`,
          type: 'retard',
          title: 'Paiement en retard',
          message: `${paiement.client} - ${paiement.formation} (${paiement.montant}€)`,
          date: new Date(paiement.dateEcheance),
          read: false,
          priority: 'high'
        });
      });
      
      // 2. Échéances demain
      const echeancesDemain = paiements.filter((p: any) => {
        if (p.statut === 'Payé') return false;
        const dateEcheance = new Date(p.dateEcheance);
        return dateEcheance.toDateString() === tomorrow.toDateString();
      });
      
      if (echeancesDemain.length > 0) {
        newNotifications.push({
          id: 'echeances-demain',
          type: 'echeance',
          title: 'Échéances demain',
          message: `${echeancesDemain.length} paiement(s) à réceptionner`,
          date: tomorrow,
          read: false,
          priority: 'medium'
        });
      }
      
      // 3. Nouvelles inscriptions (dernières 24h)
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      const nouvellesInscriptions = inscriptions.filter((i: any) => {
        const dateInscription = new Date(i.dateInscription);
        return dateInscription >= yesterday;
      });
      
      nouvellesInscriptions.forEach((inscription: any) => {
        newNotifications.push({
          id: `inscription-${inscription.id}`,
          type: 'inscription',
          title: 'Nouvelle inscription',
          message: `${inscription.client} - ${inscription.formation}`,
          date: new Date(inscription.dateInscription),
          read: false,
          priority: 'low'
        });
      });
      
      // 4. Formations qui commencent bientôt (dans les 7 jours)
      const dans7Jours = new Date(today);
      dans7Jours.setDate(dans7Jours.getDate() + 7);
      
      const formationsProches = formations.filter((f: any) => {
        if (f.statut === 'Annulée') return false;
        const dateFormation = new Date(f.dateDebut);
        return dateFormation >= today && dateFormation <= dans7Jours;
      });
      
      formationsProches.forEach((formation: any) => {
        newNotifications.push({
          id: `formation-${formation.id}`,
          type: 'formation',
          title: 'Formation qui commence bientôt',
          message: `${formation.nom} commence le ${new Date(formation.dateDebut).toLocaleDateString('fr-FR')}`,
          date: new Date(formation.dateDebut),
          read: false,
          priority: 'medium'
        });
      });
      
    } catch (error) {
      console.error('Erreur lors de la génération des notifications:', error);
    }
    
    // Trier par priorité et date
    return newNotifications.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return b.date.getTime() - a.date.getTime();
    });
  }, []);

  // Forcer la régénération des notifications périodiquement
  useEffect(() => {
    const interval = setInterval(() => {
      const newNotifications = generateNotifications;
      setNotifications(prev => {
        const existingUnread = prev.filter(n => !n.read);
        const merged = [...existingUnread, ...newNotifications];
        localStorage.setItem('notifications', JSON.stringify(merged));
        return merged;
      });
    }, 60000); // Vérifier toutes les minutes

    return () => clearInterval(interval);
  }, [generateNotifications]);

  // Charger les notifications existantes et les fusionner avec les nouvelles
  useEffect(() => {
    const savedNotifications = localStorage.getItem('notifications');
    if (savedNotifications) {
      const parsed = JSON.parse(savedNotifications);
      setNotifications(parsed);
    }
  }, []);

  // Mettre à jour les notifications quand les données changent
  useEffect(() => {
    const handleStorageChange = () => {
      const newNotifications = generateNotifications;
      setNotifications(prev => {
        // Fusionner avec les notifications existantes (garder les non lues)
        const existingUnread = prev.filter(n => !n.read);
        const merged = [...existingUnread, ...newNotifications];
        
        // Sauvegarder
        localStorage.setItem('notifications', JSON.stringify(merged));
        return merged;
      });
    };

    // Écouter les changements de localStorage
    window.addEventListener('storage', handleStorageChange);
    
    // Générer les notifications initiales
    handleStorageChange();
    
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [generateNotifications]);

  // Forcer la génération des notifications au chargement
  useEffect(() => {
    const newNotifications = generateNotifications;
    setNotifications(prev => {
      const existingUnread = prev.filter(n => !n.read);
      const merged = [...existingUnread, ...newNotifications];
      localStorage.setItem('notifications', JSON.stringify(merged));
      return merged;
    });
  }, [generateNotifications]);

  // Marquer une notification comme lue
  const markAsRead = (id: string) => {
    setNotifications(prev => {
      const updated = prev.map(n => n.id === id ? { ...n, read: true } : n);
      localStorage.setItem('notifications', JSON.stringify(updated));
      return updated;
    });
  };

  // Marquer toutes les notifications comme lues
  const markAllAsRead = () => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      localStorage.setItem('notifications', JSON.stringify(updated));
      return updated;
    });
  };

  // Supprimer une notification
  const removeNotification = (id: string) => {
    setNotifications(prev => {
      const updated = prev.filter(n => n.id !== id);
      localStorage.setItem('notifications', JSON.stringify(updated));
      return updated;
    });
  };

  // Compter les notifications non lues
  const unreadCount = notifications.filter(n => !n.read).length;

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification
  };
}; 