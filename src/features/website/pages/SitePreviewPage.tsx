import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ref, get } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { Building2, MapPin, Loader2 } from 'lucide-react';

import PropertyLandingPage from './PropertyLandingPage';

export default function SitePreviewPage({ subdomainProp }: { subdomainProp?: string }) {
  const params = useParams();
  const subdomain = subdomainProp || params.subdomain;
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [properties, setProperties] = useState<any[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const settingsSnap = await get(ref(db, 'settings'));
        let targetUid = null;
        let siteSettings = null;
        
        if (settingsSnap.exists()) {
           const allSettings = settingsSnap.val();
           for (const [uid, userSettings] of Object.entries<any>(allSettings)) {
              if (userSettings.website?.subdomain === subdomain || uid === subdomain) {
                 targetUid = uid;
                 siteSettings = userSettings.website || { primaryColor: '#7DB73E', theme: 'Violeta' };
                 break;
              }
           }
        }

        if (!targetUid) {
          setError(true);
          return;
        }

        const propsSnap = await get(ref(db, 'properties'));
        const userProps: any[] = [];
        if (propsSnap.exists()) {
            const allProps = propsSnap.val();
            const isOnlyMine = siteSettings?.config?.siteProps === 'Solo mías';
            
            for (const [id, val] of Object.entries<any>(allProps)) {
               const belongsToMe = val.ownerId === targetUid;
               const belongsToAgency = val.agencyId === targetUid;
               
               if (val.status === 'active' || val.status === 'available') {
                  if (isOnlyMine) {
                     if (belongsToMe) userProps.push({ id, ...val });
                  } else {
                     if (belongsToMe || belongsToAgency) userProps.push({ id, ...val });
                  }
               }
            }
        }
        
        setData(siteSettings);
        setProperties(userProps);
      } catch (e) {
        console.error(e);
        setError(true);
      }
    }
    load();
  }, [subdomain]);

  if (error) return <div className="h-screen flex items-center justify-center text-xl font-bold flex-col gap-4 text-muted-foreground"><Building2 size={48} /><span>Sitio no encontrado</span></div>;
  if (!data) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" size={32} /></div>;

  const bgStyle = data.backgroundType !== 'Ninguno' ? { backgroundColor: data.primaryColor + '10' } : { backgroundColor: '#f8fafc' };

  if (selectedProperty) {
    return (
      <div className="min-h-screen bg-slate-50 relative pb-20">
         <div className="sticky top-0 z-[100] bg-slate-900 text-white py-3 px-6 shadow-md flex justify-between items-center">
            <span className="font-semibold text-sm flex items-center gap-2"><Building2 size={16}/> Viendo detalles de propiedad</span>
            <button onClick={() => { setSelectedProperty(null); window.scrollTo(0,0); }} className="bg-white/20 hover:bg-white/30 px-5 py-2 rounded-full text-sm font-bold transition-colors">Volver al sitio</button>
         </div>
         <PropertyLandingPage propertyId={selectedProperty} />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={bgStyle}>
      <header className="py-5 shadow-md sticky top-0 z-50 transition-colors" style={{ backgroundColor: data.primaryColor }}>
         <div className="max-w-6xl mx-auto px-6 flex justify-between items-center text-white">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <Building2 size={20} />
               </div>
               <h1 className="text-2xl font-bold tracking-tight">Mi Agencia</h1>
            </div>
            <nav className="hidden sm:flex gap-8 font-medium text-sm">
               {data.content?.Inicio && <a href="#inicio" className="hover:text-white/80 transition-colors">Inicio</a>}
               <a href="#propiedades" className="hover:text-white/80 transition-colors">Propiedades ({properties.length})</a>
               {data.menus?.directory && <a href="#directorio" className="hover:text-white/80 transition-colors">Directorio</a>}
               {data.menus?.about && data.content?.Nosotros && <a href="#nosotros" className="hover:text-white/80 transition-colors">Nosotros</a>}
               {data.menus?.others && data.content?.Otros && <a href="#otros" className="hover:text-white/80 transition-colors">Otros</a>}
               {data.content?.Contacto && <a href="#contacto" className="hover:text-white/80 transition-colors">Contacto</a>}
            </nav>
         </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-24">
        
        {/* INICIO */}
        {data.content?.Inicio && (
           <div id="inicio" className="text-center max-w-3xl mx-auto space-y-6 pt-10">
              <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight" style={{ color: data.primaryColor }}>Bienvenidos a nuestra Inmobiliaria</h2>
              <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto whitespace-pre-wrap">
                 {data.content.Inicio}
              </p>
           </div>
        )}

        {/* PROPERTIES */}
        <div id="propiedades">
          <h2 className="text-3xl font-bold mb-8 border-b pb-4" style={{ color: data.primaryColor, borderColor: data.primaryColor + '30' }}>
             Catálogo de Propiedades
          </h2>
          
          {properties.length === 0 ? (
             <div className="bg-white p-12 rounded-xl border border-slate-200 text-center shadow-sm">
                <Building2 size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500 text-lg">No hay propiedades publicadas aún.</p>
             </div>
          ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
               {properties.map(p => (
                  <div key={p.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm hover:shadow-xl transition-all duration-300 group">
                     <div className="h-56 bg-slate-100 flex items-center justify-center overflow-hidden relative">
                        {p.images?.[0] ? (
                          <img src={p.images[0].url || p.images[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <Building2 className="text-slate-300" size={48} />
                        )}
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 text-xs font-bold rounded-full text-slate-700 shadow-sm uppercase tracking-wide">
                          {p.operation || 'Venta'}
                        </div>
                     </div>
                     <div className="p-6">
                        <div className="text-2xl font-bold mb-2 tracking-tight" style={{ color: data.primaryColor }}>
                           ${Number(p.price || 0).toLocaleString()} MXN
                        </div>
                        <h3 className="font-semibold text-lg mb-3 text-slate-800 line-clamp-2 leading-tight min-h-[3rem]">{p.title}</h3>
                        <p className="text-sm text-slate-500 flex items-center gap-2 mb-6">
                           <MapPin size={16} className="shrink-0" /> <span className="truncate">{p.address || p.colonia || p.state || 'Ubicación no especificada'}</span>
                        </p>
                        <button onClick={() => { setSelectedProperty(p.id); window.scrollTo(0,0); }} className="w-full py-2.5 rounded-lg text-white font-semibold transition-all hover:opacity-90 hover:shadow-md flex items-center justify-center gap-2" style={{ backgroundColor: data.primaryColor }}>
                           Ver detalles
                        </button>
                     </div>
                  </div>
               ))}
             </div>
          )}
        </div>

        {/* DIRECTORIO */}
        {data.menus?.directory && data.content?.Inmobiliarias && (
           <div id="directorio" className="bg-white p-10 md:p-14 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-6">
              <h2 className="text-3xl font-bold" style={{ color: data.primaryColor }}>Directorio de Inmobiliarias</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
                 {data.content.Inmobiliarias}
              </p>
           </div>
        )}

        {/* NOSOTROS */}
        {data.menus?.about && data.content?.Nosotros && (
           <div id="nosotros" className="bg-white p-10 md:p-14 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-12 items-center">
              <div className="flex-1 space-y-6">
                 <h2 className="text-3xl font-bold" style={{ color: data.primaryColor }}>Sobre Nosotros</h2>
                 <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
                    {data.content.Nosotros}
                 </p>
              </div>
           </div>
        )}

        {/* OTROS */}
        {data.menus?.others && data.content?.Otros && (
           <div id="otros" className="bg-white p-10 md:p-14 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-6">
              <h2 className="text-3xl font-bold" style={{ color: data.primaryColor }}>Otros Servicios</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
                 {data.content.Otros}
              </p>
           </div>
        )}

        {/* CONTACTO */}
        {data.content?.Contacto && (
           <div id="contacto" className="bg-slate-900 text-white p-10 md:p-16 rounded-3xl flex justify-between items-center flex-wrap gap-8">
              <div className="space-y-4 max-w-xl">
                 <h2 className="text-3xl font-bold" style={{ color: data.primaryColor }}>Contáctanos</h2>
                 <p className="text-slate-300 leading-relaxed whitespace-pre-wrap text-lg">
                    {data.content.Contacto}
                 </p>
              </div>
              <button className="px-8 py-4 rounded-xl font-bold text-lg hover:opacity-90 transition-all shadow-xl" style={{ backgroundColor: data.primaryColor }}>
                 Enviar un Mensaje
              </button>
           </div>
        )}

        {/* PRIVACIDAD */}
        {data.content?.['Aviso de privacidad'] && (
           <div id="privacidad" className="bg-white/50 p-8 rounded-2xl border border-slate-200">
               <h3 className="text-xl font-bold text-slate-800 mb-4">Aviso de Privacidad</h3>
               <p className="text-slate-600 text-sm whitespace-pre-wrap">
                  {data.content['Aviso de privacidad']}
               </p>
           </div>
        )}

      </main>

      {/* FOOTER & SEO */}
      <footer className="bg-slate-900 pt-16 pb-8 border-t border-slate-800 text-slate-400">
         <div className="max-w-6xl mx-auto px-6 space-y-12">
            <div className="text-center space-y-4">
               <h3 className="text-2xl font-bold text-white mb-2">Síguenos</h3>
               <div className="flex flex-wrap justify-center gap-6 text-sm font-medium">
                  {data.seo?.facebook && <a href={data.seo.facebook} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Facebook</a>}
                  {data.seo?.instagram && <a href={data.seo.instagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Instagram</a>}
                  {data.seo?.tiktok && <a href={data.seo.tiktok} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">TikTok</a>}
                  {data.seo?.twitter && <a href={data.seo.twitter} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Twitter (X)</a>}
                  {data.seo?.youtube && <a href={data.seo.youtube} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">YouTube</a>}
                  {data.seo?.linkedin && <a href={data.seo.linkedin} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">LinkedIn</a>}
                  {data.seo?.pinterest && <a href={data.seo.pinterest} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Pinterest</a>}
               </div>
            </div>
            
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm border-t border-slate-800 pt-8">
               <p>© {new Date().getFullYear()} Mi Agencia. Todos los derechos reservados.</p>
               {data.content?.['Aviso de privacidad'] && (
                  <a href="#privacidad" className="hover:text-white transition-colors">Aviso de Privacidad</a>
               )}
            </div>
         </div>
      </footer>
    </div>
  );
}
