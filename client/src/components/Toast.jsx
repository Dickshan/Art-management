import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';

export default function Toast() {
  const { toast } = useMarketplace();
  if (!toast) return null;
  return <div className="toast">{toast}</div>;
}
