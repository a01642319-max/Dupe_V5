import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import { useEffect, useState } from 'react';
import { initAuthListener } from './store/authStore';
import PropertyLandingPage from './features/website/pages/PropertyLandingPage';

function getSubdomain() {
   const host = window.location.hostname;
   if (host === 'localhost' || host === '127.0.0.1') return null;
   
   if (host.includes('.nip.io')) {
      const parts = host.split('.');
      if (parts[0] !== '127') return parts[0];
   }
   
   const parts = host.split('.');
   if (parts.length >= 3 && parts[0] !== 'www' && parts[0] !== 'app') {
      return parts[0];
   }
   return null;
}

export default function App() {
  const [subdomain, setSubdomain] = useState<string | null>(null);

  useEffect(() => {
    setSubdomain(getSubdomain());
    // Escucha cambios de Auth tan pronto app inicializa
    const unsubscribe = initAuthListener();
    return () => unsubscribe();
  }, []);

  if (subdomain) {
    return <PropertyLandingPage subdomain={subdomain} />;
  }

  return <RouterProvider router={router} />;
}
