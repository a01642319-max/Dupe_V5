import { useState, useEffect } from 'react';
import { 
  Search, Eye, Download, Loader2, FileText, Phone
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { 
  collection, query, where, onSnapshot, orderBy
} from 'firebase/firestore';
import * as XLSX from 'xlsx';

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  stage: string;
  amount: string;
  bank: string;
  type: string;
  ownerId: string;
  responsible: string;
  createdAt: any;
}

const STAGES = ['Pre-calificación', 'Documentación', 'Aprobado', 'Firmado', 'Cancelado'];

export default function MortgageLeadsPage() {
  const { user } = useAuthStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(
      collection(db, 'leads'),
      where('ownerId', '==', user.uid),
      where('type', '==', 'mortgage'),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));
      setLeads(docs);
      setLoading(false);
    }, (err) => {
      console.error('Error in onSnapshot mortgage leads:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [user?.uid]);

  const filtered = leads.filter(l => {
    const matchesSearch = 
      (l.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.phone || '').includes(search);
    const matchesStage = !filterStage || l.stage === filterStage;
    return matchesSearch && matchesStage;
  });

  const exportToExcel = () => {
    if (filtered.length === 0) return;
    const data = filtered.map(l => ({
      'Nombre': l.name || '',
      'Email': l.email || '',
      'Teléfono': l.phone || '',
      'Etapa': l.stage || '',
      'Monto Solicitado': l.amount || '0',
      'Banco': l.bank || '',
      'Tipo Crédito': l.type || '',
      'Responsable': l.responsible || '',
      'Fecha Creación': l.createdAt?.toDate ? l.createdAt.toDate().toLocaleDateString() : 'N/A'
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Interesados Hipotecarios');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const fileData = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    
    // Native download
    const url = window.URL.createObjectURL(fileData);
    const link = document.createElement('a');
    link.href = url;
    link.download = `interesados_hipotecarios_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Interesados Hipotecarios</h2>
          <p className="text-muted-foreground mt-1">Consulta y seguimiento de prospectos con interés en crédito</p>
        </div>
        <button 
          onClick={exportToExcel}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
        >
          <Download size={16} /> Exportar Excel
        </button>
      </div>

      <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
        <span className="bg-blue-500/10 text-blue-500 px-2 py-0.5 rounded-md">{filtered.length}</span>
        {filtered.length === 1 ? 'interesado' : 'interesados'}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-blue-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o teléfono..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-11 bg-card border border-border rounded-xl pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all"
          />
        </div>
        <div className="flex gap-3">
          <select 
            value={filterStage}
            onChange={e => setFilterStage(e.target.value)}
            className="h-11 bg-card border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all cursor-pointer"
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

      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="px-6 py-4 font-bold text-muted-foreground">Prospecto</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Etapa</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Monto/Banco</th>
                <th className="px-6 py-4 font-bold text-muted-foreground">Responsable</th>
                <th className="px-6 py-4 font-bold text-muted-foreground text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <Loader2 className="mx-auto animate-spin text-blue-500" size={32} />
                    <p className="mt-2 text-muted-foreground">Cargando...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                      <FileText className="text-muted-foreground" size={24} />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">No hay interesados hipotecarios</h3>
                    <p className="text-sm text-muted-foreground mt-1 text-balance">Esta sección es de solo lectura para el seguimiento de prospectos originados desde el portal financiero.</p>
                  </td>
                </tr>
              ) : (
                filtered.map(l => (
                  <tr key={l.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-foreground">{l.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Phone size={10} /> {l.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-500">
                        {l.stage}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{l.amount || '0'}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{l.bank || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-muted-foreground">
                      {l.responsible || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100"><Eye size={16} /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
