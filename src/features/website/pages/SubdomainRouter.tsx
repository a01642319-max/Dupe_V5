import { useEffect, useState } from 'react';
import { ref, get } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import PropertyLandingPage from '@/features/website/pages/PropertyLandingPage';
import SitePreviewPage from '@/features/website/pages/SitePreviewPage';
import { Loader2 } from 'lucide-react';

export default function SubdomainRouter({ subdomain }: { subdomain: string }) {
  const [type, setType] = useState<'property' | 'agency' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function determineType() {
      try {
        // 1. Check if it's an agency subdomain
        const settingsSnap = await get(ref(db, 'settings'));
        if (settingsSnap.exists()) {
           const allSettings = settingsSnap.val();
           for (const [_, userSettings] of Object.entries<any>(allSettings)) {
              if (userSettings.website?.subdomain === subdomain) {
                 setType('agency');
                 setLoading(false);
                 return;
              }
           }
        }
        
        // 2. Check if it's a property subdomain
        const propsSnap = await get(ref(db, 'properties'));
        if (propsSnap.exists()) {
           const props = propsSnap.val();
           for (const [_, p] of Object.entries<any>(props)) {
              if (p.subdomain === subdomain && p.webEnabled === true) {
                 setType('property');
                 setLoading(false);
                 return;
              }
           }
        }

        setType('property'); // Default to property (will show not found)
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    determineType();
  }, [subdomain]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin text-slate-400" size={40} /></div>;

  if (type === 'agency') {
    return <SitePreviewPage subdomainProp={subdomain} />;
  }

  return <PropertyLandingPage subdomain={subdomain} />;
}
