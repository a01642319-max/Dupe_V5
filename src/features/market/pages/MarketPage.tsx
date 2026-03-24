import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Building2, Filter, Share2, MessageSquare, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { ref, onValue } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

export default function MarketPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [opFilter, setOpFilter] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = onValue(ref(db, 'properties'), snap => {
      const data = snap.val() || {};
      const myTeamId = user.agencyId || user.uid;
      
      const exploreDocs = Object.entries(data)
        .map(([id, val]: any) => ({ id, ...val }))
        .filter((p: any) => (p.status === 'active' || p.status === 'available') && p.agencyId !== myTeamId && p.ownerId !== myTeamId)
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
        
      setProperties(exploreDocs);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const filtered = properties.filter(p => {
    if (opFilter && p.operation !== opFilter && p.type !== opFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      if (!p.title?.toLowerCase().includes(q) && !p.state?.toLowerCase().includes(q) && !p.sku?.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Bolsa Inmobiliaria</h2>
          <p className="text-muted-foreground">Comparte y encuentra propiedades con otros asesores en la red</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 bg-card p-5 rounded-xl border border-border shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por zona, tipo de propiedad o código..."
              className="w-full h-10 rounded-lg border border-input bg-background/50 px-3 py-2 pl-9 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
            />
          </div>
          <div className="flex gap-3">
             <select value={opFilter} onChange={e => setOpFilter(e.target.value)} className="h-10 rounded-lg border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors">
               <option value="">Tipo de Operación</option>
               <option value="Venta">Venta</option>
               <option value="Renta">Renta</option>
             </select>
             <button className="h-10 px-6 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
               Buscar
             </button>
             <button className="h-10 px-4 rounded-lg bg-muted/60 text-foreground text-sm font-medium hover:bg-muted border border-border transition-colors hidden sm:block">
               Búsqueda por clave
             </button>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <button className="inline-flex items-center justify-center rounded-lg border border-input bg-background hover:bg-muted h-9 px-4 gap-2 text-sm font-medium transition-colors">
              <Filter size={14} /> Filtros avanzados
            </button>
            <button className="inline-flex items-center justify-center rounded-lg text-primary hover:bg-primary/10 h-9 px-3 gap-2 text-sm font-medium transition-colors">
              Limpiar
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">Ordenar por:</span>
            <select className="h-9 rounded-lg border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary transition-colors cursor-pointer min-w-40">
              <option value="recent">Más recientes</option>
              <option value="price-asc">Precio: Menor a Mayor</option>
              <option value="price-desc">Precio: Mayor a Menor</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-2 fade-in duration-300">
        {loading ? (
           <div className="col-span-full py-20 flex justify-center"><Loader2 className="animate-spin text-muted-foreground" size={32} /></div>
        ) : filtered.length === 0 ? (
           <div className="col-span-full py-20 text-center text-muted-foreground">No se encontraron propiedades compartidas en la bolsa por el momento.</div>
        ) : filtered.map(item => (
          <Card key={item.id} onClick={() => navigate(`/properties/${item.id}`)} className="overflow-hidden hover:border-primary/50 transition-colors cursor-pointer group">
            <CardContent className="p-0 flex flex-col h-full">
               <div className="h-48 bg-muted relative overflow-hidden flex items-center justify-center">
                  {item.images?.[0] ? (
                     <img src={item.images[0].url || item.images[0]} className="w-full h-full object-cover" />
                  ) : (
                     <Building2 size={40} className="text-muted-foreground/30" />
                  )}
                  <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity z-10" />
                  <div className="absolute top-3 left-3 flex gap-2 z-20">
                    <span className="bg-background/90 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold rounded-md border border-border shadow-sm uppercase">
                      {item.type || 'Inmueble'}
                    </span>
                    <span className="bg-primary/90 text-primary-foreground backdrop-blur-sm px-2.5 py-1 text-xs font-semibold rounded-md shadow-sm">
                      Comisión: {item.commission || item.comision || 'N/A'}
                    </span>
                  </div>
               </div>
               <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xl font-bold mb-1 text-primary">${Number(item.price || 0).toLocaleString('es-MX')} MXN</div>
                  <h3 className="font-medium text-foreground text-lg truncate mb-2">{item.title}</h3>
                  <div className="flex items-center text-muted-foreground text-sm mb-4">
                    <MapPin size={14} className="mr-1 shrink-0" />
                    <span className="truncate">{item.location?.address || item.state || 'Ubicación no especificada'}</span>
                  </div>
                  
                  <div className="pt-4 mt-auto border-t border-border flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                        <Building2 size={14} className="text-muted-foreground" />
                      </div>
                      <div className="text-sm">
                         <p className="font-medium leading-none max-w-[120px] truncate">Agencia Asociada</p>
                         <p className="text-xs text-muted-foreground mt-1 max-w-[120px] truncate">{item.sku || item.id}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 -mr-2">
                      <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><MessageSquare size={16} /></button>
                      <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><Share2 size={16} /></button>
                    </div>
                  </div>
               </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
