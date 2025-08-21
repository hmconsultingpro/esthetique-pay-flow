# Gestion Avancée des Formations

## Vue d'ensemble

Le système de gestion des formations a été amélioré avec des fonctionnalités avancées pour une gestion complète et dynamique des formations et de leurs participants.

## 🔄 Synchronisation Dynamique des Statistiques

### Problème Résolu
- Les statistiques utilisaient des données mock au lieu des vraies données d'inscriptions
- Pas de synchronisation en temps réel avec les paiements

### Solution Implémentée
- **Données réelles** : Utilisation des vraies données d'inscriptions et paiements depuis localStorage
- **Calcul dynamique** : Les statistiques sont recalculées automatiquement à chaque modification
- **Synchronisation** : Écoute des changements de localStorage pour mise à jour en temps réel

### Statistiques Calculées
- **Total inscrits** : Nombre réel d'inscriptions pour la formation
- **Payés** : Inscriptions avec paiement complet (≥ prix formation)
- **Partiels** : Inscriptions avec paiement partiel (> 0 et < prix formation)
- **En attente** : Inscriptions sans paiement
- **CA total** : Somme des prix de toutes les inscriptions
- **Encaissé** : Somme des paiements réellement reçus

## 📋 Tableau des Inscrits par Formation

### Fonctionnalités
- **Vue détaillée** : Liste complète des participants avec toutes leurs informations
- **Statistiques en temps réel** : Mise à jour automatique des compteurs
- **Informations complètes** : Nom, email, téléphone, dates, montants, statuts
- **Interface responsive** : Adaptation mobile et desktop

### Accès
- Bouton "Voir inscrits" sur chaque formation
- Modal avec statistiques et liste détaillée
- Actions disponibles directement depuis la liste

## 🖨️ Impression de Liste de Présence

### Fonctionnalités
- **Génération automatique** : Création d'un document imprimable
- **Format professionnel** : Mise en page optimisée pour l'impression
- **Informations complètes** :
  - En-tête avec nom de formation et date
  - Statistiques de la formation
  - Tableau avec tous les inscrits
  - Colonne de présence à cocher
  - Pied de page avec date de génération

### Utilisation
- Bouton "Imprimer liste" dans le modal des inscrits
- Ouverture automatique de la boîte de dialogue d'impression
- Document prêt pour utilisation le jour J

### Format du Document
```
Liste des inscrits - [Nom Formation]
Date d'impression: [Date]

Statistiques:
- Total inscrits: X
- Payés: X
- Partiels: X
- En attente: X

Tableau:
| N° | Nom | Email | Téléphone | Date inscription | Prix | Statut paiement | Présence |
|----|-----|-------|-----------|------------------|------|-----------------|----------|
| 1  | ... | ...   | ...       | ...              | ...  | ...             | □        |
```

## ❌ Annulation de Formation avec Remboursement Automatique

### Fonctionnalités
- **Annulation sécurisée** : Confirmation obligatoire avec raison
- **Remboursement automatique** : Création automatique des paiements de remboursement
- **Impact détaillé** : Affichage des conséquences avant validation
- **Traçabilité complète** : Historique des annulations et remboursements

### Processus d'Annulation
1. **Sélection** : Cliquer sur "Annuler formation" (formations actives uniquement)
2. **Confirmation** : Modal avec impact détaillé
3. **Raison obligatoire** : Champ texte pour justifier l'annulation
4. **Validation** : Bouton de confirmation avec impact résumé

### Actions Automatiques
- **Formation** : Statut changé à "Annulée" avec date et raison
- **Inscriptions** : Statut changé à "Annulée", paiement à "Remboursé"
- **Remboursements** : Création automatique des paiements de remboursement
- **Notes** : Ajout automatique de la raison d'annulation

### Calcul des Remboursements
- **Montant** : Total des paiements réellement payés par l'inscrit
- **Référence** : Code unique avec préfixe "R" (Remboursement)
- **Date** : Date du jour de l'annulation
- **Notes** : Raison de l'annulation incluse

## 🔧 Fonctionnalités Techniques

### Synchronisation des Données
```typescript
// Écoute des changements localStorage
useEffect(() => {
  const handleStorageChange = () => {
    const savedInscriptions = localStorage.getItem('inscriptions');
    const savedPaiements = localStorage.getItem('paiements');
    
    if (savedInscriptions) setInscriptions(JSON.parse(savedInscriptions));
    if (savedPaiements) setPaiements(JSON.parse(savedPaiements));
  };

  window.addEventListener('storage', handleStorageChange);
  return () => window.removeEventListener('storage', handleStorageChange);
}, []);
```

### Calcul Dynamique des Statistiques
```typescript
const getPaiementStats = (inscrits: any[]) => {
  const total = inscrits.length;
  
  // Calcul basé sur les paiements réels
  const payes = inscrits.filter(inscription => {
    const paiementsClient = paiements.filter(p => 
      p.client === inscription.client && 
      p.formation === inscription.formation && 
      p.statut === "Payé"
    );
    const totalPaye = paiementsClient.reduce((sum, p) => sum + p.montant, 0);
    return totalPaye >= inscription.prix;
  }).length;
  
  // ... autres calculs
};
```

### Génération d'Impression
```typescript
const printInscritsList = () => {
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Liste des inscrits - ${selectedFormation.nom}</title>
      <style>/* Styles CSS */</style>
    </head>
    <body>
      <!-- Contenu HTML généré dynamiquement -->
    </body>
    </html>
  `;
  
  const printWindow = window.open('', '_blank');
  printWindow.document.write(printContent);
  printWindow.print();
};
```

## 📊 Nouveaux Statuts

### Formations
- `"Annulée"` : Formation annulée avec remboursements

### Inscriptions
- `"Annulée"` : Inscription annulée suite à annulation formation
- `"Remboursé"` : Paiement remboursé

### Paiements
- `"Remboursement"` : Type de paiement pour les remboursements

## 🎯 Avantages

1. **Données fiables** : Statistiques basées sur les vraies données
2. **Gestion complète** : Toutes les actions possibles depuis l'interface
3. **Automatisation** : Remboursements automatiques lors d'annulation
4. **Traçabilité** : Historique complet des actions
5. **Praticité** : Impression directe des listes de présence
6. **Sécurité** : Confirmations obligatoires pour les actions critiques

## 🔄 Workflow Typique

1. **Création formation** → Inscriptions automatiques
2. **Suivi en temps réel** → Statistiques dynamiques
3. **Jour J** → Impression liste de présence
4. **Si annulation** → Remboursements automatiques
5. **Historique** → Traçabilité complète 