import { Globe, RefreshCw } from 'lucide-react';

const mockPortals = [
  { id: '1', name: 'Nocnok Inmuebles', status: 'connected', type: 'Gratuito', logo: 'NC', color: 'bg-[#183a68] text-white' },
  { id: '2', name: 'Propiedades.com', status: 'connected', type: 'De paga', logo: 'PR', color: 'bg-[#0f46a3] text-white' },
  { id: '3', name: 'Inmuebles24', status: 'disconnected', type: 'De paga', logo: 'I24', color: 'bg-[#00b074] text-white', hasPromo: true },
  { id: '4', name: 'Mercado Libre', status: 'disconnected', type: 'De paga', logo: 'ML', color: 'bg-[#ffe600] text-blue-900', hasPromo: false },
];

export default function IntegrationsPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Portales Inmobiliarios</h2>
          <p className="text-muted-foreground mt-1">Sincroniza tus propiedades automáticamente con los portales</p>
        </div>
        <button className="inline-flex items-center justify-center rounded-md text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 gap-2 transition-colors shadow-sm">
          <RefreshCw size={16} />
          <span>Sincronizar Todo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-2 fade-in duration-300 pt-2">
        {mockPortals.map(portal => (
          <div key={portal.id} className="flex items-center justify-between p-6 bg-card border border-border rounded-2xl hover:border-primary/50 transition-all shadow-sm">
            <div className="flex items-center gap-5">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-black shrink-0 shadow-sm ${portal.color}`}>
                {portal.logo}
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <h3 className="text-lg font-bold text-foreground line-clamp-1">
                  {portal.name}
                </h3>
                <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md ${portal.type === 'Gratuito' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'}`}>
                  {portal.type}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
               {portal.status === 'connected' ? (
                 <div className="flex items-center gap-3">
                   <span className="text-sm font-bold text-foreground">Sí</span>
                   <label className="relative inline-flex items-center cursor-pointer shrink-0">
                     <input type="checkbox" className="sr-only peer" defaultChecked={true} />
                     <div className="w-12 h-6 bg-muted rounded-full peer peer-checked:after:translate-x-6 after:content-[''] after:absolute after:top-1 after:left-[4px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 border border-border shadow-inner focus:outline-none"></div>
                   </label>
                 </div>
               ) : (
                 <div className="flex flex-col sm:flex-row items-center gap-2">
                   <button className="text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-white transition-colors px-4 py-2 rounded-lg shadow-sm w-full sm:w-auto text-center">
                     Conectar
                   </button>
                   {portal.hasPromo && (
                     <button className="text-sm font-bold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors px-4 py-2 rounded-lg w-full sm:w-auto text-center">
                       Promociones
                     </button>
                   )}
                 </div>
               )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="rounded-2xl border border-border bg-card p-8 text-center mt-10 max-w-3xl mx-auto shadow-sm">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4">
          <Globe size={32} />
        </div>
        <h3 className="text-xl font-bold mb-2">¿Falta algún portal en tu región?</h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto text-sm">Constantemente agregamos nuevas integraciones. Si utilizas un portal que no está en la lista, háznoslo saber.</p>
        <button className="inline-flex items-center justify-center rounded-md border border-input text-sm font-medium bg-background hover:bg-muted h-10 px-4 py-2 transition-colors">
          Solicitar Integración
        </button>
      </div>
    </div>
  );
}
