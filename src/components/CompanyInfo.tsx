import { useAppConfig } from "@/hooks/useAppConfig";

interface CompanyInfoProps {
  showLogo?: boolean;
  showAddress?: boolean;
  showContact?: boolean;
  className?: string;
  variant?: 'header' | 'footer' | 'document' | 'compact';
}

export const CompanyInfo = ({ 
  showLogo = true, 
  showAddress = true, 
  showContact = true, 
  className = "",
  variant = 'header'
}: CompanyInfoProps) => {
  const { config, getEffectiveBillingAddress } = useAppConfig();

  const getVariantClasses = () => {
    switch (variant) {
      case 'header':
        return 'flex items-center gap-3';
      case 'footer':
        return 'text-center space-y-2';
      case 'document':
        return 'space-y-2';
      case 'compact':
        return 'flex items-center gap-2 text-sm';
      default:
        return '';
    }
  };

  const getLogoSize = () => {
    switch (variant) {
      case 'header':
        return 'h-10 w-10';
      case 'footer':
        return 'h-8 w-8';
      case 'document':
        return 'h-12 w-12';
      case 'compact':
        return 'h-6 w-6';
      default:
        return 'h-8 w-8';
    }
  };

  const getCompanyNameSize = () => {
    switch (variant) {
      case 'header':
        return 'text-xl font-semibold';
      case 'footer':
        return 'text-lg font-medium';
      case 'document':
        return 'text-2xl font-bold';
      case 'compact':
        return 'text-sm font-medium';
      default:
        return 'text-lg font-medium';
    }
  };

  return (
    <div className={`${getVariantClasses()} ${className}`}>
      {showLogo && config.logoPreview && (
        <img 
          src={config.logoPreview} 
          alt={`Logo ${config.company}`}
          className={`${getLogoSize()} object-contain`}
        />
      )}
      
      <div className={variant === 'header' ? 'flex flex-col' : 'space-y-1'}>
        <div className={getCompanyNameSize()}>
          {config.company}
        </div>
        
        {showContact && (
          <div className="text-sm text-muted-foreground space-y-1">
            <div>{config.email}</div>
            <div>{config.phone}</div>
          </div>
        )}
        
        {showAddress && (
          <div className="text-sm text-muted-foreground">
            {config.companyAddress}
          </div>
        )}
      </div>
    </div>
  );
};

// Composant spécialisé pour les factures
export const BillingInfo = ({ className = "" }: { className?: string }) => {
  const { config, getEffectiveBillingAddress } = useAppConfig();

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="font-semibold text-lg">{config.company}</div>
      <div className="text-sm text-muted-foreground space-y-1">
        <div>{config.email}</div>
        <div>{config.phone}</div>
        <div>{getEffectiveBillingAddress()}</div>
      </div>
    </div>
  );
};

// Composant pour l'en-tête des documents
export const DocumentHeader = ({ className = "" }: { className?: string }) => {
  const { config } = useAppConfig();

  return (
    <div className={`flex justify-between items-start ${className}`}>
      <CompanyInfo 
        variant="document" 
        showLogo={true} 
        showAddress={true} 
        showContact={true}
      />
      <div className="text-right text-sm text-muted-foreground">
        <div>Document généré le</div>
        <div className="font-medium">
          {new Date().toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </div>
      </div>
    </div>
  );
}; 