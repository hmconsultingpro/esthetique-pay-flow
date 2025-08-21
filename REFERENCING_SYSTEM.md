# Système de Références Simplifiées

## Vue d'ensemble

Le système de références a été simplifié pour être plus lisible et cohérent. Toutes les références suivent maintenant un format standardisé basé sur la date et un identifiant unique.

## Format Général

```
[Type][Date]-[ID]
```

Où :
- `[Type]` : Code de type (1-3 caractères)
- `[Date]` : Date au format AAAAMMJJ
- `[ID]` : Identifiant numérique sur 3 chiffres (001, 002, etc.)

## Types de Références

### 1. Paiements

**Format :** `[TypePaiement][ModePaiement][Date]-[ID]`

**Codes de type de paiement :**
- `A` - Acompte
- `S` - Solde  
- `I` - Intégral
- `E` - Écheance
- `P` - Paiement (par défaut)

**Codes de mode de paiement :**
- `C` - CB
- `V` - Virement
- `P` - PayPal
- `E` - Espèces
- `X` - Autre

**Exemples :**
- `AC20240115-001` - Acompte CB du 15/01/2024, paiement #1
- `SP20240115-002` - Solde PayPal du 15/01/2024, paiement #2
- `EV20240115-003` - Écheance Virement du 15/01/2024, paiement #3

### 2. Inscriptions

**Format :** `I[Date]-[ID]`

**Exemples :**
- `I20240115-001` - Inscription du 15/01/2024, #1
- `I20240115-002` - Inscription du 15/01/2024, #2

### 3. Factures

**Format :** `F[InitialesClient][InitialesFormation][Date]`

**Exemples :**
- `FJDM20240115` - Facture pour Jean Dupont, Formation Marketing, 15/01/2024
- `FMSF20240115` - Facture pour Marie Smith, Formation Finance, 15/01/2024

### 4. Import

**Format :** `IMP[Date]-[ID]`

**Exemples :**
- `IMP20240115-001` - Import du 15/01/2024, #1
- `IMP20240115-002` - Import du 15/01/2024, #2

## Avantages du Nouveau Système

1. **Lisibilité** : Les références sont plus courtes et faciles à lire
2. **Cohérence** : Tous les types suivent le même format de base
3. **Traçabilité** : La date est toujours incluse pour faciliter le suivi
4. **Unicité** : L'ID garantit l'unicité des références
5. **Simplicité** : Moins de caractères spéciaux et de codes complexes

## Migration

Les anciennes références complexes comme :
- `ACCB-20240115-001` → `AC20240115-001`
- `ACO-1703123456789-abc123def` → `I20240115-001`
- `REF-1703123456789-1` → `IMP20240115-001`

## Utilisation dans le Code

```typescript
import { generateSimpleReference } from '@/lib/utils';

// Paiement
const refPaiement = generateSimpleReference('paiement', 1, { 
  typePaiement: 'Acompte', 
  modePaiement: 'CB' 
});

// Inscription
const refInscription = generateSimpleReference('inscription', 1);

// Facture
const refFacture = generateSimpleReference('facture', 0, { 
  clientName: 'Jean Dupont', 
  formationName: 'Formation Marketing' 
});

// Import
const refImport = generateSimpleReference('import', 1);
``` 