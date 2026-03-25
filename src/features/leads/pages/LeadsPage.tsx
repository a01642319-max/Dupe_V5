import { useState, useEffect } from 'react';
import { Search, Plus, Filter, ArrowUpDown, UserPlus, FileText, Phone, Mail, Loader2 } from 'lucide-react';
import { ref, onValue } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

const statusStyles: Record<string, string> = {
  'new': 'bg-blue-500/10 text-blue-500',
  'Nuevo': 'bg-blue-500/10 text-blue-500',
  'contacted': 'bg-yellow-500/10 text-yellow-600',
  'Contactado': 'bg-yellow-500/10 text-yellow-600',
  'negotiation': 'bg-purple-500/10 text-purple-500',
  'Negociación': 'bg-purple-500/10 text-purple-500',
  'won': 'bg-green-500/10 text-green-500',
  'Ganado': 'bg-green-500/10 text-green-500',
  'lost': 'bg-red-500/10 text-red-500',
  'Perdido': 'bg-red-500/10 text-red-500',
};

export default function LeadsPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'inmobiliario' | 'hipotecario'>('inmobiliario');
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    const myTeamId = user.agencyId || user.uid;
    const unsub = onValue(ref(db, 'leads'), snap => {
      const data = snap.val() || {};
      const teamLeads = Object.entries(data)
        .map(([id, val]: any) => ({ id, ...val }))
        .filter((l: any) => l.ownerId === myTeamId);
      setLeads(teamLeads);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const filteredLeads = leads.filter(l => {
    const typeMatch = activeTab === 'inmobiliario'
      ? l.type === 'real-estate' || l.type === 'inmobiliario'
      : l.type === 'hipotecario' || l.type === 'mortgage';
    const searchMatch = !search ||
      (l.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.phone || '').includes(search) ||
      (l.propertyInterest || '').toLowerCase().includes(search.toLowerCase());
    return typeMatch && searchMatch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Interesados (Leads)</h2>
          <p className="text-muted-foreground">Gestiona y da seguimiento a tus prospectos</p>
        </div>
        <button className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 gap-2 transition-colors">
          <Plus size={16} />
          <span>Agregar Prospecto</span>
        </button>
      </div>

      <div className="flex space-x-1 border-b border-border overflow-x-auto pb-[1px]">
        <button 
          onClick={() => setActiveTab('inmobiliario')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'inmobiliario' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
        >
          <UserPlus size={16} /> Inmobiliarios
        </button>
        <button 
          onClick={() => setActiveTab('hipotecario')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'hipotecario' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
        >
          <FileText size={16} /> Hipotecarios
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-card p-4 rounded-lg border border-border shadow-sm">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nombre, teléfono o propiedad..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full flex h-10 rounded-md border border-input bg-background/50 px-3 py-2 pl-9 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:bg-background transition-colors"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-muted h-10 px-4 py-2 gap-2 text-sm font-medium transition-colors flex-1 sm:flex-none">
            <Filter size={16} />
            <span className="hidden sm:inline">Filtros</span>
            <span className="sm:hidden">Filtrar</span>
          </button>
          <button className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-muted h-10 px-4 py-2 gap-2 text-sm font-medium transition-colors flex-1 sm:flex-none">
            <ArrowUpDown size={16} />
            <span className="hidden sm:inline">Ordenar</span>
            <span className="sm:hidden">Orden</span>
          </button>
        </div>
      </div>

      <div className="rounded-md border border-border bg-card overflow-hidden shadow-sm animate-in slide-in-from-bottom-2 fade-in duration-300">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">Prospecto</th>
                <th className="px-6 py-4 font-medium hidden md:table-cell">Propiedad de Interés</th>
                <th className="px-6 py-4 font-medium">Estatus</th>
                <th className="px-6 py-4 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                    No hay interesados en esta categoría.
                  </td>
                </tr>
              ) : filteredLeads.map((lead) => (
                <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors cursor-pointer">
                  <td className="px-6 py-4">
                    <div className="font-medium text-foreground">{lead.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                      {lead.phone && <span className="flex items-center gap-1"><Phone size={10}/> {lead.phone}</span>}
                      {lead.email && <span className="flex items-center gap-1"><Mail size={10}/> {lead.email}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell text-muted-foreground">
                    {lead.propertyInterest || lead.property || '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles[lead.stage || lead.status] || 'bg-muted text-muted-foreground'}`}>
                      {lead.stage || lead.status || 'Nuevo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1">
                      {lead.email && <a href={`mailto:${lead.email}`} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><Mail size={16} /></a>}
                      {lead.phone && <a href={`tel:${lead.phone}`} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><Phone size={16} /></a>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
