import React, { useRef, useState } from 'react';
import { useAppConfig } from '@/hooks/useAppConfig';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, Printer, FileText } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { generateSimpleReference } from '@/lib/utils';

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number; // Prix unitaire TTC
  total: number; // Total TTC
}

interface InvoiceProps {
  invoiceNumber: string;
  date: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientMetier?: string;
  paymentMethod: string;
  reference: string;
  items: InvoiceItem[];
  tvaRate: number;
  onClose?: () => void;
  onPriceChange?: (newItems: InvoiceItem[]) => void;
}

interface DevisProps {
  devisNumber: string;
  date: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  clientMetier?: string;
  formationName: string;
  formationPrice: number;
  formationDate?: string;
  formationDescription?: string;
  tvaRate: number;
  validityDays?: number;
  onClose?: () => void;
  onPriceChange?: (newPrice: number) => void;
}

export const Invoice: React.FC<InvoiceProps> = ({
  invoiceNumber,
  date,
  clientName,
  clientEmail,
  clientPhone,
  clientAddress,
  clientMetier,
  paymentMethod,
  reference,
  items,
  tvaRate,
  onClose,
  onPriceChange
}) => {
  const { config } = useAppConfig();
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [currentItems, setCurrentItems] = useState(items);
  
  // Calculs pour montants TTC (les montants reçus sont déjà TTC)
  const totalTTC = currentItems.reduce((sum, item) => sum + item.total, 0);
  const totalHT = totalTTC / (1 + tvaRate / 100);
  const tvaAmount = totalTTC - totalHT;

  // Fonction pour imprimer la facture
  const handlePrint = () => {
    window.print();
  };

  // Fonction pour télécharger la facture en PDF
  const handleDownload = async () => {
    if (!invoiceRef.current) return;
    
    try {
      // Afficher un message de chargement
      const loadingMessage = document.createElement('div');
      loadingMessage.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 20px;
        border-radius: 8px;
        z-index: 10000;
        font-family: Arial, sans-serif;
      `;
      loadingMessage.textContent = 'Génération du PDF en cours...';
      document.body.appendChild(loadingMessage);

      // Créer un clone de la facture sans les boutons pour le PDF
      const invoiceClone = invoiceRef.current.cloneNode(true) as HTMLElement;
      invoiceClone.style.position = 'absolute';
      invoiceClone.style.left = '-9999px';
      invoiceClone.style.top = '0';
      document.body.appendChild(invoiceClone);

      // Supprimer les boutons du clone
      const buttonsContainer = invoiceClone.querySelector('.flex.justify-center.space-x-4.mt-8.print\\:hidden');
      if (buttonsContainer) {
        buttonsContainer.remove();
      }

      // Capturer le contenu de la facture sans boutons
      const canvas = await html2canvas(invoiceClone, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      // Supprimer le clone
      document.body.removeChild(invoiceClone);
      document.body.removeChild(loadingMessage);

      // Créer le PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Télécharger le PDF
      pdf.save(`facture_${invoiceNumber}.pdf`);
    } catch (error) {
      console.error('Erreur lors de la génération du PDF:', error);
      alert('Erreur lors de la génération du PDF');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Facture {invoiceNumber}</h2>
            <Button variant="outline" onClick={onClose}>
              ✕
            </Button>
          </div>
          
          <div ref={invoiceRef} className="bg-white p-8 border rounded-lg">
      {/* En-tête */}
      <div className="flex justify-between items-start mb-8">
              <div className="flex items-start space-x-4">
          {config.logoPreview && (
                  <div className="flex-shrink-0">
            <img 
              src={config.logoPreview} 
              alt="Logo" 
                      className="h-16 w-auto object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
            />
                  </div>
          )}
          <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">
                    {config.company || "My Esthetic Travel"}
                  </h1>
                  {config.companyAddress && (
                    <p className="text-gray-600 mb-1">{config.companyAddress}</p>
                  )}
                  {config.email && (
                    <p className="text-gray-600 mb-1">Email: {config.email}</p>
                  )}
                  {config.phone && (
                    <p className="text-gray-600">Téléphone: {config.phone}</p>
                  )}
          </div>
        </div>
        <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">FACTURE</h2>
                <p className="text-gray-600 mb-1">N° {invoiceNumber}</p>
                <p className="text-gray-600 mb-1">Date: {new Date(date).toLocaleDateString('fr-FR')}</p>
                <p className="text-gray-600">Réf: {reference}</p>
        </div>
      </div>

      {/* Informations client */}
      <div className="mb-8">
              <h3 className="text-lg font-semibold mb-3">Client</h3>
              <div className="bg-gray-50 p-4 rounded">
                <p className="font-medium">{clientName}</p>
                {clientMetier && <p className="text-gray-600">Métier: {clientMetier}</p>}
                {clientEmail && <p className="text-gray-600">Email: {clientEmail}</p>}
                {clientPhone && <p className="text-gray-600">Téléphone: {clientPhone}</p>}
                {clientAddress && <p className="text-gray-600">Adresse: {clientAddress}</p>}
              </div>
            </div>

            {/* Détails de la facture */}
            <div className="mb-8">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Quantité</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Prix unitaire TTC</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Total TTC</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-4 py-2">{item.description}</td>
                      <td className="border border-gray-300 px-4 py-2 text-center">{item.quantity}</td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <span className={item.unitPrice < 0 ? "text-red-600" : ""}>
                            {item.unitPrice < 0 ? `-${Math.abs(item.unitPrice).toLocaleString()}` : item.unitPrice.toLocaleString()} €
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-xs print:hidden"
                            onClick={() => {
                              const newPrice = prompt(`Modifier le prix pour ${item.description}`, item.unitPrice.toString());
                              if (newPrice && !isNaN(parseFloat(newPrice))) {
                                const newUnitPrice = parseFloat(newPrice);
                                const newTotal = newUnitPrice * item.quantity;
                                const updatedItems = currentItems.map((it, i) => 
                                  i === index 
                                    ? { ...it, unitPrice: newUnitPrice, total: newTotal }
                                    : it
                                );
                                setCurrentItems(updatedItems);
                                if (onPriceChange) {
                                  onPriceChange(updatedItems);
                                }
                              }
                            }}
                          >
                            ✏️
                          </Button>
                        </div>
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        <span className={item.total < 0 ? "text-red-600" : ""}>
                          {item.total < 0 ? `-${Math.abs(item.total).toLocaleString()}` : item.total.toLocaleString()} €
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totaux */}
            <div className="flex justify-end mb-8">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span>Total HT:</span>
                  <span>{totalHT.toLocaleString()} €</span>
                </div>
                <div className="flex justify-between py-2">
                  <span>TVA ({tvaRate}%):</span>
                  <span>{tvaAmount.toLocaleString()} €</span>
                </div>
                <div className="flex justify-between py-2 font-bold text-lg border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTTC.toLocaleString()} €</span>
                </div>
        </div>
      </div>

            {/* Mode de paiement */}
      <div className="mb-8">
              <h3 className="text-lg font-semibold mb-2">Mode de paiement</h3>
              <p className="text-gray-600">{paymentMethod}</p>
            </div>



            {/* Pied de page */}
            <div className="text-center text-gray-600 text-sm">
              <p>Merci pour votre confiance</p>
              {config.company && <p>{config.company}</p>}
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-center space-x-4 mt-8 print:hidden">
            <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
              <Printer className="h-4 w-4 mr-2" />
              Imprimer
            </Button>
            <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700">
              <Download className="h-4 w-4 mr-2" />
              Télécharger PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Composant pour générer un devis PDF
export const Devis: React.FC<DevisProps> = ({
  devisNumber,
  date,
  clientName,
  clientEmail,
  clientPhone,
  clientAddress,
  clientMetier,
  formationName,
  formationPrice,
  formationDate,
  formationDescription,
  tvaRate,
  validityDays = 30,
  onClose,
  onPriceChange
}) => {
  const { config } = useAppConfig();
  const devisRef = useRef<HTMLDivElement>(null);
  const [currentPrice, setCurrentPrice] = useState(formationPrice);
  
  // Calculs pour montants TTC - Le prix reçu est TTC, on calcule HT et TVA
  const totalTTC = currentPrice;
  const totalHT = totalTTC / (1 + tvaRate / 100);
  const tvaAmount = totalTTC - totalHT;
  
  // Date de validité
  const validityDate = new Date(date);
  validityDate.setDate(validityDate.getDate() + validityDays);

  // Fonction pour imprimer le devis
  const handlePrint = () => {
    window.print();
  };

  // Fonction pour télécharger le devis en PDF
  const handleDownload = async () => {
    if (!devisRef.current) return;
    
    try {
      // Afficher un message de chargement
      const loadingMessage = document.createElement('div');
      loadingMessage.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 20px;
        border-radius: 8px;
        z-index: 10000;
        font-family: Arial, sans-serif;
      `;
      loadingMessage.textContent = 'Génération du devis PDF en cours...';
      document.body.appendChild(loadingMessage);

      // Créer un clone du devis sans les boutons pour le PDF
      const devisClone = devisRef.current.cloneNode(true) as HTMLElement;
      devisClone.style.position = 'absolute';
      devisClone.style.left = '-9999px';
      devisClone.style.top = '0';
      document.body.appendChild(devisClone);

      // Supprimer les boutons du clone
      const buttonsContainer = devisClone.querySelector('.flex.justify-center.space-x-4.mt-8.print\\:hidden');
      if (buttonsContainer) {
        buttonsContainer.remove();
      }

      // Capturer le contenu du devis sans boutons
      const canvas = await html2canvas(devisClone, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      // Supprimer le clone
      document.body.removeChild(devisClone);
      document.body.removeChild(loadingMessage);

      // Créer le PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Télécharger le PDF
      pdf.save(`devis_${devisNumber}.pdf`);
    } catch (error) {
      console.error('Erreur lors de la génération du PDF:', error);
      alert('Erreur lors de la génération du PDF');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Devis {devisNumber}</h2>
            <Button variant="outline" onClick={onClose}>
              ✕
            </Button>
        </div>
        
          <div ref={devisRef} className="bg-white p-8 border rounded-lg">
            {/* En-tête */}
            <div className="flex justify-between items-start mb-8">
              <div className="flex items-start space-x-4">
                {config.logoPreview && (
                  <div className="flex-shrink-0">
                    <img 
                      src={config.logoPreview} 
                      alt="Logo" 
                      className="h-16 w-auto object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">
                    {config.company || "My Esthetic Travel"}
                  </h1>
                  {config.companyAddress && (
                    <p className="text-gray-600 mb-1">{config.companyAddress}</p>
                  )}
                  {config.email && (
                    <p className="text-gray-600 mb-1">Email: {config.email}</p>
                  )}
                  {config.phone && (
                    <p className="text-gray-600">Téléphone: {config.phone}</p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">DEVIS</h2>
                <p className="text-gray-600 mb-1">N° {devisNumber}</p>
                <p className="text-gray-600 mb-1">Date: {new Date(date).toLocaleDateString('fr-FR')}</p>
                <p className="text-gray-600">Valide jusqu'au: {validityDate.toLocaleDateString('fr-FR')}</p>
              </div>
            </div>

            {/* Informations client */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-3">Client</h3>
              <div className="bg-gray-50 p-4 rounded">
                <p className="font-medium">{clientName}</p>
                {clientMetier && <p className="text-gray-600">Métier: {clientMetier}</p>}
                {clientEmail && <p className="text-gray-600">Email: {clientEmail}</p>}
                {clientPhone && <p className="text-gray-600">Téléphone: {clientPhone}</p>}
                {clientAddress && <p className="text-gray-600">Adresse: {clientAddress}</p>}
        </div>
      </div>

            {/* Détails du devis */}
            <div className="mb-8">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Quantité</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Prix unitaire TTC</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Total TTC</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2">{formationName}</td>
                    <td className="border border-gray-300 px-4 py-2 text-center">1</td>
                    <td className="border border-gray-300 px-4 py-2 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <span>{currentPrice.toLocaleString()} €</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-xs print:hidden"
                          onClick={() => {
                            const newPrice = prompt(`Modifier le prix pour ${formationName}`, currentPrice.toString());
                            if (newPrice && !isNaN(parseFloat(newPrice))) {
                              const newPriceValue = parseFloat(newPrice);
                              setCurrentPrice(newPriceValue);
                              if (onPriceChange) {
                                onPriceChange(newPriceValue);
                              }
                            }
                          }}
                        >
                          ✏️
                        </Button>
                      </div>
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-right">{currentPrice.toLocaleString()} €</td>
                  </tr>
                </tbody>
              </table>
      </div>

      {/* Totaux */}
      <div className="flex justify-end mb-8">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span>Total HT:</span>
                  <span>{totalHT.toLocaleString()} €</span>
          </div>
                <div className="flex justify-between py-2">
                  <span>TVA ({tvaRate}%):</span>
                  <span>{tvaAmount.toLocaleString()} €</span>
          </div>
                <div className="flex justify-between py-2 font-bold text-lg border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTTC.toLocaleString()} €</span>
          </div>
        </div>
      </div>

            {/* Conditions */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-3">Conditions</h3>
              <div className="bg-gray-50 p-4 rounded text-sm">
                <ul className="list-disc list-inside space-y-1">
                  {config.devisConditions.map((condition, index) => (
                    <li key={index}>{condition}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pied de page */}
            <div className="text-center text-gray-600 text-sm">
              <p>Nous restons à votre disposition pour toute question</p>
              {config.company && <p>{config.company}</p>}
            </div>
      </div>



          {/* Boutons d'action */}
      <div className="flex justify-center space-x-4 mt-8 print:hidden">
            <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
          <Printer className="h-4 w-4 mr-2" />
          Imprimer
        </Button>
            <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700">
          <Download className="h-4 w-4 mr-2" />
          Télécharger PDF
        </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Composant pour la facture d'un paiement unique
export const SinglePaymentInvoice: React.FC<{
  payment: any;
  onClose?: () => void;
}> = ({ payment, onClose }) => {
  const { config } = useAppConfig();
  
  // Récupérer les informations du client
  const clientInfo = React.useMemo(() => {
    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
    const clientName = payment.client.split(' - ')[0];
    const clientEmail = payment.client.split(' - ')[1];
    
    const client = clients.find((c: any) => 
      `${c.prenom} ${c.nom}` === clientName
    );
    
    return {
      name: clientName,
      email: clientEmail,
      phone: client?.telephone || '',
      address: client?.adresse || ''
    };
  }, [payment]);

  const invoiceItems: InvoiceItem[] = [
    {
      description: `${payment.typePaiement} - ${payment.formation}`,
      quantity: 1,
      unitPrice: payment.montant, // Montant TTC
      total: payment.montant // Total TTC
    }
  ];

  return (
    <Invoice
      invoiceNumber={`F${payment.id}`}
      date={payment.datePaiement || payment.dateEcheance}
      clientName={clientInfo.name}
      clientEmail={clientInfo.email}
      clientPhone={clientInfo.phone}
      clientAddress={clientInfo.address}
      paymentMethod={payment.modePaiement}
      reference={payment.reference}
      items={invoiceItems}
      tvaRate={config.tvaRate}
      onClose={onClose}
    />
  );
};

// Composant pour la facture globale d'un client
export const GlobalClientInvoice: React.FC<{
  clientName: string;
  formationName: string;
  onClose?: () => void;
}> = ({ clientName, formationName, onClose }) => {
  const { config } = useAppConfig();
  
  // Récupérer tous les paiements pour ce client et cette formation
  const payments = React.useMemo(() => {
    const allPayments = JSON.parse(localStorage.getItem('paiements') || '[]');
    return allPayments.filter((p: any) => 
      p.client === clientName && p.formation === formationName
    );
  }, [clientName, formationName]);

  // Récupérer l'inscription pour obtenir le prix total de la formation
  const inscription = React.useMemo(() => {
    const inscriptions = JSON.parse(localStorage.getItem('inscriptions') || '[]');
    return inscriptions.find((i: any) => 
      i.client === clientName && i.formation === formationName
    );
  }, [clientName, formationName]);

  // Récupérer les informations du client
  const clientInfo = React.useMemo(() => {
    const clients = JSON.parse(localStorage.getItem('clients') || '[]');
    const client = clients.find((c: any) => 
      `${c.prenom} ${c.nom}` === clientName
    );
    
    return {
      name: clientName,
      email: client?.email || '',
      phone: client?.telephone || '',
      address: client?.adresse || ''
    };
  }, [clientName]);

  // Calculer les montants
  const totalFormationPrice = inscription?.prix || 0;
  const totalPaid = payments.reduce((sum: number, payment: any) => {
    // Ne compter que les paiements effectués (payés ou en attente, pas les échéances futures)
    if (payment.statut === 'Payé' || payment.statut === 'En attente') {
      return sum + payment.montant;
    }
    return sum;
  }, 0);
  const remainingAmount = totalFormationPrice - totalPaid;

  // Créer les items de facture
  const invoiceItems: InvoiceItem[] = [
    // Item pour la formation complète
    {
      description: `Formation: ${formationName}`,
      quantity: 1,
      unitPrice: totalFormationPrice,
      total: totalFormationPrice
    },
    // Item pour les paiements effectués
    ...payments
      .filter((payment: any) => payment.statut === 'Payé' || payment.statut === 'En attente')
      .map((payment: any, index: number) => ({
        description: `Paiement ${index + 1} - ${payment.typePaiement} (${payment.statut})`,
        quantity: 1,
        unitPrice: -payment.montant, // Montant négatif pour indiquer un paiement
        total: -payment.montant
      })),
    // Item pour le reste à payer
    ...(remainingAmount > 0 ? [{
      description: `Reste à payer`,
    quantity: 1,
      unitPrice: remainingAmount,
      total: remainingAmount
    }] : [])
  ];

  // Générer un numéro de facture simple
  const invoiceNumber = generateSimpleReference('facture', 0, { clientName, formationName });

  const globalInvoiceRef = useRef<HTMLDivElement>(null);
  const [currentItems, setCurrentItems] = useState(invoiceItems);
  
  // Calculs pour montants TTC - Le total TTC doit être le reste à payer
  const totalTTC = remainingAmount;
  const totalHT = totalTTC / (1 + config.tvaRate / 100);
  const tvaAmount = totalTTC - totalHT;

  // Fonction pour imprimer la facture
  const handlePrint = () => {
    window.print();
  };

  // Fonction pour télécharger la facture en PDF
  const handleDownload = async () => {
    if (!globalInvoiceRef.current) return;
    
    try {
      // Afficher un message de chargement
      const loadingMessage = document.createElement('div');
      loadingMessage.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 20px;
        border-radius: 8px;
        z-index: 10000;
        font-family: Arial, sans-serif;
      `;
      loadingMessage.textContent = 'Génération du PDF en cours...';
      document.body.appendChild(loadingMessage);

      // Créer un clone de la facture sans les boutons pour le PDF
      const invoiceClone = globalInvoiceRef.current.cloneNode(true) as HTMLElement;
      invoiceClone.style.position = 'absolute';
      invoiceClone.style.left = '-9999px';
      invoiceClone.style.top = '0';
      document.body.appendChild(invoiceClone);

      // Supprimer les boutons du clone
      const buttonsContainer = invoiceClone.querySelector('.flex.justify-center.space-x-4.mt-8.print\\:hidden');
      if (buttonsContainer) {
        buttonsContainer.remove();
      }

      // Capturer le contenu de la facture sans boutons
      const canvas = await html2canvas(invoiceClone, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      // Supprimer le clone
      document.body.removeChild(invoiceClone);
      document.body.removeChild(loadingMessage);

      // Créer le PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Télécharger le PDF
      pdf.save(`facture_globale_${invoiceNumber}.pdf`);
    } catch (error) {
      console.error('Erreur lors de la génération du PDF:', error);
      alert('Erreur lors de la génération du PDF');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Facture Globale {invoiceNumber}</h2>
            <Button variant="outline" onClick={onClose}>
              ✕
            </Button>
          </div>
          
          <div ref={globalInvoiceRef} className="bg-white p-8 border rounded-lg">
            {/* En-tête */}
            <div className="flex justify-between items-start mb-8">
              <div className="flex items-start space-x-4">
                {config.logoPreview && (
                  <div className="flex-shrink-0">
                    <img 
                      src={config.logoPreview} 
                      alt="Logo" 
                      className="h-16 w-auto object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">
                    {config.company || "My Esthetic Travel"}
                  </h1>
                  {config.companyAddress && (
                    <p className="text-gray-600 mb-1">{config.companyAddress}</p>
                  )}
                  {config.email && (
                    <p className="text-gray-600 mb-1">Email: {config.email}</p>
                  )}
                  {config.phone && (
                    <p className="text-gray-600">Téléphone: {config.phone}</p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">FACTURE GLOBALE</h2>
                <p className="text-gray-600 mb-1">N° {invoiceNumber}</p>
                <p className="text-gray-600 mb-1">Date: {new Date().toLocaleDateString('fr-FR')}</p>
                <p className="text-gray-600">Réf: {clientName} - {formationName}</p>
              </div>
            </div>

            {/* Informations client */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-3">Client</h3>
              <div className="bg-gray-50 p-4 rounded">
                <p className="font-medium">{clientInfo.name}</p>
                {clientInfo.email && <p className="text-gray-600">Email: {clientInfo.email}</p>}
                {clientInfo.phone && <p className="text-gray-600">Téléphone: {clientInfo.phone}</p>}
                {clientInfo.address && <p className="text-gray-600">Adresse: {clientInfo.address}</p>}
              </div>
            </div>

            {/* Détails de la facture */}
            <div className="mb-8">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">Quantité</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Prix unitaire TTC</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">Total TTC</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((item, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-4 py-2">{item.description}</td>
                      <td className="border border-gray-300 px-4 py-2 text-center">{item.quantity}</td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        <span className={item.unitPrice < 0 ? "text-red-600" : ""}>
                          {item.unitPrice < 0 ? `-${Math.abs(item.unitPrice).toLocaleString()}` : item.unitPrice.toLocaleString()} €
                        </span>
                      </td>
                      <td className="border border-gray-300 px-4 py-2 text-right">
                        <span className={item.total < 0 ? "text-red-600" : ""}>
                          {item.total < 0 ? `-${Math.abs(item.total).toLocaleString()}` : item.total.toLocaleString()} €
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totaux */}
            <div className="flex justify-end mb-8">
              <div className="w-64">
                <div className="flex justify-between py-2">
                  <span>Total HT:</span>
                  <span>{totalHT.toLocaleString()} €</span>
                </div>
                <div className="flex justify-between py-2">
                  <span>TVA ({config.tvaRate}%):</span>
                  <span>{tvaAmount.toLocaleString()} €</span>
                </div>
                <div className="flex justify-between py-2 font-bold text-lg border-t pt-2">
                  <span>Total TTC:</span>
                  <span>{totalTTC.toLocaleString()} €</span>
                </div>
              </div>
            </div>

            {/* Résumé des paiements */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-3">Résumé des paiements</h3>
              <div className="bg-gray-50 p-4 rounded text-sm">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Prix total de la formation:</span>
                    <span className="font-medium">{totalFormationPrice.toLocaleString()} €</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total des paiements effectués:</span>
                    <span className="font-medium text-green-600">{totalPaid.toLocaleString()} €</span>
                  </div>
                  {remainingAmount > 0 && (
                    <div className="flex justify-between border-t pt-2">
                      <span className="font-semibold">Reste à payer:</span>
                      <span className="font-semibold text-red-600">{remainingAmount.toLocaleString()} €</span>
                    </div>
                  )}
                  {remainingAmount <= 0 && (
                    <div className="flex justify-between border-t pt-2">
                      <span className="font-semibold">Solde:</span>
                      <span className="font-semibold text-green-600">Payé intégralement</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Pied de page */}
            <div className="text-center text-gray-600 text-sm">
              <p>Merci pour votre confiance</p>
              {config.company && <p>{config.company}</p>}
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-center space-x-4 mt-8 print:hidden">
            <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
              <Printer className="h-4 w-4 mr-2" />
              Imprimer
            </Button>
            <Button onClick={handleDownload} className="bg-green-600 hover:bg-green-700">
              <Download className="h-4 w-4 mr-2" />
              Télécharger PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}; 