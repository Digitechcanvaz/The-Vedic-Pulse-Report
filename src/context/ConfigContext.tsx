import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, type PublicConfig } from '../lib/api';
import { initPixel } from '../lib/pixel';

const EMPTY_CONFIG: PublicConfig = {
  brand: 'The Vedic Pulse',
  siteUrl: '',
  forecastYear: 2027,
  paymentMode: 'demo',
  razorpayKeyId: '',
  metaPixelId: '',
  sourceCodeUrl: '',
  addonPrice: 0,
  business: {
    brand: 'The Vedic Pulse',
    legalName: 'The Vedic Pulse',
    address: 'Kolkata, West Bengal, India',
    email: '',
    phone: '',
    whatsapp: '',
    grievanceOfficer: '',
    gstin: '',
    city: 'Kolkata',
  },
  products: {
    varshphal: { name: 'Varshphal 2027 — Your KP Year Ahead', price: 0 },
    love: { name: 'Love Compatibility Report (KP + Guna Milan)', price: 0 },
    muhurat: { name: 'Personal Shubh Muhurat Finder', price: 0 },
    mind: { name: 'Partner Mind Reading', price: 0 },
    tarot: { name: 'Tarot Reading — 6 Card Spread', price: 0 },
    manifest: { name: '21-Day Manifestation Plan', price: 0 },
  },
};

interface ConfigCtx {
  config: PublicConfig;
  loaded: boolean;
  refreshConfig: () => Promise<PublicConfig | null>;
}

const Ctx = createContext<ConfigCtx>({
  config: EMPTY_CONFIG,
  loaded: false,
  refreshConfig: async () => null,
});

export function ConfigProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(EMPTY_CONFIG);
  const [loaded, setLoaded] = useState(false);
  const mountedRef = useRef(true);

  const refreshConfig = useCallback(async (): Promise<PublicConfig | null> => {
    try {
      const c = await api.config();
      if (!mountedRef.current) return null;
      if (!c?.products || !c.business) throw new Error('Unexpected settings reply');
      setConfig(c);
      setLoaded(true);
      if (c.metaPixelId) initPixel(c.metaPixelId);
      return c;
    } catch {
      if (mountedRef.current) setLoaded(true);
      return null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refreshConfig();
    return () => {
      mountedRef.current = false;
    };
  }, [refreshConfig]);

  return <Ctx.Provider value={{ config, loaded, refreshConfig }}>{children}</Ctx.Provider>;
}

export const useConfig = () => useContext(Ctx);
