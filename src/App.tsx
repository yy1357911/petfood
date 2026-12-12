/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StorefrontView } from './components/StorefrontView';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_PRODUCT_OVERRIDES,
  DEFAULT_SITE_COPY,
  DEFAULT_STOCK_COUNTS,
  DEFAULT_STORE_CONFIG,
  StoreConfig,
} from './types/bakery';

function AppContent() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [config, setConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [configExists, setConfigExists] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const configPath = 'storeConfig/main';
    const unsubscribe = onSnapshot(
      doc(db, 'storeConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StoreConfig>;
          setConfig({
            ...DEFAULT_STORE_CONFIG,
            ...data,
            rawUsage: {
              ...DEFAULT_STORE_CONFIG.rawUsage,
              ...(data.rawUsage || {}),
            },
            stockCounts: {
              ...DEFAULT_STOCK_COUNTS,
              ...(data.stockCounts || {}),
            },
            siteCopy: {
              ...DEFAULT_SITE_COPY,
              ...(data.siteCopy || {}),
            },
            productOverrides: {
              chicken_jerky: {
                ...DEFAULT_PRODUCT_OVERRIDES.chicken_jerky,
                ...(data.productOverrides?.chicken_jerky || {}),
              },
              chicken_sweetpotato: {
                ...DEFAULT_PRODUCT_OVERRIDES.chicken_sweetpotato,
                ...(data.productOverrides?.chicken_sweetpotato || {}),
              },
              dried_anchovies: {
                ...DEFAULT_PRODUCT_OVERRIDES.dried_anchovies,
                ...(data.productOverrides?.dried_anchovies || {}),
              },
              chicken_pumpkin: {
                ...DEFAULT_PRODUCT_OVERRIDES.chicken_pumpkin,
                ...(data.productOverrides?.chicken_pumpkin || {}),
              },
            },
          });
          setConfigExists(true);
        } else {
          setConfig(DEFAULT_STORE_CONFIG);
          setConfigExists(false);
        }
        setConfigLoading(false);
      },
      (err) => {
        setConfigLoading(false);
        handleFirestoreError(err, OperationType.GET, configPath);
      }
    );
    return unsubscribe;
  }, []);

  const navigate = (to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isAdminRoute = pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <AdminDashboard
        user={user}
        authReady={authReady}
        config={config}
        configExists={configExists}
        onNavigateStore={() => navigate('/')}
      />
    );
  }

  return (
    <StorefrontView
      config={config}
      configExists={configExists}
      configLoading={configLoading}
      onNavigateAdmin={() => navigate('/admin')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
