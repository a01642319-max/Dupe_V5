import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, Plus, ArrowUpDown, Grid, List as ListIcon,
  MapPin, Eye, Pencil, Trash2, XCircle, Check, ChevronDown,
  Building2, Loader2, Download
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import {
  ref, onValue, remove
} from 'firebase/database';

// ──────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────
type SortOption = 'newest' | 'oldest' | 'nameAsc' | 'nameDesc';

const STATUS_MAP: Record<string, string> = {
  available: 'Disponible', reserved: 'Reservada', sold: 'Vendida',
  active: 'Publicada', inactive: 'No publicada',
};
const TYPE_MAP: Record<string, string> = {
  house: 'Casa', apartment: 'Departamento', commercial: 'Local Comercial', land: 'Terreno',
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Más recientes' },
  { value: 'oldest', label: 'Más antiguas' },
  { value: 'nameAsc', label: 'A–Z' },
  { value: 'nameDesc', label: 'Z–A' },
];

const OPERACION_OPTIONS = ['Venta', 'Renta', 'Alojamiento', 'Remate'];
const TIPO_OPTIONS = ['Casa', 'Departamento', 'Local Comercial', 'Terreno'];
const STATUS_OPTIONS = ['Disponible', 'Reservada', 'Vendida', 'Publicada', 'No publicada'];

// ──────────────────────────────────────────────
// Status badge
// ──────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const label = STATUS_MAP[status] || status;
  const colors: Record<string, string> = {
    'Disponible': 'bg-emerald-500/10 text-emerald-500',
    'Publicada': 'bg-emerald-500/10 text-emerald-500',
    'Reservada': 'bg-orange-500/10 text-orange-500',
    'Vendida': 'bg-blue-500/10 text-blue-500',
    'No publicada': 'bg-muted text-muted-foreground',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors[label] || 'bg-muted text-muted-foreground'}`}>
      {label}
    </span>
  );
}

// ──────────────────────────────────────────────
// Delete confirmation
// ──────────────────────────────────────────────
function DeleteModal({ open, name, onClose, onConfirm, loading }: {
  open: boolean; name: string; onClose: () => void; onConfirm: () => void; loading: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl p-6 text-center animate-in zoom-in-95 duration-200">
        <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
          <Trash2 size={22} className="text-destructive" />
        </div>
        <h3 className="font-bold text-base mb-1">¿Eliminar propiedad?</h3>
        <p className="text-sm text-muted-foreground mb-6">Se eliminará <strong>{name}</strong> permanentemente.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 rounded-xl border border-border text-sm font-medium hover:bg-muted">Cancelar</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Main page
// ──────────────────────────────────────────────
export default function PropertiesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isFavoritesView = searchParams.get('filter') === 'favorites';
  const { user } = useAuthStore();

  const [properties, setProperties] = useState<any[]>([]);
  const [userFavorites, setUserFavorites] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Search / sort / filter
  const [searchTerm, setSearchTerm] = useState('');
  const [searchByKey, setSearchByKey] = useState(false);
  const [sort, setSort] = useState<SortOption>('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [filters, setFilters] = useState({ status: '', tipo: '', operacion: '' });
  const sortRef = useRef<HTMLDivElement>(null);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Firestore subscription
  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);

    // Get favorites
    const favRef = ref(db, `users/${user.uid}/favorites`);
    const unsubFav = onValue(favRef, snap => {
      setUserFavorites(snap.val() || {});
    });

    const unsubProps = onValue(ref(db, 'properties'), snap => {
      const data = snap.val() || {};
      const myTeamId = user.agencyId || user.uid;
      const favs = userFavorites; // Closure might be stale, but we depend on it in the next render cycle correctly when state updates
      
      const docs = Object.entries(data)
        .map(([id, val]: any) => ({ id, ...val }))
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
        
      setProperties(docs);
      setLoading(false);
    }, err => { console.warn(err); setLoading(false); });
    
    return () => {
      unsubFav();
      unsubProps();
    };
  }, [user?.uid]);

  const handleDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleteLoading(true);
    try { await remove(ref(db, `properties/${deleteTarget.id}`)); setDeleteTarget(null); }
    finally { setDeleteLoading(false); }
  };

  const hasFilters = filters.status || filters.tipo || filters.operacion;

  const processed = properties
    .filter(p => {
      const myTeamId = user?.agencyId || user?.uid;
      const isMine = p.agencyId === myTeamId || p.ownerId === myTeamId;
      const isFav = !!userFavorites[p.id];

      if (isFavoritesView) {
        if (!isFav) return false;
      } else {
        if (!isMine) return false;
      }

      if (filters.status) {
        const statusLabel = STATUS_MAP[p.status] || p.status;
        if (statusLabel !== filters.status) return false;
      }
      if (filters.tipo) {
        const tipoLabel = TYPE_MAP[p.type] || p.type;
        if (tipoLabel !== filters.tipo) return false;
      }
      if (filters.operacion) {
        const opKey = filters.operacion.toLowerCase();
        if (!p[opKey]) return false;
      }
      
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      if (searchByKey) return (p.id || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q);
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.address || p.location?.address || '').toLowerCase().includes(q) ||
        (p.state || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sort === 'nameAsc') return (a.title || '').localeCompare(b.title || '');
      if (sort === 'nameDesc') return (b.title || '').localeCompare(a.title || '');
      if (sort === 'oldest') return (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0);
      return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
    });

  const countLabel = searchTerm || hasFilters
    ? `${processed.length} resultado${processed.length !== 1 ? 's' : ''}`
    : `${properties.length} propiedad${properties.length !== 1 ? 'es' : ''}`;

  const activeSort = SORT_OPTIONS.find(s => s.value === sort);

  return (
    <div className="space-y-5 animate-in fade-in duration-400 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {isFavoritesView ? 'Propiedades Favoritas' : 'Mis propiedades'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {isFavoritesView ? 'Propiedades que has guardado para ver más tarde' : 'Administra tu inventario y capta más clientes'}
          </p>
        </div>
        {!isFavoritesView && (
          <button onClick={() => navigate('/properties/new')}
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white h-10 px-5 rounded-lg text-sm font-bold shadow-md shadow-emerald-500/20 transition-colors">
            <Plus size={16} /> Agregar
          </button>
        )}
      </div>

      {/* Search/Filter toolbar */}
      <div className="bg-card border border-border rounded-xl p-3 space-y-3">
        {/* Row 1: search tabs + input + clear */}
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Search mode toggle */}
          <div className="flex bg-muted/50 rounded-lg p-0.5 shrink-0 border border-border">
            <button onClick={() => setSearchByKey(false)}
              className={`px-3 py-1.5 text-xs rounded-md font-semibold transition-all ${!searchByKey ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>
              Buscar
            </button>
            <button onClick={() => setSearchByKey(true)}
              className={`px-3 py-1.5 text-xs rounded-md font-semibold transition-all ${searchByKey ? 'bg-background shadow text-foreground' : 'text-muted-foreground'}`}>
              Buscar por clave
            </button>
          </div>

          {/* Search input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={searchByKey ? 'Buscar por clave/ID de propiedad...' : 'Buscar por título, dirección, estado...'}
              className="w-full h-10 bg-muted/50 border border-border rounded-lg pl-9 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <XCircle size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: filter selects + sort + view + download */}
        <div className="flex flex-wrap gap-2 items-center">
          {/* Inline filter pills */}
          {[
            { label: 'Estatus', key: 'status', options: STATUS_OPTIONS },
            { label: 'Tipo', key: 'tipo', options: TIPO_OPTIONS },
            { label: 'Operación', key: 'operacion', options: OPERACION_OPTIONS },
          ].map(({ label, key, options }) => (
            <div key={key} className="relative">
              <select
                value={(filters as any)[key]}
                onChange={e => setFilters(p => ({ ...p, [key]: e.target.value }))}
                className={`h-9 bg-muted/50 border rounded-lg px-3 pr-7 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer transition-colors ${(filters as any)[key] ? 'border-emerald-500 text-emerald-500' : 'border-border text-muted-foreground'}`}>
                <option value="">{label}</option>
                {options.map(o => <option key={o}>{o}</option>)}
              </select>
              <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground" />
            </div>
          ))}

          {/* Clear filters */}
          {hasFilters && (
            <button onClick={() => setFilters({ status: '', tipo: '', operacion: '' })}
              className="h-9 px-3 rounded-lg text-xs text-destructive hover:bg-destructive/10 border border-destructive/30 transition-colors flex items-center gap-1">
              <XCircle size={12} /> Limpiar
            </button>
          )}

          <div className="flex-1" />

          {/* Count */}
          <span className="text-xs text-muted-foreground font-medium hidden sm:inline">{countLabel}</span>

          {/* Sort */}
          <div className="relative" ref={sortRef}>
            <button onClick={() => setSortOpen(p => !p)}
              className="h-9 px-3 rounded-lg border border-border bg-muted/50 text-xs font-medium text-foreground flex items-center gap-1.5 hover:bg-muted transition-colors">
              <ArrowUpDown size={13} />
              <span className="hidden sm:inline">{activeSort?.label}</span>
              <ChevronDown size={11} className={`transition-transform ${sortOpen ? 'rotate-180' : ''}`} />
            </button>
            {sortOpen && (
              <div className="absolute right-0 top-10 z-50 w-44 bg-card border border-border rounded-xl shadow-2xl py-1 animate-in slide-in-from-top-2 fade-in duration-200">
                {SORT_OPTIONS.map(o => (
                  <button key={o.value} onClick={() => { setSort(o.value); setSortOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-xs flex items-center justify-between transition-colors ${sort === o.value ? 'text-primary font-bold' : 'hover:bg-muted'}`}>
                    {o.label} {sort === o.value && <Check size={12} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* View mode toggle */}
          <div className="flex bg-muted/50 rounded-lg p-0.5 border border-border">
            <button onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <Grid size={15} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <ListIcon size={15} />
            </button>
          </div>

          {/* Download Excel (disabled if no data) */}
          <button disabled={properties.length === 0}
            className="h-9 px-3 rounded-lg border border-border bg-muted/50 text-xs text-muted-foreground flex items-center gap-1.5 disabled:opacity-40 hover:bg-muted transition-colors">
            <Download size={13} /> Excel
          </button>
        </div>
      </div>

      {/* Mobile count */}
      <p className="sm:hidden text-xs text-muted-foreground">{countLabel}</p>

      {/* ── Content ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-muted-foreground" />
        </div>
      ) : processed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Building2 size={44} className="text-muted-foreground/30 mb-4" />
          <p className="font-semibold text-muted-foreground text-base">
            {searchTerm || hasFilters ? 'No hay información relacionada con la búsqueda' : 'Sin propiedades todavía'}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {searchTerm || hasFilters ? 'Prueba con otros criterios o limpia los filtros' : 'Agrega tu primera propiedad para empezar'}
          </p>
          {(searchTerm || hasFilters) ? (
            <button onClick={() => { setSearchTerm(''); setFilters({ status: '', tipo: '', operacion: '' }); }}
              className="mt-4 text-sm text-emerald-500 hover:underline flex items-center gap-1">
              <XCircle size={14} /> Limpiar búsqueda y filtros
            </button>
          ) : isFavoritesView ? (
            <button onClick={() => navigate('/market')}
              className="mt-5 inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors">
              <Search size={15} /> Explorar Bolsa Inmobiliaria
            </button>
          ) : (
            <button onClick={() => navigate('/properties/new')}
              className="mt-5 inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-colors">
              <Plus size={15} /> Agregar propiedad
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {processed.map(property => (
            <Card key={property.id} className="overflow-hidden group cursor-pointer hover:border-primary/40 hover:shadow-lg transition-all">
              <div className="relative h-44 bg-muted overflow-hidden">
                {property.images?.[0] ? (
                  <img src={property.images[0].url || property.images[0]} alt={property.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted/80">
                    <Building2 size={36} className="text-muted-foreground/40" />
                  </div>
                )}
                <div className="absolute top-2 left-2 flex gap-1.5">
                  <span className="bg-background/90 backdrop-blur-sm px-2 py-0.5 text-[11px] font-semibold rounded-md border border-border">
                    {TYPE_MAP[property.type] || property.type}
                  </span>
                  <StatusBadge status={property.status} />
                </div>
              </div>
              <CardContent className="p-4">
                <p className="text-lg font-extrabold text-emerald-500 mb-0.5">
                  ${(property.price || 0).toLocaleString('es-MX')} <span className="text-xs font-normal text-muted-foreground">MXN</span>
                </p>
                <h3 className="font-semibold text-sm text-foreground line-clamp-2 mb-2">{property.title}</h3>
                {(property.address || property.state) && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                    <MapPin size={11} className="shrink-0" />
                    <span className="truncate">{property.address || `${property.state}, ${property.municipality || ''}`}</span>
                  </div>
                )}
                <div className="flex gap-2 border-t border-border pt-3">
                  <button onClick={() => navigate(`/properties/${property.id}`)}
                    className="flex-1 flex items-center justify-center gap-1 h-8 rounded-lg text-xs font-medium hover:bg-primary/10 hover:text-primary border border-border transition-colors text-muted-foreground">
                    <Eye size={13} /> Ver
                  </button>
                  {!isFavoritesView && (
                    <>
                      <button onClick={() => navigate(`/properties/${property.id}/edit`)}
                        className="flex-1 flex items-center justify-center gap-1 h-8 rounded-lg text-xs font-medium hover:bg-blue-500/10 hover:text-blue-500 border border-border transition-colors text-muted-foreground">
                        <Pencil size={13} /> Editar
                      </button>
                      <button onClick={() => setDeleteTarget(property)}
                        className="flex-1 flex items-center justify-center gap-1 h-8 rounded-lg text-xs font-medium hover:bg-destructive/10 hover:text-destructive border border-border transition-colors text-muted-foreground">
                        <Trash2 size={13} /> Eliminar
                      </button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Propiedad</th>
                  <th className="px-5 py-3.5 font-medium hidden md:table-cell">Precio</th>
                  <th className="px-5 py-3.5 font-medium hidden lg:table-cell">Tipo</th>
                  <th className="px-5 py-3.5 font-medium hidden md:table-cell">Estatus</th>
                  <th className="px-5 py-3.5 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {processed.map(p => (
                  <tr key={p.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden shrink-0">
                          {p.images?.[0]
                            ? <img src={p.images[0].url || p.images[0]} alt="" className="w-full h-full object-cover" />
                            : <Building2 size={18} className="text-muted-foreground m-auto mt-2.5" />}
                        </div>
                        <div>
                          <p className="font-semibold text-sm line-clamp-1">{p.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 mb-0.5">
                            <span className="font-medium">Clave: {p.sku || 'Sin clave'}</span>
                          </p>
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <MapPin size={10} /> {p.address || p.state || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell font-semibold text-emerald-500">
                      ${(p.price || 0).toLocaleString('es-MX')}
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell text-muted-foreground text-xs">
                      {TYPE_MAP[p.type] || p.type || '—'}
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => navigate(`/properties/${p.id}`)}
                          className="p-2 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                          <Eye size={15} />
                        </button>
                        {!isFavoritesView && (
                          <>
                            <button onClick={() => navigate(`/properties/${p.id}/edit`)}
                              className="p-2 rounded-md text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors">
                              <Pencil size={15} />
                            </button>
                            <button onClick={() => setDeleteTarget(p)}
                              className="p-2 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DeleteModal
        open={!!deleteTarget}
        name={deleteTarget?.title || ''}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
      />
    </div>
  );
}
