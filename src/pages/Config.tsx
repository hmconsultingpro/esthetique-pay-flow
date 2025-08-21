import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  Settings, 
  Users, 
  CreditCard, 
  Bell, 
  Upload, 
  Building2, 
  FileText,
  Trash2,
  Save,
  RefreshCw,
  Euro,
  Calendar,
  Shield,
  Mail,
  Phone,
  MapPin,
  Plus,
  Eye
} from "lucide-react";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppConfig } from "@/hooks/useAppConfig";

const Config = () => {
  const { config, updateConfig } = useAppConfig();
  
  // États locaux pour la gestion des formulaires
  const [company, setCompany] = useState(config.company);
  const [email, setEmail] = useState(config.email);
  const [phone, setPhone] = useState(config.phone);
  const [companyAddress, setCompanyAddress] = useState(config.companyAddress);
  const [billingAddress, setBillingAddress] = useState(config.billingAddress);
  const [billingDifferent, setBillingDifferent] = useState(config.billingDifferent);
  const [tvaRate, setTvaRate] = useState(config.tvaRate);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(config.logoPreview);
  const [devisConditions, setDevisConditions] = useState<string[]>(config.devisConditions);
  const [metierTypes, setMetierTypes] = useState<string[]>(config.metierTypes);
  const [paysList, setPaysList] = useState<string[]>(config.paysList || [
    "France", "Belgique", "Suisse", "Luxembourg", "Canada", 
    "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"
  ]);

  // Mettre à jour l'état local quand la configuration change
  useEffect(() => {
    setMetierTypes(config.metierTypes);
  }, [config.metierTypes]);

  useEffect(() => {
    setDevisConditions(config.devisConditions);
  }, [config.devisConditions]);

  useEffect(() => {
    if (config.paysList && config.paysList.length > 0) {
      setPaysList(config.paysList);
    }
  }, [config.paysList]);

  // États pour les notifications
  const [notif, setNotif] = useState({ retard: true, inscription: true, echeance: true });
  
  // États pour les modes de paiement
  const [paiementModes, setPaiementModes] = useState({ cb: true, paypal: true, virement: true, especes: true });
  
  // États pour le paiement en plusieurs fois
  const [multiEnabled, setMultiEnabled] = useState(true);
  const [multiCount, setMultiCount] = useState(3);
  const [multiThreshold, setMultiThreshold] = useState(2000);
  const [multiMode, setMultiMode] = useState({ paypal: true, cb: false });
  
  // États pour les utilisateurs (fusion avec responsables closing)
  const [users, setUsers] = useState([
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
  ]);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [isUserEditOpen, setIsUserEditOpen] = useState(false);
  const [isUserDeleteOpen, setIsUserDeleteOpen] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);

  // Synchroniser les états locaux avec la configuration globale
  useEffect(() => {
    setCompany(config.company);
    setEmail(config.email);
    setPhone(config.phone);
    setCompanyAddress(config.companyAddress);
    setBillingAddress(config.billingAddress);
    setBillingDifferent(config.billingDifferent);
    setTvaRate(config.tvaRate);
    setLogoPreview(config.logoPreview);
    setNotif(config.notif);
    setPaiementModes(config.paiementModes);
    setMultiEnabled(config.multiEnabled);
    setMultiCount(config.multiCount);
    setMultiThreshold(config.multiThreshold);
    setMultiMode(config.multiMode);
    
    // Synchroniser la liste des pays
    if (config.paysList && config.paysList.length > 0) {
      setPaysList(config.paysList);
    } else {
      // Si pas de pays dans la config, utiliser les données par défaut
      const defaultPays = [
        "France", "Belgique", "Suisse", "Luxembourg", "Canada", 
        "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"
      ];
      setPaysList(defaultPays);
      
      // Sauvegarder les pays par défaut
      updateConfig({
        ...config,
        paysList: defaultPays
      });
    }
    
    // Synchroniser les utilisateurs avec une logique de fallback
    if (config.users && config.users.length > 0) {
      setUsers(config.users);
    } else {
      // Si pas d'utilisateurs dans la config, utiliser les données par défaut
      // et les sauvegarder dans la configuration
      const defaultUsers = [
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
      ];
      setUsers(defaultUsers);
      
      // Sauvegarder les utilisateurs par défaut
      updateConfig({
        ...config,
        users: defaultUsers
      });
      localStorage.setItem('responsables', JSON.stringify(defaultUsers));
    }
  }, [config]);
  
  // Fonction pour gérer l'upload du logo
  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Fonction pour supprimer le logo
  const handleLogoRemove = () => {
    setLogoFile(null);
    setLogoPreview(null);
  };

  const addDevisCondition = () => {
    setDevisConditions([...devisConditions, '']);
  };

  const removeDevisCondition = (index: number) => {
    setDevisConditions(devisConditions.filter((_, i) => i !== index));
  };

  const updateDevisCondition = (index: number, value: string) => {
    const newConditions = [...devisConditions];
    newConditions[index] = value;
    setDevisConditions(newConditions);
  };

  const addMetierType = () => {
    setMetierTypes([...metierTypes, '']);
  };

  const removeMetierType = (index: number) => {
    setMetierTypes(metierTypes.filter((_, i) => i !== index));
  };

  const updateMetierType = (index: number, value: string) => {
    const newTypes = [...metierTypes];
    newTypes[index] = value;
    setMetierTypes(newTypes);
  };

  // Fonction pour copier l'adresse de l'entreprise vers l'adresse de facturation
  const copyCompanyAddress = () => {
    setBillingAddress(companyAddress);
  };

  // Fonction pour sauvegarder tous les paramètres
  const handleSave = () => {
    // Mettre à jour la configuration globale
    updateConfig({
      company,
      email,
      phone,
      companyAddress,
      billingAddress,
      billingDifferent,
      tvaRate,
      logoPreview,
      devisConditions,
      metierTypes,
      notif,
      paiementModes,
      multiEnabled,
      multiCount,
      multiThreshold,
      multiMode,
      users
    });
    
    // Sauvegarder les utilisateurs dans localStorage pour le closing
    localStorage.setItem('responsables', JSON.stringify(users));
    
    // Sauvegarder les paramètres de paiement dans localStorage
    localStorage.setItem('paiementConfig', JSON.stringify({
      modes: paiementModes,
      multi: {
        enabled: multiEnabled,
        count: multiCount,
        threshold: multiThreshold,
        modes: multiMode
      }
    }));
    
    // Déclencher des événements pour notifier les autres composants
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'responsables',
      newValue: JSON.stringify(users)
    }));
    
    // Déclencher un événement spécifique pour la configuration
    window.dispatchEvent(new CustomEvent('configChange', {
      detail: { type: 'metierTypes', value: metierTypes }
    }));
    
    // Déclencher un événement pour forcer la mise à jour des composants
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'appConfig',
      newValue: JSON.stringify({
        metierTypes,
        devisConditions,
        // autres propriétés importantes
      })
    }));
    
    // Afficher une notification de succès
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #10B981;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    notification.textContent = '✅ Paramètres sauvegardés avec succès !';
    document.body.appendChild(notification);
    
    // Supprimer la notification après 3 secondes
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  };

  // Fonction pour réinitialiser les paramètres
  const handleReset = () => {
    if (confirm("Êtes-vous sûr de vouloir réinitialiser tous les paramètres ?")) {
      window.location.reload();
    }
  };

  // Fonction pour tester la synchronisation
  const testSynchronization = () => {
    const currentConfig = localStorage.getItem('appConfig');
    if (currentConfig) {
      const parsed = JSON.parse(currentConfig);
      console.log('Configuration actuelle:', parsed);
      alert(`Types de métiers actuels: ${parsed.metierTypes?.join(', ') || 'Aucun'}`);
    } else {
      alert('Aucune configuration trouvée');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Configuration</h1>
        <p className="text-muted-foreground">Paramètres de l'application</p>
      </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={testSynchronization}>
            <Eye className="h-4 w-4 mr-2" />
            Tester
          </Button>
          <Button variant="outline" onClick={handleReset}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Réinitialiser
          </Button>
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Sauvegarder
          </Button>
        </div>
      </div>

      {/* Onglets principaux */}
      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">Général</TabsTrigger>
          <TabsTrigger value="paiements">Paiements</TabsTrigger>
          <TabsTrigger value="utilisateurs">Utilisateurs</TabsTrigger>
          <TabsTrigger value="pays">Pays</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        {/* Onglet Général */}
        <TabsContent value="general" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Informations de l'entreprise */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2 text-primary" />
                  Informations de l'entreprise
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Logo de l'entreprise */}
            <div>
              <Label className="text-base font-medium">Logo de l'entreprise</Label>
              <div className="mt-2 space-y-3">
                {logoPreview ? (
                  <div className="flex items-center gap-4">
                    <img 
                      src={logoPreview} 
                      alt="Logo de l'entreprise" 
                      className="h-16 w-16 object-contain border rounded-lg"
                    />
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => document.getElementById('logo-upload')?.click()}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Changer
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={handleLogoRemove}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Supprimer
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600 mb-2">
                      Cliquez pour uploader le logo de l'entreprise
                    </p>
                    <p className="text-xs text-gray-500 mb-4">
                      Formats acceptés: PNG, JPG, SVG (max 2MB)
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => document.getElementById('logo-upload')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Choisir un fichier
                    </Button>
                  </div>
                )}
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Informations de base */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="company">Nom de l'entreprise</Label>
                <Input id="company" value={company} onChange={e => setCompany(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="email">Email de contact</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="phone">Téléphone</Label>
                <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
            </div>

                {/* Taux de TVA */}
                <div className="space-y-2">
                  <Label htmlFor="tvaRate">Taux de TVA (%)</Label>
                  <Input 
                    id="tvaRate" 
                    type="number" 
                    value={tvaRate} 
                    onChange={e => setTvaRate(Number(e.target.value))}
                    placeholder="21"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  <p className="text-sm text-muted-foreground">
                    Taux de TVA appliqué sur les factures (ex: 21 pour 21%)
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Adresses */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MapPin className="h-5 w-5 mr-2 text-primary" />
                  Adresses
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
            {/* Adresse de l'entreprise */}
            <div>
              <Label htmlFor="companyAddress" className="text-base font-medium">Adresse de l'entreprise</Label>
              <Textarea 
                id="companyAddress" 
                value={companyAddress} 
                onChange={e => setCompanyAddress(e.target.value)}
                placeholder="Adresse complète de l'entreprise..."
                className="mt-2"
                rows={3}
              />
            </div>

            {/* Adresse de facturation */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="billingDifferent" 
                  checked={billingDifferent}
                  onCheckedChange={(checked) => setBillingDifferent(checked as boolean)}
                />
                <Label htmlFor="billingDifferent" className="text-base font-medium">
                  Adresse de facturation différente
                </Label>
              </div>
              
              {billingDifferent ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="billingAddress">Adresse de facturation</Label>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={copyCompanyAddress}
                    >
                      Copier l'adresse de l'entreprise
                    </Button>
                  </div>
                  <Textarea 
                    id="billingAddress" 
                    value={billingAddress} 
                    onChange={e => setBillingAddress(e.target.value)}
                    placeholder="Adresse de facturation..."
                    rows={3}
                  />
                </div>
              ) : (
                <div className="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
                  L'adresse de facturation sera identique à l'adresse de l'entreprise
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Conditions de devis */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="h-5 w-5 mr-2 text-primary" />
              Conditions de devis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Définissez les conditions qui apparaîtront sur tous vos devis
            </p>
            <div className="space-y-3">
              {devisConditions.map((condition, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={condition}
                    onChange={(e) => updateDevisCondition(index, e.target.value)}
                    placeholder="Entrez une condition..."
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeDevisCondition(index)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                onClick={addDevisCondition}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Ajouter une condition
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Types de métiers */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2 text-primary" />
              Types de métiers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Définissez les types de métiers disponibles pour les clients
            </p>
            <div className="space-y-3">
              {metierTypes.map((metier, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input
                    value={metier}
                    onChange={(e) => updateMetierType(index, e.target.value)}
                    placeholder="Entrez un type de métier..."
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeMetierType(index)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                onClick={addMetierType}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Ajouter un type de métier
              </Button>
            </div>
          </CardContent>
        </Card>
                  </div>
        </TabsContent>

        {/* Onglet Paiements */}
        <TabsContent value="paiements" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Modes de paiement */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <CreditCard className="h-5 w-5 mr-2 text-primary" />
              Modes de Paiement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span>Carte Bancaire</span>
                <Button variant={paiementModes.cb ? "default" : "outline"} size="sm" onClick={() => setPaiementModes(m => ({ ...m, cb: !m.cb }))}>{paiementModes.cb ? "Activé" : "Désactivé"}</Button>
              </div>
              <div className="flex items-center justify-between">
                <span>PayPal</span>
                <Button variant={paiementModes.paypal ? "default" : "outline"} size="sm" onClick={() => setPaiementModes(m => ({ ...m, paypal: !m.paypal }))}>{paiementModes.paypal ? "Activé" : "Désactivé"}</Button>
              </div>
              <div className="flex items-center justify-between">
                <span>Virement Bancaire</span>
                <Button variant={paiementModes.virement ? "default" : "outline"} size="sm" onClick={() => setPaiementModes(m => ({ ...m, virement: !m.virement }))}>{paiementModes.virement ? "Activé" : "Désactivé"}</Button>
              </div>
              <div className="flex items-center justify-between">
                <span>Espèces (max 3000€)</span>
                <Button variant={paiementModes.especes ? "default" : "outline"} size="sm" onClick={() => setPaiementModes(m => ({ ...m, especes: !m.especes }))}>{paiementModes.especes ? "Activé" : "Désactivé"}</Button>
              </div>
            </div>
          </CardContent>
        </Card>

            {/* Paiement en plusieurs fois */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
                  <Euro className="h-5 w-5 mr-2 text-primary" />
              Paiement en plusieurs fois
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Activer le paiement en plusieurs fois</span>
              <Button variant={multiEnabled ? "default" : "outline"} size="sm" onClick={() => setMultiEnabled(e => !e)}>{multiEnabled ? "Activé" : "Désactivé"}</Button>
            </div>
                {multiEnabled && (
                  <>
            <div className="flex items-center justify-between">
              <span>Nombre d'échéances</span>
              <Input type="number" min={2} max={6} value={multiCount} onChange={e => setMultiCount(Number(e.target.value))} className="w-20" />
            </div>
            <div className="flex items-center justify-between">
              <span>Seuil maximum (€)</span>
              <Input type="number" min={100} value={multiThreshold} onChange={e => setMultiThreshold(Number(e.target.value))} className="w-28" />
            </div>
            <div className="flex items-center justify-between">
              <span>Modes compatibles</span>
              <div className="flex gap-2">
                <Button variant={multiMode.paypal ? "default" : "outline"} size="sm" onClick={() => setMultiMode(m => ({ ...m, paypal: !m.paypal }))}>PayPal</Button>
                <Button variant={multiMode.cb ? "default" : "outline"} size="sm" onClick={() => setMultiMode(m => ({ ...m, cb: !m.cb }))}>CB</Button>
              </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Onglet Utilisateurs */}
        <TabsContent value="utilisateurs" className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Users className="h-5 w-5 mr-2 text-primary" />
                  Gestion Utilisateurs
                </div>
                <Button onClick={() => setIsUserDialogOpen(true)}>
                  Ajouter un utilisateur
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <div className="font-medium">{user.nom}</div>
                        <div className="text-sm text-muted-foreground">{user.email}</div>
                        <div className="text-sm text-muted-foreground">{user.telephone}</div>
                      </div>
                      <Badge variant={user.role === "Admin" ? "default" : "secondary"}>
                        {user.role}
                      </Badge>
                      {user.role === "Responsable Closing" && (
                        <Badge variant="outline">
                          {user.specialite}
                        </Badge>
                      )}
                      <Badge variant={user.actif ? "default" : "outline"}>
                        {user.actif ? "Actif" : "Inactif"}
                      </Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setEditUser(user);
                          setIsUserEditOpen(true);
                        }}
                      >
                        Modifier
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setEditUser(user);
                          setIsUserDeleteOpen(true);
                        }}
                      >
                        Supprimer
                      </Button>
                    </div>
                  </div>
                ))}
                {users.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    Aucun utilisateur configuré
                  </div>
                )}
            </div>
          </CardContent>
        </Card>
        </TabsContent>

        {/* Onglet Pays */}
        <TabsContent value="pays" className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-primary" />
                Configuration des pays
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Gérer la liste des pays disponibles pour l'inscription des clients
                  </span>
                </div>
                
                {/* Liste des pays */}
                <div className="space-y-2">
                  <Label>Pays disponibles</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {paysList.map((pays, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded-lg">
                        <span className="text-sm">{pays}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const updatedPays = paysList.filter((_, i) => i !== index);
                            setPaysList(updatedPays);
                            updateConfig({
                              ...config,
                              paysList: updatedPays
                            });
                            alert(`Pays "${pays}" supprimé avec succès !`);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ajouter un nouveau pays */}
                <div className="space-y-2">
                  <Label>Ajouter un pays</Label>
                  <div className="flex gap-2">
                    <Input
                      id="new-pays"
                      placeholder="Nom du pays"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          const input = e.target as HTMLInputElement;
                          const newPays = input.value.trim();
                          if (newPays && !paysList.includes(newPays)) {
                            const updatedPays = [...paysList, newPays];
                            setPaysList(updatedPays);
                            updateConfig({
                              ...config,
                              paysList: updatedPays
                            });
                            input.value = '';
                          }
                        }
                      }}
                    />
                    <Button
                      onClick={() => {
                        const input = document.getElementById('new-pays') as HTMLInputElement;
                        const newPays = input.value.trim();
                        if (newPays && !paysList.includes(newPays)) {
                          const updatedPays = [...paysList, newPays];
                          setPaysList(updatedPays);
                          updateConfig({
                            ...config,
                            paysList: updatedPays
                          });
                          input.value = '';
                          alert(`Pays "${newPays}" ajouté avec succès !`);
                        }
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Boutons d'action */}
                <div className="pt-4 flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const defaultPays = [
                        "France", "Belgique", "Suisse", "Luxembourg", "Canada", 
                        "Allemagne", "Espagne", "Italie", "Royaume-Uni", "États-Unis"
                      ];
                      setPaysList(defaultPays);
                      updateConfig({
                        ...config,
                        paysList: defaultPays
                      });
                      alert('Liste des pays réinitialisée avec succès !');
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Réinitialiser
                  </Button>
                  <Button
                    onClick={() => {
                      updateConfig({
                        ...config,
                        paysList: paysList
                      });
                      alert('Configuration des pays sauvegardée !');
                    }}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Sauvegarder
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet Notifications */}
        <TabsContent value="notifications" className="space-y-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Bell className="h-5 w-5 mr-2 text-primary" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span>Paiements en retard</span>
                <Button variant={notif.retard ? "default" : "outline"} size="sm" onClick={() => setNotif(n => ({ ...n, retard: !n.retard }))}>{notif.retard ? "Activé" : "Désactivé"}</Button>
              </div>
              <div className="flex items-center justify-between">
                <span>Nouvelles inscriptions</span>
                <Button variant={notif.inscription ? "default" : "outline"} size="sm" onClick={() => setNotif(n => ({ ...n, inscription: !n.inscription }))}>{notif.inscription ? "Activé" : "Désactivé"}</Button>
              </div>
              <div className="flex items-center justify-between">
                <span>Échéances à venir</span>
                <Button variant={notif.echeance ? "default" : "outline"} size="sm" onClick={() => setNotif(n => ({ ...n, echeance: !n.echeance }))}>{notif.echeance ? "Activé" : "Désactivé"}</Button>
              </div>
            </div>
          </CardContent>
        </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog ajout utilisateur */}
      <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Ajouter un utilisateur</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="user-nom">Nom complet</Label>
              <Input id="user-nom" />
            </div>
            <div>
              <Label htmlFor="user-email">Email</Label>
              <Input id="user-email" type="email" />
            </div>
            <div>
              <Label htmlFor="user-telephone">Téléphone</Label>
              <Input id="user-telephone" />
            </div>
            <div>
              <Label htmlFor="user-role">Rôle</Label>
              <select id="user-role" className="w-full border rounded-md p-2">
                <option value="Admin">Admin</option>
                <option value="Responsable Closing">Responsable Closing</option>
              </select>
            </div>
            <div id="specialite-field" className="hidden">
              <Label htmlFor="user-specialite">Spécialité</Label>
              <Input id="user-specialite" placeholder="ex: Formations Esthétique" />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="user-actif" defaultChecked />
              <Label htmlFor="user-actif">Utilisateur actif</Label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsUserDialogOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const nom = (document.getElementById('user-nom') as HTMLInputElement)?.value || "";
              const email = (document.getElementById('user-email') as HTMLInputElement)?.value || "";
              const telephone = (document.getElementById('user-telephone') as HTMLInputElement)?.value || "";
              const role = (document.getElementById('user-role') as HTMLSelectElement)?.value || "";
              const specialite = (document.getElementById('user-specialite') as HTMLInputElement)?.value || "";
              const actif = (document.getElementById('user-actif') as HTMLInputElement)?.checked || false;
              
              if (nom && email && telephone && role) {
                const newUser = {
                  id: Math.max(0, ...users.map(u => u.id)) + 1,
                  nom,
                  email,
                  telephone,
                  role,
                  specialite: role === "Responsable Closing" ? specialite : "Toutes les formations",
                  actif
                };
                const updatedUsers = [...users, newUser];
                setUsers(updatedUsers);
                
                // Sauvegarder automatiquement
                updateConfig({
                  ...config,
                  users: updatedUsers
                });
                localStorage.setItem('responsables', JSON.stringify(updatedUsers));
                
                // Déclencher un événement pour notifier les autres composants
                window.dispatchEvent(new StorageEvent('storage', {
                  key: 'responsables',
                  newValue: JSON.stringify(updatedUsers)
                }));
                
                // Nettoyer les champs du formulaire
                (document.getElementById('user-nom') as HTMLInputElement).value = '';
                (document.getElementById('user-email') as HTMLInputElement).value = '';
                (document.getElementById('user-telephone') as HTMLInputElement).value = '';
                (document.getElementById('user-role') as HTMLSelectElement).value = 'Admin';
                (document.getElementById('user-specialite') as HTMLInputElement).value = '';
                (document.getElementById('user-actif') as HTMLInputElement).checked = true;
                
              setIsUserDialogOpen(false);
              } else {
                alert("Veuillez remplir tous les champs obligatoires");
              }
            }}>Ajouter</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog édition utilisateur */}
      <Dialog open={isUserEditOpen} onOpenChange={setIsUserEditOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Modifier l'utilisateur</DialogTitle>
          </DialogHeader>
          {editUser && (
            <div className="grid gap-4 py-4">
              <div>
                <Label htmlFor="edit-user-nom">Nom complet</Label>
                <Input 
                  id="edit-user-nom" 
                  value={editUser.nom} 
                  onChange={e => setEditUser({ ...editUser, nom: e.target.value })} 
                />
              </div>
              <div>
                <Label htmlFor="edit-user-email">Email</Label>
                <Input 
                  id="edit-user-email" 
                  type="email" 
                  value={editUser.email} 
                  onChange={e => setEditUser({ ...editUser, email: e.target.value })} 
                />
              </div>
              <div>
                <Label htmlFor="edit-user-telephone">Téléphone</Label>
                <Input 
                  id="edit-user-telephone" 
                  value={editUser.telephone} 
                  onChange={e => setEditUser({ ...editUser, telephone: e.target.value })} 
                />
              </div>
              <div>
                <Label htmlFor="edit-user-role">Rôle</Label>
                <select 
                  id="edit-user-role" 
                  className="w-full border rounded-md p-2" 
                  value={editUser.role} 
                  onChange={e => setEditUser({ ...editUser, role: e.target.value })}
                >
                  <option value="Admin">Admin</option>
                  <option value="Responsable Closing">Responsable Closing</option>
                </select>
              </div>
              {editUser.role === "Responsable Closing" && (
                <div>
                  <Label htmlFor="edit-user-specialite">Spécialité</Label>
                  <Input 
                    id="edit-user-specialite" 
                    value={editUser.specialite} 
                    onChange={e => setEditUser({ ...editUser, specialite: e.target.value })} 
                  />
                </div>
              )}
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="edit-user-actif" 
                  checked={editUser.actif}
                  onCheckedChange={(checked) => setEditUser({ ...editUser, actif: checked as boolean })}
                />
                <Label htmlFor="edit-user-actif">Utilisateur actif</Label>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsUserEditOpen(false)}>Annuler</Button>
            <Button onClick={() => {
              const updatedUsers = users.map(u => u.id === editUser.id ? editUser : u);
              setUsers(updatedUsers);
              
              // Sauvegarder automatiquement
              updateConfig({
                ...config,
                users: updatedUsers
              });
              localStorage.setItem('responsables', JSON.stringify(updatedUsers));
              
              // Déclencher un événement pour notifier les autres composants
              window.dispatchEvent(new StorageEvent('storage', {
                key: 'responsables',
                newValue: JSON.stringify(updatedUsers)
              }));
              
              setIsUserEditOpen(false);
              setEditUser(null);
            }}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog suppression utilisateur */}
      <Dialog open={isUserDeleteOpen} onOpenChange={setIsUserDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Supprimer l'utilisateur</DialogTitle>
          </DialogHeader>
          <div>Voulez-vous vraiment supprimer cet utilisateur ?</div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setIsUserDeleteOpen(false)}>Annuler</Button>
            <Button variant="destructive" onClick={() => {
              const updatedUsers = users.filter(u => u.id !== editUser.id);
              setUsers(updatedUsers);
              
              // Sauvegarder automatiquement
              updateConfig({
                ...config,
                users: updatedUsers
              });
              localStorage.setItem('responsables', JSON.stringify(updatedUsers));
              
              // Déclencher un événement pour notifier les autres composants
              window.dispatchEvent(new StorageEvent('storage', {
                key: 'responsables',
                newValue: JSON.stringify(updatedUsers)
              }));
              
              setIsUserDeleteOpen(false);
              setEditUser(null);
            }}>Supprimer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Config;