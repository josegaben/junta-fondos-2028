import React, { useCallback, useEffect, useState } from 'react';
import { SiteAccessGate } from './components/SiteAccessGate';
import { DEFAULT_FORM_CONFIG } from './data/defaultConfig';
import { AdminLoginView } from './features/admin/AdminLoginView';
import { AdminStudio } from './features/admin/AdminStudio';
import { ConsultationShell } from './features/consultation/ConsultationShell';
import type { AdminUserPublic, FormConfig } from './types/schema';
import { fetchActiveConfig, fetchAuthState } from './utils/apiClient';
import { normalizeFormConfig } from './utils/helpers';

function getBasePath(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname;
  const search = new URLSearchParams(window.location.search);
  return (
    path.endsWith('/admin') ||
    path.endsWith('/admin/') ||
    path.includes('/admin/') ||
    search.get('admin') === '1' ||
    window.location.hash === '#admin'
  );
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<FormConfig>(DEFAULT_FORM_CONFIG);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [siteGateLocked, setSiteGateLocked] = useState(false);
  const [adminMode, setAdminMode] = useState<boolean>(() => isAdminRoute());
  const [authUser, setAuthUser] = useState<{ email: string; name: string; role: string } | null>(
    null,
  );
  const [admins, setAdmins] = useState<AdminUserPublic[]>([]);

  useEffect(() => {
    const onPopState = () => setAdminMode(isAdminRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadAppState = useCallback(async () => {
    try {
      const authRes = await fetchAuthState().catch(() => null);
      if (authRes?.siteGateEnabled && !authRes?.siteAccessGranted) {
        setSiteGateLocked(true);
        return;
      }

      setSiteGateLocked(false);
      if (authRes?.authenticated && authRes.user) {
        setAuthUser(authRes.user);
        setAdmins(authRes.admins || []);
      }

      const cfgRes = await fetchActiveConfig().catch(() => null);
      if (cfgRes?.config) {
        setConfig(normalizeFormConfig(cfgRes.config));
      }
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    void loadAppState();
  }, [loadAppState]);

  const openAdmin = () => {
    setAdminMode(true);
    if (typeof window !== 'undefined' && !isAdminRoute()) {
      const base = getBasePath();
      window.history.pushState({}, '', `${base}admin`);
    }
  };

  const exitAdmin = () => {
    setAdminMode(false);
    if (typeof window !== 'undefined' && isAdminRoute()) {
      const base = getBasePath();
      window.history.pushState({}, '', base);
    }
  };

  if (loadingConfig) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--ja-bg)]">
        <div className="flex items-center gap-3 text-sm font-medium text-[var(--ja-secondary)]">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--ja-green-700)] animate-pulse" />
          Cargando consulta DGFE 2028-2034...
        </div>
      </div>
    );
  }

  if (siteGateLocked) {
    return (
      <SiteAccessGate
        onUnlocked={async () => {
          setLoadingConfig(true);
          await loadAppState();
        }}
      />
    );
  }

  if (adminMode) {
    if (!authUser) {
      return (
        <AdminLoginView
          onBackToConsultation={exitAdmin}
          onSuccess={({ user, admins: adminList }) => {
            setAuthUser(user);
            setAdmins(adminList);
          }}
        />
      );
    }

    return (
      <AdminStudio
        activeConfig={config}
        user={authUser}
        admins={admins}
        onAdminsChange={setAdmins}
        onConfigPublished={setConfig}
        onExitAdmin={exitAdmin}
        onLoggedOut={() => {
          setAuthUser(null);
          setAdmins([]);
        }}
      />
    );
  }

  return <ConsultationShell config={config} onOpenAdmin={openAdmin} />;
};

export default App;
