import { useState, useEffect } from 'react';
import { 
  Search, Plus, Trash2, Phone, Eye, Download, X, Loader2, Sparkles, CheckCircle2 
} from 'lucide-react';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { 
  ref, query, orderByChild, equalTo, onValue, 
  push, remove, serverTimestamp 
} from 'firebase/database';
import * as XLSX from 'xlsx';

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  stage: string;
  propertyInterest: string;
  price: string;
  currency: string;
  propertyType: string;
  operationType: string;
  land: string;
  construction: string;
  rooms: string;
  bathrooms: string;
  parking: string;
  note: string;
  ownerId: string;
  responsible: string;
  location: string;
  type?: string;
  createdAt: any;
}

// ──────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────
const STAGES = ['Nuevo', 'Contactado', 'Cita Programada', 'Negociación', 'Ganado', 'Perdido'];
const PROPERTY_TYPES = ['Casa', 'Departamento', 'Terreno', 'Local', 'Bodega', 'Oficina'];
const OPS = ['Venta', 'Renta', 'Alojamiento', 'Remate'];

export default function RealEstateLeadsPage() {
  const { user } = useAuthStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('');

  // Modal states
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newLead, setNewLead] = useState<Partial<Lead>>({
    stage: 'Nuevo',
    currency: 'MXN',
    propertyType: 'Casa',
    operationType: 'Venta',
    responsible: user?.displayName || user?.email || '',
  });

  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // Fetch leads
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      ref(db, 'leads'),
      orderByChild('ownerId'),
      equalTo(user.uid)
    );

    const unsub = onValue(q, (snap) => {
      const data = snap.val() || {};
      const docs = Object.entries(data)
        .map(([id, val]: any) => ({ id, ...val } as Lead))
        .filter(d => d.type === 'real-estate')
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
      setLeads(docs);
      setLoading(false);
    }, (err) => {
      console.error('Error in onValue leads:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  // Filters & Search
  const filtered = leads.filter(l => {
    const matchesSearch = 
      (l.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.phone || '').includes(search) ||
      (l.propertyInterest || '').toLowerCase().includes(search.toLowerCase());
    const matchesStage = !filterStage || l.stage === filterStage;
    return matchesSearch && matchesStage;
  });

  // Actions
  const handleAdd = async () => {
    if (!newLead.name || !newLead.phone) {
      showToast('Error: Nombre y teléfono son obligatorios');
      return;
    }
    
    setSaving(true);
    try {
      // Limpiar undefined para Firestore/RTDB
      const cleanData = Object.fromEntries(
        Object.entries(newLead).filter(([_, v]) => v !== undefined && v !== '')
      );

      await push(ref(db, 'leads'), {
        ...cleanData,
        type: 'real-estate',
        ownerId: user?.uid,
        createdAt: serverTimestamp(),
      });
      
      setShowAdd(false);
      setNewLead({ 
        stage: 'Nuevo', 
        currency: 'MXN', 
        propertyType: 'Casa', 
        operationType: 'Venta', 
        responsible: user?.displayName || user?.email || '' 
      });
      showToast('Interesado guardado correctamente');
    } catch (e: any) {
      console.error('Error adding lead:', e);
      showToast('Error al guardar: ' + (e.message || 'Error desconocido'));
    } finally { 
      setSaving(false); 
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Eliminar este interesado?')) {
      try {
        await remove(ref(db, `leads/${id}`));
      } catch (e) {
        console.error('Error deleting lead:', e);
      }
    }
  };

  const exportToExcel = () => {
    if (filtered.length === 0) return;
    const data = filtered.map(l => ({
      'Nombre/Contacto': l.name || '',
      'Email': l.email || '',
      'Teléfono': l.phone || '',
      'Etapa': l.stage || '',
      'Propiedad de Interés': l.propertyInterest || '',
      'Responsable': l.responsible || '',
      'Ubicación': l.location || '',
      'Precio': `${l.currency || 'MXN'} ${l.price || '0'}`,
      'Tipo Propiedad': l.propertyType || '',
      'Operación': l.operationType || '',
      'Fecha Creación': l.createdAt ? new Date(l.createdAt).toLocaleDateString() : 'N/A'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Interesados Inmobiliarios');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const fileData = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    
    // Native download
    const url = window.URL.createObjectURL(fileData);
    const link = document.createElement('a');
    link.href = url;
    link.download = `interesados_inmobiliarios_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Interesados Inmobiliarios</h2>
          <p className="text-muted-foreground mt-1">Gestión de prospectos para compra y renta de propiedades</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={exportToExcel}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
          >
            <Download size={16} /> Excel
          </button>
          <button 
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all hover:-translate-y-0.5"
          >
            <Plus size={18} /> Agregar
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
        <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-md">{filtered.length}</span>
        {filtered.length === 1 ? 'interesado' : 'interesados'}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Buscar por nombre, teléfono o propiedad..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-11 bg-card border border-border rounded-xl pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all"
          />
        </div>
        <div className="flex gap-3">
          <select 
            value={filterStage}
            onChange={e => setFilterStage(e.target.value)}
            className="h-11 bg-card border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-all cursor-pointer"
          >
            <option value="">Todas las etapas</option>
            {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {(search || filterStage) && (
            <button 
              onClick={() => { setSearch(''); setFilterStage(''); }}
              className="px-4 py-2 rounded-xl text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors border border-red-500/20"
            >
              LIMPIAR
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="px-6 py-4 font-bold text-muted-foreground">Prospecto</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Etapa</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Interés</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Responsable</th>
                <th className="px-6 py-4 font-bold text-muted-foreground text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <Loader2 className="mx-auto animate-spin text-emerald-500" size={32} />
                    <p className="mt-2 text-muted-foreground">Cargando interesados...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                      <Search className="text-muted-foreground" size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">No hay información relacionada con la búsqueda</h3>
                    <p className="text-sm text-muted-foreground mt-1">Intenta con otros términos o agrega un nuevo interesado.</p>
                  </td>
                </tr>
              ) : (
                filtered.map(l => (
                  <tr key={l.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-foreground">{l.name}</div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                        <Phone size={12} /> {l.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          l.stage === 'Ganado' ? 'bg-green-500/10 text-green-500' :
                          l.stage === 'Perdido' ? 'bg-red-500/10 text-red-500' :
                          'bg-blue-500/10 text-blue-500'
                        }`}>
                          {l.stage}
                        </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="max-w-[200px] truncate font-medium">{l.propertyInterest || 'Sin asignar'}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{l.currency || 'MXN'} {l.price || '0'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold">
                          {(l.responsible || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-medium">{l.responsible || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"><Eye size={16} /></button>
                        <button onClick={() => handleDelete(l.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-muted-foreground hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="sticky top-0 bg-card z-10 px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-xl font-bold">Agregar interesado</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="p-2 hover:bg-muted rounded-full transition-colors"><X size={20} /></button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Etapa</label>
                  <select 
                    value={newLead.stage} 
                    onChange={e => setNewLead({...newLead, stage: e.target.value})}
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  >
                    {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Nombre del contacto *</label>
                  <input 
                    value={newLead.name || ''} 
                    onChange={e => setNewLead({...newLead, name: e.target.value})}
                    placeholder="Nombre completo"
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Teléfono *</label>
                  <input 
                    value={newLead.phone || ''} 
                    onChange={e => setNewLead({...newLead, phone: e.target.value})}
                    placeholder="81XXXXXXXX"
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Email</label>
                  <input 
                    value={newLead.email || ''} 
                    onChange={e => setNewLead({...newLead, email: e.target.value})}
                    placeholder="correo@ejemplo.com"
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              <div className="h-px bg-border" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Propiedad de interés</label>
                  <input 
                    value={newLead.propertyInterest || ''} 
                    onChange={e => setNewLead({...newLead, propertyInterest: e.target.value})}
                    placeholder="Ej. Casa Valle Alto"
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Precio máximo</label>
                  <div className="flex gap-2">
                    <select 
                      value={newLead.currency} 
                      onChange={e => setNewLead({...newLead, currency: e.target.value})}
                      className="w-24 h-11 bg-muted/40 border border-border rounded-xl px-2 text-sm focus:outline-none"
                    >
                      <option>MXN</option><option>USD</option>
                    </select>
                    <input 
                      type="number"
                      value={newLead.price || ''} 
                      onChange={e => setNewLead({...newLead, price: e.target.value})}
                      placeholder="0.00"
                      className="flex-1 h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Tipo de propiedad</label>
                  <select 
                    value={newLead.propertyType} 
                    onChange={e => setNewLead({...newLead, propertyType: e.target.value})}
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm"
                  >
                    {PROPERTY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Operación</label>
                  <select 
                    value={newLead.operationType} 
                    onChange={e => setNewLead({...newLead, operationType: e.target.value})}
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm"
                  >
                    {OPS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Habitaciones</label>
                  <input type="number" value={newLead.rooms || ''} onChange={e => setNewLead({...newLead, rooms: e.target.value})} className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Baños</label>
                  <input type="number" value={newLead.bathrooms || ''} onChange={e => setNewLead({...newLead, bathrooms: e.target.value})} className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Estac.</label>
                  <input type="number" value={newLead.parking || ''} onChange={e => setNewLead({...newLead, parking: e.target.value})} className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Const. (m²)</label>
                  <input type="number" value={newLead.construction || ''} onChange={e => setNewLead({...newLead, construction: e.target.value})} className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Notas adicionales</label>
                <textarea 
                  value={newLead.note || ''} 
                  onChange={e => setNewLead({...newLead, note: e.target.value})}
                  rows={3}
                  className="w-full bg-muted/40 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowAdd(false)} className="px-6 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted transition-colors">Cancelar</button>
                <button 
                  onClick={handleAdd}
                  disabled={saving}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-8 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {saving ? 'Guardando...' : 'Agregar interesado'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[200] bg-foreground text-background px-4 py-3 rounded-lg shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-5 font-medium text-sm">
          <CheckCircle2 size={16} className="text-emerald-500" />
          {toast}
        </div>
      )}
    </div>
  );
}
