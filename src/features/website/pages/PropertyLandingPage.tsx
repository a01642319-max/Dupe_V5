import { useEffect, useState } from 'react';
import { ref, get } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { MapPin, Building2, Droplets, BedDouble, Ruler, Phone, Loader2, Check } from 'lucide-react';

export default function PropertyLandingPage({ subdomain }: { subdomain: string }) {
  const [property, setProperty] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchProperty() {
      try {
        const propsSnap = await get(ref(db, 'properties'));
        let foundProp = null;
        
        if (propsSnap.exists()) {
          const props = propsSnap.val();
          for (const [key, p] of Object.entries<any>(props)) {
             if (p.subdomain === subdomain && p.webEnabled === true) {
                foundProp = { id: key, ...p };
                break;
             }
          }
        }
        
        if (!foundProp) {
          setError(true);
          setLoading(false);
          return;
        }
        
        // Also fetch agency website settings to theme it if available
        let foundSettings = { primaryColor: '#7DB73E', theme: 'Violeta' };
        if (foundProp.ownerId || foundProp.agencyId) {
           const targetUid = foundProp.agencyId || foundProp.ownerId;
           const setSnap = await get(ref(db, `settings/${targetUid}/website`));
           if (setSnap.exists()) {
              foundSettings = { ...foundSettings, ...setSnap.val() };
           }
        }
        
        setProperty(foundProp);
        setSettings(foundSettings);
      } catch (e) {
        console.error(e);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    
    fetchProperty();
  }, [subdomain]);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="animate-spin text-slate-400" size={40} /></div>;
  if (error || !property) return <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 font-medium text-xl"><Building2 size={64} className="mb-4 opacity-30" /> Propiedad no encontrada o no disponible.</div>;

  const color = settings.primaryColor || '#7DB73E';

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* HEADER */}
      <header className="py-4 px-6 bg-white border-b sticky top-0 md:relative z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
           <div className="font-bold text-2xl tracking-tight flex items-center gap-2" style={{ color }}>
              <Building2 size={24} /> <span>{property.venta ? 'En Venta' : property.renta ? 'En Renta' : 'Propiedad'}</span>
           </div>
           <div className="text-sm font-medium text-slate-500">
              Ref: {property.sku || property.id}
           </div>
        </div>
      </header>
      
      {/* HERO GALLERY */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[60vh] min-h-[400px]">
           <div className="h-full bg-slate-200 rounded-l-2xl overflow-hidden relative">
              {property.images?.[0] ? <img src={property.images[0].url || property.images[0]} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-400"><Building2 size={64} /></div>}
           </div>
           <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-4 h-full">
              {[1, 2, 3, 4].map(idx => (
                 <div key={idx} className={`bg-slate-200 overflow-hidden ${idx === 2 ? 'rounded-tr-2xl' : ''} ${idx === 4 ? 'rounded-br-2xl' : ''}`}>
                    {property.images?.[idx] ? <img src={property.images[idx].url || property.images[idx]} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-100"><Building2 size={32} /></div>}
                 </div>
              ))}
           </div>
        </div>
      </div>
      
      {/* CONTENT */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-20">
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            
            <div className="lg:col-span-2 space-y-10">
               <div>
                  <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-4 leading-tight">{property.title}</h1>
                  <p className="text-lg text-slate-600 flex items-center gap-2 mb-6">
                     <MapPin className="shrink-0" size={20} /> {property.address}, {property.colonia}, {property.municipio}, {property.state}
                  </p>
                  
                  <div className="flex flex-wrap gap-4 py-6 border-y border-slate-200">
                     {property.bedrooms > 0 && (
                        <div className="flex items-center gap-3 pr-6 sm:border-r border-slate-200">
                           <BedDouble className="text-slate-400" size={24} />
                           <div><div className="font-bold text-xl">{property.bedrooms}</div><div className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Recámaras</div></div>
                        </div>
                     )}
                     {property.bathrooms > 0 && (
                        <div className="flex items-center gap-3 pr-6 sm:border-r border-slate-200">
                           <Droplets className="text-slate-400" size={24} />
                           <div><div className="font-bold text-xl">{property.bathrooms}</div><div className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Baños</div></div>
                        </div>
                     )}
                     {property.area > 0 && (
                        <div className="flex items-center gap-3">
                           <Ruler className="text-slate-400" size={24} />
                           <div><div className="font-bold text-xl">{property.area} m²</div><div className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Construcción</div></div>
                        </div>
                     )}
                  </div>
               </div>

               <div>
                 <h2 className="text-2xl font-bold mb-4">Acerca de la propiedad</h2>
                 <div className="prose prose-slate max-w-none text-slate-600 whitespace-pre-wrap leading-relaxed">
                   {property.description || 'Sin descripción disponible.'}
                 </div>
               </div>

               {property.features?.length > 0 && (
                  <div>
                    <h2 className="text-2xl font-bold mb-4">Características y Amenidades</h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                      {property.features.map((f: string, i: number) => (
                         <li key={i} className="flex items-center gap-2 text-slate-700">
                           <Check size={18} style={{ color }} /> {f}
                         </li>
                      ))}
                    </ul>
                  </div>
               )}
            </div>
            
            {/* FLOATING CONTACT CARD */}
            <div>
               <div className="bg-white p-6 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-slate-100 sticky top-24">
                  <div className="text-3xl font-extrabold mb-6" style={{ color }}>
                     ${Number(property.price || 0).toLocaleString()} <span className="text-xl text-slate-500 font-medium tracking-normal">MXN</span>
                  </div>
                  
                  <div className="bg-slate-50 p-4 rounded-xl mb-6">
                     <p className="font-semibold text-slate-900 mb-1">¿Te interesa esta propiedad?</p>
                     <p className="text-sm text-slate-600 mb-4">Déjanos tus datos y nos pondremos en contacto contigo lo antes posible.</p>
                     
                     <form className="space-y-3" onSubmit={e => e.preventDefault()}>
                        <input className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Tu nombre completo" required />
                        <input type="email" className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Correo electrónico" required />
                        <input type="tel" className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Teléfono" required />
                        <textarea className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow min-h-[80px]" style={{ '--tw-ring-color': color } as any} placeholder="Mensaje... (Opcional)" />
                        <button className="w-full py-3 rounded-lg text-white font-bold hover:shadow-lg transition-all" style={{ backgroundColor: color }}>
                           Solicitar Información
                        </button>
                     </form>
                  </div>
                  
                  <div className="flex items-center justify-center gap-2 text-sm font-medium text-slate-500 bg-slate-100/50 py-3 rounded-xl cursor-not-allowed">
                     <Phone size={16} /> Contactar directo
                  </div>
               </div>
            </div>
            
         </div>
      </div>
    </div>
  );
}
