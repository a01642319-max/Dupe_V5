import { useEffect, useState } from 'react';
import { ref, get, push, serverTimestamp, query, orderByChild, equalTo } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { MapPin, Building2, Droplets, BedDouble, Ruler, Phone, Loader2, Check } from 'lucide-react';

export default function PropertyLandingPage({ subdomain, propertyId }: { subdomain?: string, propertyId?: string }) {
  const [property, setProperty] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [agent, setAgent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const [leadForm, setLeadForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [leadStatus, setLeadStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');

  useEffect(() => {
    async function fetchProperty() {
      try {
        let foundProp = null;
        
        if (propertyId) {
           const pSnap = await get(ref(db, `properties/${propertyId}`));
           if (pSnap.exists()) {
              foundProp = { id: propertyId, ...pSnap.val() };
           }
        } else if (subdomain) {
           const propsSnap = await get(ref(db, 'properties'));
           if (propsSnap.exists()) {
             const props = propsSnap.val();
             for (const [key, p] of Object.entries<any>(props)) {
                if (p.subdomain === subdomain && p.webEnabled === true) {
                   foundProp = { id: key, ...p };
                   break;
                }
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
        let foundAgent = null;
        if (foundProp.ownerId || foundProp.agencyId) {
           const targetUid = foundProp.agencyId || foundProp.ownerId;
           const setSnap = await get(ref(db, `settings/${targetUid}/website`));
           if (setSnap.exists()) {
              foundSettings = { ...foundSettings, ...setSnap.val() };
           }
           const userSnap = await get(ref(db, `users/${targetUid}`));
           if (userSnap.exists()) {
              foundAgent = userSnap.val();
           }
        }
        
        setProperty(foundProp);
        setSettings(foundSettings);
        setAgent(foundAgent);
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

                  {agent && (
                     <div className="mb-6 flex items-center gap-4 pb-6 border-b border-slate-100">
                        {agent.photoURL ? (
                           <img src={agent.photoURL} alt={agent.displayName || 'Agente'} className="w-14 h-14 rounded-full object-cover shadow-sm bg-slate-100" />
                        ) : (
                           <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-xl uppercase shadow-sm">
                              {(agent.displayName || 'A')[0]}
                           </div>
                        )}
                        <div>
                           <p className="font-bold text-slate-900">{agent.displayName || 'Agente Inmobiliario'}</p>
                           {agent.phone && <p className="text-sm text-slate-500 font-medium">{agent.phone}</p>}
                           {agent.email && <p className="text-xs text-slate-400 mt-0.5">{agent.email}</p>}
                        </div>
                     </div>
                  )}
                  
                  <div className="bg-slate-50 p-4 rounded-xl mb-6">
                     <p className="font-semibold text-slate-900 mb-1">¿Te interesa esta propiedad?</p>
                     <p className="text-sm text-slate-600 mb-4">Déjanos tus datos y nos pondremos en contacto contigo lo antes posible.</p>
                     
                     {leadStatus === 'success' ? (
                       <div className="bg-emerald-50 text-emerald-600 p-4 rounded-lg flex flex-col items-center gap-2 text-center border border-emerald-100">
                          <Check size={32} />
                          <p className="font-bold text-sm">¡Mensaje enviado con éxito!</p>
                          <p className="text-xs">El agente se pondrá en contacto pronto.</p>
                       </div>
                     ) : (
                       <form className="space-y-3" onSubmit={async (e) => {
                          e.preventDefault();
                          setLeadStatus('saving');
                          try {
                            const targetUid = property.agencyId || property.ownerId;
                            await push(ref(db, 'leads'), {
                              type: 'real-estate',
                              ownerId: targetUid,
                              name: leadForm.name,
                              email: leadForm.email,
                              phone: leadForm.phone,
                              note: leadForm.message,
                              propertyInterest: property.title,
                              price: property.price || 0,
                              currency: property.currency || 'MXN',
                              propertyType: property.propertyType || 'Casa',
                              operationType: property.operation || 'Venta',
                              stage: 'Nuevo',
                              createdAt: serverTimestamp()
                            });

                            // Notificaciones
                            if (targetUid) {
                              const notifPayload = {
                                title: 'Nuevo interesado',
                                desc: `${leadForm.name} está interesado en ${property.title}`,
                                icon: 'UserPlus',
                                color: 'bg-green-500/10 text-green-500',
                                unread: true,
                                createdAt: serverTimestamp(),
                                link: '/leads'
                              };
                              
                              // Notificar al dueño de la agencia / dueño de la propiedad
                              await push(ref(db, `notifications/${targetUid}`), notifPayload);
                              
                              // Notificar a los empleados de esa agencia
                              const agentsQuery = query(ref(db, 'users'), orderByChild('agencyId'), equalTo(targetUid));
                              const agentsSnap = await get(agentsQuery);
                              if (agentsSnap.exists()) {
                                const promises: any[] = [];
                                agentsSnap.forEach((childSnap) => {
                                  if (childSnap.key !== targetUid) { // Evitar notificar doble al dueño si por alguna razón tiene su agencyId igual a su propio uid
                                    promises.push(push(ref(db, `notifications/${childSnap.key}`), notifPayload));
                                  }
                                });
                                await Promise.all(promises);
                              }
                            }

                            setLeadStatus('success');
                            setLeadForm({ name: '', email: '', phone: '', message: '' });
                          } catch (err) {
                            console.error(err);
                            setLeadStatus('error');
                          }
                       }}>
                          <input required value={leadForm.name} onChange={e => setLeadForm({...leadForm, name: e.target.value})} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Tu nombre completo" />
                          <input required type="email" value={leadForm.email} onChange={e => setLeadForm({...leadForm, email: e.target.value})} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Correo electrónico" />
                          <input required type="tel" value={leadForm.phone} onChange={e => setLeadForm({...leadForm, phone: e.target.value})} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow" style={{ '--tw-ring-color': color } as any} placeholder="Teléfono" />
                          <textarea value={leadForm.message} onChange={e => setLeadForm({...leadForm, message: e.target.value})} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50 transition-shadow min-h-[80px]" style={{ '--tw-ring-color': color } as any} placeholder="Mensaje... (Opcional)" />
                          {leadStatus === 'error' && <p className="text-red-500 text-xs text-center font-medium">Hubo un error al enviar tus datos.</p>}
                          <button disabled={leadStatus === 'saving'} className="w-full py-3 rounded-lg text-white font-bold hover:shadow-lg transition-all disabled:opacity-50 flex justify-center items-center" style={{ backgroundColor: color }}>
                             {leadStatus === 'saving' ? <Loader2 className="animate-spin" size={20} /> : 'Solicitar Información'}
                          </button>
                       </form>
                     )}
                  </div>
                  
                  {agent?.phone ? (
                     <a href={`https://wa.me/${agent.phone.replace(/\D/g, '')}?text=Hola, estoy interesado en ${property.title}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 text-sm font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 py-3 rounded-xl transition-colors">
                        <Phone size={16} /> Contactar directo por WhatsApp
                     </a>
                  ) : (
                     <div className="flex flex-col items-center justify-center gap-1 text-sm text-slate-500 bg-slate-100/80 py-3 rounded-xl border border-slate-200 cursor-not-allowed">
                        <span className="flex items-center gap-2 font-medium opacity-50"><Phone size={16} /> Contactar directo</span>
                        <span className="text-xs font-medium text-amber-600 mt-1 text-center leading-tight">Sin contacto directo por WhatsApp.<br/>Usa el formulario de arriba.</span>
                     </div>
                  )}
               </div>
            </div>
          </div>
      </div>
      
      {/* FOOTER & SEO */}
      {settings && (
        <footer className="bg-slate-900 pt-16 pb-8 border-t border-slate-800 text-slate-400">
           <div className="max-w-6xl mx-auto px-6 space-y-12">
              <div className="text-center space-y-4">
                 <h3 className="text-2xl font-bold text-white mb-2">Síguenos</h3>
                 <div className="flex flex-wrap justify-center gap-6 text-sm font-medium">
                    {settings.seo?.facebook && <a href={settings.seo.facebook} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Facebook</a>}
                    {settings.seo?.instagram && <a href={settings.seo.instagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Instagram</a>}
                    {settings.seo?.tiktok && <a href={settings.seo.tiktok} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">TikTok</a>}
                    {settings.seo?.twitter && <a href={settings.seo.twitter} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Twitter (X)</a>}
                    {settings.seo?.youtube && <a href={settings.seo.youtube} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">YouTube</a>}
                    {settings.seo?.linkedin && <a href={settings.seo.linkedin} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">LinkedIn</a>}
                    {settings.seo?.pinterest && <a href={settings.seo.pinterest} target="_blank" rel="noreferrer" className="hover:text-white transition-colors py-2 px-4 rounded-full bg-slate-800 hover:bg-slate-700">Pinterest</a>}
                 </div>
              </div>
              
              <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm border-t border-slate-800 pt-8">
                 <p>© {new Date().getFullYear()} {settings.content?.Inicio ? 'Mi Agencia' : 'Inmobiliaria'}. Todos los derechos reservados.</p>
                 {settings.content?.['Aviso de privacidad'] && (
                    <a href="#" className="hover:text-white transition-colors">Aviso de Privacidad</a>
                 )}
              </div>
           </div>
        </footer>
      )}
    </div>
  );
}
