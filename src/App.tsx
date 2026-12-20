import React, { useEffect, useState } from 'react';
import { DEFAULT_FORM_CONFIG } from './data/defaultConfig';
import { AdminLoginView } from './features/admin/AdminLoginView';
import { AdminStudio } from './features/admin/AdminStudio';
import { ConsultationShell } from './features/consultation/ConsultationShell';
import type { AdminUserPublic, FormConfig } from './types/schema';
import { fetchActiveConfig, fetchAuthState } from './utils/apiClient';

function isAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/admin');
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<FormConfig>(DEFAULT_FORM_CONFIG);
  const [loadingConfig, setLoadingConfig] = useState(true);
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

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchActiveConfig().catch(() => null), fetchAuthState().catch(() => null)])
      .then(([cfgRes, authRes]) => {
        if (!mounted) return;
        if (cfgRes?.config) {
          setConfig(cfgRes.config);
        }
        if (authRes?.authenticated && authRes.user) {
          setAuthUser(authRes.user);
          setAdmins(authRes.admins || []);
        }
      })
      .finally(() => {
        if (mounted) setLoadingConfig(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const openAdmin = () => {
    setAdminMode(true);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin');
    }
  };

  const exitAdmin = () => {
    setAdminMode(false);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/');
    }
  };

  if (loadingConfig) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--sr-bg-base)]">
        <div className="flex items-center gap-3 text-sm font-medium text-[var(--sr-ink-secondary)]">
          <span className="h-2 w-2 rounded-full bg-[var(--ja-accent)] animate-pulse" />
          Cargando consulta DGFE 2028-2034...
        </div>
      </div>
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
