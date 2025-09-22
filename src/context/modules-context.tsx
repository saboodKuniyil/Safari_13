
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Currency } from '@/components/settings/currency-management';
import type { AppSettings, CompanyProfile, WorkHoursSettings } from '@/lib/db';

interface ModulesContextType {
  isProjectManagementEnabled: boolean;
  isPurchaseModuleEnabled: boolean;
  isCrmEnabled: boolean;
  isPayrollEnabled: boolean;
  isUserManagementEnabled: boolean;
  isSalesModuleEnabled: boolean;
  isAccountingEnabled: boolean;
  isStoreEnabled: boolean;
  isReportsEnabled: boolean;
  currency: Currency | null;
  setCurrency: (currency: Currency | null) => void;
  allCurrencies: Currency[];
  appSettings: AppSettings | null;
  setAppSettings: (settings: AppSettings) => void;
  companyProfile: CompanyProfile | null;
  setCompanyProfile: (profile: CompanyProfile | null) => void;
  workHoursSettings: WorkHoursSettings | null;
  isInitialLoad: boolean;
}

const ModulesContext = createContext<ModulesContextType | undefined>(undefined);

interface ModulesProviderProps {
  children: ReactNode;
  serverAppSettings: AppSettings;
  serverCurrencies: Currency[];
  serverCompanyProfile: CompanyProfile;
  serverWorkHoursPreferences: WorkHoursSettings[];
}

export const ModulesProvider: React.FC<ModulesProviderProps> = ({ 
  children,
  serverAppSettings,
  serverCurrencies,
  serverCompanyProfile,
  serverWorkHoursPreferences
}) => {
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [allCurrencies, setAllCurrencies] = useState<Currency[]>([]);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [currency, setCurrency] = useState<Currency | null>(null);
  const [workHoursSettings, setWorkHoursSettings] = useState<WorkHoursSettings | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    setAppSettings(serverAppSettings);
    setAllCurrencies(serverCurrencies);
    setCompanyProfile(serverCompanyProfile);
    setCurrency(serverCurrencies.find(c => c.code === serverAppSettings.currency) || null);
    
    const defaultWorkHours = serverWorkHoursPreferences.find(p => p.id === serverAppSettings.defaultWorkHoursPreferenceId) || serverWorkHoursPreferences[0] || null;
    setWorkHoursSettings(defaultWorkHours);

    setIsInitialLoad(false);
  }, [serverAppSettings, serverCurrencies, serverCompanyProfile, serverWorkHoursPreferences]);


  const handleSetAppSettings = (settings: AppSettings) => {
    setAppSettings(settings);
    const newDefaultWorkHours = serverWorkHoursPreferences.find(p => p.id === settings.defaultWorkHoursPreferenceId) || serverWorkHoursPreferences[0] || null;
    setWorkHoursSettings(newDefaultWorkHours);
    const newCurrency = serverCurrencies.find(c => c.code === settings.currency) || null;
    setCurrency(newCurrency);
  };
  
  const handleSetCompanyProfile = (profile: CompanyProfile | null) => {
    setCompanyProfile(profile);
  };

  const handleSetCurrency = (newCurrency: Currency | null) => {
    setCurrency(newCurrency);
  };
  
  useEffect(() => {
    if (appSettings) {
        const newCurrency = allCurrencies.find(c => c.code === appSettings.currency) || null;
        setCurrency(newCurrency);
    }
  }, [appSettings, allCurrencies]);

  const isProjectManagementEnabled = appSettings?.enabled_modules?.project_management ?? false;
  const isPurchaseModuleEnabled = appSettings?.enabled_modules?.purchase ?? false;
  const isCrmEnabled = appSettings?.enabled_modules?.crm ?? false;
  const isPayrollEnabled = appSettings?.enabled_modules?.payroll ?? false;
  const isUserManagementEnabled = appSettings?.enabled_modules?.user_management ?? false;
  const isSalesModuleEnabled = appSettings?.enabled_modules?.sales ?? false;
  const isAccountingEnabled = appSettings?.enabled_modules?.accounting ?? false;
  const isStoreEnabled = appSettings?.enabled_modules?.store ?? false;
  const isReportsEnabled = appSettings?.enabled_modules?.reports ?? false;

  return (
    <ModulesContext.Provider value={{ 
        isProjectManagementEnabled,
        isPurchaseModuleEnabled,
        isCrmEnabled,
        isPayrollEnabled,
        isUserManagementEnabled,
        isSalesModuleEnabled,
        isAccountingEnabled,
        isStoreEnabled,
        isReportsEnabled,
        currency,
        setCurrency: handleSetCurrency,
        allCurrencies,
        appSettings,
        setAppSettings: handleSetAppSettings,
        companyProfile,
        setCompanyProfile: handleSetCompanyProfile,
        workHoursSettings,
        isInitialLoad,
    }}>
      {children}
    </ModulesContext.Provider>
  );
};

export const useModules = () => {
  const context = useContext(ModulesContext);
  if (context === undefined) {
    throw new Error('useModules must be used within a ModulesProvider');
  }
  return context;
};

    