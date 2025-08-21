// Statuts de paiement standardisés
export const PAYMENT_STATUS = {
  PAID: "Payé",
  PENDING: "En attente", 
  OVERDUE: "En retard",
  SCHEDULED: "Échéance programmée",
  CANCELLED: "Annulé"
} as const;

export const PAYMENT_STATUS_OPTIONS = [
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.PENDING,
  PAYMENT_STATUS.OVERDUE,
  PAYMENT_STATUS.SCHEDULED,
  PAYMENT_STATUS.CANCELLED
] as const;

// Statuts d'inscription
export const INSCRIPTION_STATUS = {
  CONFIRMED: "Confirmée",
  PENDING: "En attente",
  IN_PROGRESS: "En cours",
  CANCELLED: "Annulée"
} as const;

export const INSCRIPTION_STATUS_OPTIONS = [
  INSCRIPTION_STATUS.CONFIRMED,
  INSCRIPTION_STATUS.PENDING,
  INSCRIPTION_STATUS.IN_PROGRESS,
  INSCRIPTION_STATUS.CANCELLED
] as const;

// Statuts de paiement pour les inscriptions
export const INSCRIPTION_PAYMENT_STATUS = {
  PAID: "Payé",
  PARTIAL: "Partiel",
  PENDING: "En attente",
  REFUNDED: "Remboursé"
} as const;

export const INSCRIPTION_PAYMENT_STATUS_OPTIONS = [
  INSCRIPTION_PAYMENT_STATUS.PAID,
  INSCRIPTION_PAYMENT_STATUS.PARTIAL,
  INSCRIPTION_PAYMENT_STATUS.PENDING,
  INSCRIPTION_PAYMENT_STATUS.REFUNDED
] as const;

// Statuts de formation
export const FORMATION_STATUS = {
  ACTIVE: "Active",
  COMPLETE: "Complète",
  ARCHIVED: "Archivée",
  CANCELLED: "Annulée"
} as const;

export const FORMATION_STATUS_OPTIONS = [
  FORMATION_STATUS.ACTIVE,
  FORMATION_STATUS.COMPLETE,
  FORMATION_STATUS.ARCHIVED,
  FORMATION_STATUS.CANCELLED
] as const;

// Statuts de client
export const CLIENT_STATUS = {
  ACTIVE: "Actif",
  INACTIVE: "Inactif"
} as const;

export const CLIENT_STATUS_OPTIONS = [
  CLIENT_STATUS.ACTIVE,
  CLIENT_STATUS.INACTIVE
] as const;

// Types de paiement
export const PAYMENT_TYPES = {
  ADVANCE: "Acompte",
  BALANCE: "Solde",
  FULL: "Intégral",
  INSTALLMENT: "Écheance",
  REFUND: "Remboursement"
} as const;

// Modes de paiement
export const PAYMENT_MODES = {
  CARD: "CB",
  BANK_TRANSFER: "Virement",
  PAYPAL: "PayPal",
  CASH: "Espèces"
} as const;

export const PAYMENT_MODE_OPTIONS = [
  PAYMENT_MODES.CARD,
  PAYMENT_MODES.BANK_TRANSFER,
  PAYMENT_MODES.PAYPAL,
  PAYMENT_MODES.CASH
] as const;

// Couleurs pour les statuts
export const getStatusColor = (status: string) => {
  switch (status) {
    case PAYMENT_STATUS.PAID:
    case INSCRIPTION_STATUS.CONFIRMED:
    case INSCRIPTION_PAYMENT_STATUS.PAID:
      return "bg-green-500 text-white";
    case PAYMENT_STATUS.PENDING:
    case INSCRIPTION_STATUS.PENDING:
    case INSCRIPTION_PAYMENT_STATUS.PENDING:
      return "bg-yellow-500 text-white";
    case PAYMENT_STATUS.OVERDUE:
      return "bg-red-500 text-white";
    case PAYMENT_STATUS.SCHEDULED:
      return "bg-blue-500 text-white";
    case PAYMENT_STATUS.CANCELLED:
    case INSCRIPTION_STATUS.CANCELLED:
      return "bg-gray-500 text-white";
    case INSCRIPTION_PAYMENT_STATUS.PARTIAL:
      return "bg-orange-500 text-white";
    case INSCRIPTION_STATUS.IN_PROGRESS:
      return "bg-purple-500 text-white";
    case FORMATION_STATUS.ACTIVE:
      return "bg-green-500 text-white";
    case FORMATION_STATUS.COMPLETE:
      return "bg-blue-500 text-white";
    case FORMATION_STATUS.ARCHIVED:
      return "bg-gray-500 text-white";
    case CLIENT_STATUS.ACTIVE:
      return "bg-green-500 text-white";
    case CLIENT_STATUS.INACTIVE:
      return "bg-gray-500 text-white";
    default:
      return "bg-gray-500 text-white";
  }
};

// Icônes pour les statuts
export const getStatusIcon = (status: string) => {
  switch (status) {
    case PAYMENT_STATUS.PAID:
    case INSCRIPTION_STATUS.CONFIRMED:
    case INSCRIPTION_PAYMENT_STATUS.PAID:
      return "✅";
    case PAYMENT_STATUS.PENDING:
    case INSCRIPTION_STATUS.PENDING:
    case INSCRIPTION_PAYMENT_STATUS.PENDING:
      return "⏳";
    case PAYMENT_STATUS.OVERDUE:
      return "⚠️";
    case PAYMENT_STATUS.SCHEDULED:
      return "📅";
    case PAYMENT_STATUS.CANCELLED:
    case INSCRIPTION_STATUS.CANCELLED:
      return "❌";
    case INSCRIPTION_PAYMENT_STATUS.PARTIAL:
      return "💰";
    case INSCRIPTION_STATUS.IN_PROGRESS:
      return "🔄";
    default:
      return "📋";
  }
}; 