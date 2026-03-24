import { useState, useEffect } from 'react';
import { 
  LayoutTemplate, FileText, Menu, Search, Settings, 
  Eye, Info, Copy, Check, Loader2 
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { useAuthStore } from '@/store/authStore';
import { ref, onValue, set, serverTimestamp } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';

export default function WebsiteConfigPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'design' | 'content' | 'menus' | 'seo' | 'config'>('design');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editingPage, setEditingPage] = useState<string | null>(null);

  const [settings, setSettings] = useState<any>({
    subdomain: '',
    theme: 'Violeta',
    primaryColor: '#7DB73E',
    backgroundType: 'Ninguno',
    menus: {
      directory: false,
      about: false,
      others: false
    },
    seo: {
      googleAnalytics: '',
      gtm: '',
      metaPixel: '',
      facebook: '',
      instagram: '',
      tiktok: '',
      twitter: '',
      youtube: '',
      linkedin: '',
      pinterest: ''
    }
  });

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = onValue(ref(db, `settings/${user.uid}/website`), snap => {
      const data = snap.val();
      if (data) {
        setSettings(data);
      } else {
        // Generate automatic subdomain on first load
        const autoSub = `a${user.uid.slice(0, 8).toLowerCase()}`;
        setSettings((s: any) => ({ ...s, subdomain: autoSub }));
      }
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const handleCopy = () => {
    const url = `${window.location.origin}/site-preview/${settings.subdomain || user?.uid}`;

    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      await set(ref(db, `settings/${user.uid}/website`), {
        ...settings,
        updatedAt: serverTimestamp()
      });
    } catch(e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const openPreview = () => {
    // Fake preview route to show functionality
    window.open(`/site-preview/${settings.subdomain || user?.uid}`, '_blank');
  };

  if (loading) {
    return <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" size={32} /></div>;
  }

  const websiteUrl = `${window.location.origin}/site-preview/${settings.subdomain || user?.uid}`;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10 max-w-5xl mx-auto">
      {/* Header section identical to screenshot */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-foreground">Página web</h2>
          <Info size={16} className="text-muted-foreground cursor-pointer" />
        </div>
        <div className="flex items-center gap-2 text-sm text-foreground">
          <span>Dirección de la página web:</span>
          <a href={websiteUrl} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">
            {websiteUrl}
          </a>
          <button onClick={handleCopy} className="text-muted-foreground hover:text-foreground transition-colors ml-1" title="Copiar URL">
            {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
          </button>
        </div>
      </div>

      <div className="flex space-x-1 border-b border-border overflow-x-auto pb-[1px] mt-2">
        <button onClick={() => setActiveTab('design')} className={`px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${activeTab === 'design' ? 'bg-[#7DB73E] text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
          <LayoutTemplate size={16} /> Diseño
        </button>
        <button onClick={() => setActiveTab('content')} className={`px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${activeTab === 'content' ? 'bg-[#7DB73E] text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
          <FileText size={16} /> Contenido
        </button>
        <button onClick={() => setActiveTab('menus')} className={`px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${activeTab === 'menus' ? 'bg-[#7DB73E] text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
          <Menu size={16} /> Menús
        </button>
        <button onClick={() => setActiveTab('seo')} className={`px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${activeTab === 'seo' ? 'bg-[#7DB73E] text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
          <Search size={16} /> SEO
        </button>
        <button onClick={() => setActiveTab('config')} className={`px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap rounded-t-lg ${activeTab === 'config' ? 'bg-[#7DB73E] text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
          <Settings size={16} /> Configuración
        </button>
      </div>

      <Card className="bg-[#242A38] border-[#313848] shadow-lg rounded-xl overflow-hidden mt-0">
        <CardContent className="p-0">
          {activeTab === 'design' && (
            <div className="flex flex-col">
              {/* Row 1 */}
              <div className="p-6 border-b border-[#313848] grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="text-xs text-muted-foreground font-medium mb-2 block">Tema</label>
                  <select 
                    value={settings.theme}
                    onChange={e => setSettings({...settings, theme: e.target.value})}
                    className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] transition-colors"
                  >
                    <option value="Violeta">Violeta</option>
                    <option value="Azul">Azul Clásico</option>
                    <option value="Oscuro">Modo Oscuro</option>
                    <option value="Minimalista">Minimalista Blanco</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-medium mb-2 block">Color principal</label>
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0 flex items-center">
                      <input 
                        type="color" 
                        value={settings.primaryColor}
                        onChange={e => setSettings({...settings, primaryColor: e.target.value})}
                        className="w-8 h-8 rounded-full border-2 border-white/20 p-0 cursor-pointer overflow-hidden color-picker-custom"
                        style={{ backgroundColor: settings.primaryColor }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-foreground/80 tracking-widest">{settings.primaryColor.toUpperCase()}</span>
                  </div>
                </div>
              </div>

              {/* Row 2 */}
              <div className="p-6">
                <div className="max-w-md">
                  <label className="text-xs text-muted-foreground font-medium mb-2 block">Tipo de fondo</label>
                  <select 
                    value={settings.backgroundType}
                    onChange={e => setSettings({...settings, backgroundType: e.target.value})}
                    className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] transition-colors mb-6"
                  >
                    <option value="Ninguno">Ninguno</option>
                    <option value="Imagen">Imagen de portada</option>
                    <option value="Video">Video de fondo</option>
                  </select>

                  <div className="flex items-center gap-3 bg-[#1e2330]/50 border-l-4 border-blue-500 py-3 px-4 rounded-r-md">
                    <span className="text-sm text-foreground font-medium">No se ha seleccionado un fondo para el sitio</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="p-6 space-y-6">
              <div className="border border-[#313848] rounded-xl overflow-hidden text-sm">
                <table className="w-full text-left">
                  <thead className="bg-[#1e2330] text-muted-foreground border-b border-[#313848] text-xs">
                    <tr><th className="font-semibold p-4 uppercase tracking-wider">Página</th><th className="font-semibold p-4 uppercase tracking-wider">Acciones</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#313848]">
                    {['Inicio', 'Contacto', 'Aviso de privacidad', 'Inmobiliarias', 'Nosotros', 'Otros'].map(page => (
                      <tr key={page} className="bg-[#242A38] hover:bg-[#1e2330]/50 transition-colors">
                        <td className="p-4 text-foreground/90 font-medium">{page}</td>
                        <td className="p-4 flex gap-3">
                           <button onClick={() => setEditingPage(page)} className="px-5 py-1.5 text-sm font-semibold bg-[#7DB73E] text-white rounded-md hover:bg-[#6CA335] transition-colors shadow-sm">Editar</button>
                           <button onClick={() => setSettings({...settings, content: {...(settings.content || {}), [page]: ''}})} className="px-4 py-1.5 text-sm font-semibold border border-orange-400 text-orange-400 hover:bg-orange-400/10 rounded-md transition-colors">Reestablecer</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {editingPage && (
                 <div className="border border-[#313848] rounded-xl bg-[#1e2330]/30 p-6 animate-in fade-in slide-in-from-top-4">
                    <div className="flex justify-between items-center mb-4">
                       <h3 className="font-bold text-foreground text-lg">Editando: {editingPage}</h3>
                       <button onClick={() => setEditingPage(null)} className="text-muted-foreground hover:text-foreground text-xl leading-none">&times;</button>
                    </div>
                    <textarea 
                      value={settings.content?.[editingPage] || ''}
                      onChange={e => setSettings({...settings, content: {...(settings.content || {}), [editingPage]: e.target.value}})}
                      className="w-full h-40 bg-[#1e2330] border border-[#313848] rounded-md p-4 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] resize-none"
                      placeholder={`Escribe aquí el contenido para la página de ${editingPage}...`}
                    />
                    <div className="flex justify-end mt-4">
                       <button onClick={() => setEditingPage(null)} className="px-5 py-2 text-sm font-semibold bg-[#7DB73E] text-white rounded-md hover:bg-[#6CA335] transition-colors shadow-sm">Listo</button>
                    </div>
                 </div>
              )}
            </div>
          )}

          {activeTab === 'menus' && (
            <div className="p-6">
              <div className="border border-[#313848] rounded-xl bg-[#1e2330]/30 p-6 space-y-6">
                 {[
                   { id: 'directory', label: 'Mostrar página Directorio' },
                   { id: 'about', label: 'Mostrar página Nosotros' },
                   { id: 'others', label: 'Mostrar página Otros' }
                 ].map(menu => (
                    <div key={menu.id} className="flex items-center gap-3">
                      <div 
                        onClick={() => setSettings({...settings, menus: {...(settings.menus || {}), [menu.id]: !settings.menus?.[menu.id]}})}
                        className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${settings.menus?.[menu.id] ? 'bg-[#7DB73E]' : 'bg-[#313848]'}`}
                      >
                         <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${settings.menus?.[menu.id] ? 'translate-x-4' : ''}`}></div>
                      </div>
                      <span className="text-sm font-medium text-muted-foreground">{menu.label}</span>
                    </div>
                 ))}
              </div>
            </div>
          )}

          {activeTab === 'seo' && (
            <div className="p-6 space-y-8">
              <div className="border border-[#313848] rounded-xl overflow-hidden">
                 <div className="bg-[#1e2330] p-4 border-b border-[#313848] font-semibold text-foreground">
                    Seguimiento y analíticas
                 </div>
                 <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#242A38]">
                    {[
                      { id: 'googleAnalytics', label: 'Google Analytics' },
                      { id: 'gtm', label: 'Google Tag Manager' },
                      { id: 'metaPixel', label: 'Píxel de Meta (Facebook)' }
                    ].map(field => (
                      <div key={field.id}>
                        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{field.label}</label>
                        <input 
                          type="text" 
                          placeholder="Clave"
                          value={settings.seo?.[field.id] || ''}
                          onChange={e => setSettings({...settings, seo: {...(settings.seo || {}), [field.id]: e.target.value}})}
                          className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] transition-colors mb-2"
                        />
                        <a href="#" className="text-xs text-blue-400 hover:underline">Ir a la documentación</a>
                      </div>
                    ))}
                 </div>
              </div>

              <div className="border border-[#313848] rounded-xl overflow-hidden">
                 <div className="bg-[#1e2330] p-4 border-b border-[#313848] font-semibold text-foreground">
                    Enlaces de redes sociales
                 </div>
                 <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#242A38]">
                    {[
                      { id: 'facebook', label: 'Página de Facebook' },
                      { id: 'instagram', label: 'Página de Instagram' },
                      { id: 'tiktok', label: 'Página de Tiktok' },
                      { id: 'twitter', label: 'Página de Twitter (X)' },
                      { id: 'youtube', label: 'Página de Youtube' },
                      { id: 'linkedin', label: 'Página de LinkedIn' },
                      { id: 'pinterest', label: 'Página de Pinterest' },
                    ].map(network => (
                      <div key={network.id}>
                        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{network.label}</label>
                        <input 
                          type="text" 
                          placeholder="enlace de la página"
                          value={settings.seo?.[network.id] || ''}
                          onChange={e => setSettings({...settings, seo: {...(settings.seo || {}), [network.id]: e.target.value}})}
                          className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] transition-colors"
                        />
                      </div>
                    ))}
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'config' && (
            <div className="p-6 space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-2">Propiedades en mi sitio</label>
                    <select 
                      value={settings.config?.siteProps || 'Mías y de mis colaboradores'}
                      onChange={e => setSettings({...settings, config: {...(settings.config || {}), siteProps: e.target.value}})}
                      className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E]"
                    >
                      <option>Mías y de mis colaboradores</option>
                      <option>Solo mías</option>
                    </select>
                 </div>
                 <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-2">Propiedades en mi carrusel</label>
                    <select 
                      value={settings.config?.carouselProps || 'Mías y de mis colaboradores'}
                      onChange={e => setSettings({...settings, config: {...(settings.config || {}), carouselProps: e.target.value}})}
                      className="w-full h-10 bg-[#1e2330] border border-[#313848] rounded-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E]"
                    >
                      <option>Mías y de mis colaboradores</option>
                      <option>Solo mías</option>
                    </select>
                 </div>
               </div>

               <div className="border border-[#313848] rounded-xl bg-[#1e2330]/30 p-6 space-y-6">
                  <div className="flex items-center gap-3">
                      <div 
                        onClick={() => setSettings({...settings, config: {...(settings.config || {}), showContactInfo: !settings.config?.showContactInfo}})}
                        className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${settings.config?.showContactInfo !== false ? 'bg-[#7DB73E]' : 'bg-[#313848]'}`}
                      >
                         <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${settings.config?.showContactInfo !== false ? 'translate-x-4' : ''}`}></div>
                      </div>
                      <span className="text-sm font-medium text-foreground">Mostrar mi información de contacto en propiedades de mi red</span>
                  </div>
                  <div className="flex items-center gap-3">
                      <div 
                        onClick={() => setSettings({...settings, config: {...(settings.config || {}), customDomain: !settings.config?.customDomain}})}
                        className={`w-10 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${settings.config?.customDomain ? 'bg-[#7DB73E]' : 'bg-[#313848]'}`}
                      >
                         <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform ${settings.config?.customDomain ? 'translate-x-4' : ''}`}></div>
                      </div>
                      <span className="text-sm font-medium text-muted-foreground">Usar mi dominio</span>
                  </div>

                  <div className="pt-4 mt-2">
                     <label className="text-sm font-semibold text-muted-foreground block mb-2">Subdominio</label>
                     <div className="flex max-w-xl">
                        <input 
                          type="text" 
                          value={settings.subdomain || ''}
                          onChange={e => setSettings({...settings, subdomain: e.target.value})}
                          className="flex-1 h-10 bg-[#1e2330] border border-[#313848] rounded-l-md px-3 text-sm text-foreground focus:outline-none focus:border-[#7DB73E] transition-colors"
                        />
                        <div className="h-10 px-4 bg-[#242A38] border border-l-0 border-[#313848] rounded-r-md flex items-center text-sm text-muted-foreground font-medium">
                           .nocnok.com
                        </div>
                     </div>
                     <div className="mt-4 flex items-center gap-2 text-sm text-foreground">
                        <span className="font-bold">Url:</span>
                        <a href={websiteUrl} target="_blank" className="text-blue-400 hover:underline">{websiteUrl}</a>
                        <Copy size={14} className="text-muted-foreground cursor-pointer" onClick={handleCopy} />
                     </div>
                  </div>
               </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="p-4 border-t border-[#313848] flex justify-end gap-3 bg-[#1e2330]/30">
            <button 
              onClick={openPreview}
              className="px-5 py-2 text-sm font-medium border border-border text-foreground rounded-md hover:bg-muted/50 transition-colors mr-auto flex items-center gap-2"
            >
              <Eye size={16} /> Preview / Ver Sitio
            </button>
            <button 
              onClick={() => setSettings((s: any) => ({...s, primaryColor: '#7DB73E', theme: 'Violeta', backgroundType: 'Ninguno'}))}
              className="px-5 py-2 text-sm font-medium border border-[#475266] text-[#9ba6ba] rounded-md hover:bg-[#313848] transition-colors"
            >
              Reestablecer
            </button>
            <button 
              onClick={handleSave} disabled={saving}
              className="px-6 py-2 text-sm font-bold bg-[#7DB73E] text-white rounded-md hover:bg-[#6CA335] transition-colors shadow-lg flex items-center gap-2"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : null}
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </CardContent>
      </Card>

      <style>{`
        .color-picker-custom::-webkit-color-swatch-wrapper {
          padding: 0;
        }
        .color-picker-custom::-webkit-color-swatch {
          border: none;
          border-radius: 50%;
        }
        .color-picker-custom {
          -webkit-appearance: none;
          border-radius: 50%;
        }
      `}</style>
    </div>
  );
}
