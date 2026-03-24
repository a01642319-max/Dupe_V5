import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ref, get } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { Building2, MapPin, Loader2 } from 'lucide-react';

export default function SitePreviewPage() {
  const { subdomain } = useParams();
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
               <a href="#" className="hover:text-white/80 transition-colors">Inicio</a>
               <a href="#" className="hover:text-white/80 transition-colors">Propiedades ({properties.length})</a>
               {data.menus?.directory && <a href="#" className="hover:text-white/80 transition-colors">Directorio</a>}
               {data.menus?.about && <a href="#" className="hover:text-white/80 transition-colors">Nosotros</a>}
               <a href="#" className="hover:text-white/80 transition-colors">Contacto</a>
            </nav>
         </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-24">
        
        {/* INICIO */}
        {data.content?.Inicio && (
           <div className="text-center max-w-3xl mx-auto space-y-6 pt-10">
              <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight" style={{ color: data.primaryColor }}>Bienvenidos a nuestra Inmobiliaria</h2>
              <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto whitespace-pre-wrap">
                 {data.content.Inicio}
              </p>
           </div>
        )}

        {/* PROPERTIES */}
        <div>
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
                        <button className="w-full py-2.5 rounded-lg text-white font-semibold transition-all hover:opacity-90 hover:shadow-md flex items-center justify-center gap-2" style={{ backgroundColor: data.primaryColor }}>
                           Ver detalles
                        </button>
                     </div>
                  </div>
               ))}
             </div>
          )}
        </div>

        {/* NOSOTROS */}
        {data.menus?.about && data.content?.Nosotros && (
           <div className="bg-white p-10 md:p-14 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-12 items-center">
              <div className="flex-1 space-y-6">
                 <h2 className="text-3xl font-bold" style={{ color: data.primaryColor }}>Sobre Nosotros</h2>
                 <p className="text-slate-600 leading-relaxed whitespace-pre-wrap text-lg">
                    {data.content.Nosotros}
                 </p>
              </div>
           </div>
        )}

        {/* CONTACTO */}
        {data.content?.Contacto && (
           <div className="bg-slate-900 text-white p-10 md:p-16 rounded-3xl flex justify-between items-center flex-wrap gap-8">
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

      </main>
    </div>
  );
}
