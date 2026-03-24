import { useState } from 'react';
import { Search, Plus, Filter, ArrowUpDown, UserPlus, FileText, Phone, Mail } from 'lucide-react';


const mockLeads = [
  { id: '1', name: 'Alfonso Reyes', type: 'inmobiliario', status: 'new', property: 'Casa en Valle Alto', phone: '8112345678', agent: 'Roberto M.' },
  { id: '2', name: 'Laura Gómez', type: 'hipotecario', status: 'contacted', property: 'N/A', phone: '8187654321', agent: 'Sofia K.' },
  { id: '3', name: 'Miguel Ángel', type: 'inmobiliario', status: 'negotiation', property: 'Depto Centro', phone: '5511223344', agent: 'Roberto M.' },
];

const statusStyles = {
  'new': 'bg-blue-500/10 text-blue-500',
  'contacted': 'bg-yellow-500/10 text-yellow-600',
  'negotiation': 'bg-purple-500/10 text-purple-500',
  'won': 'bg-green-500/10 text-green-500',
  'lost': 'bg-red-500/10 text-red-500',
};

const statusLabels = {
  'new': 'Nuevo',
  'contacted': 'Contactado',
  'negotiation': 'Negociación',
  'won': 'Ganado',
  'lost': 'Perdido',
};

export default function LeadsPage() {
  const [activeTab, setActiveTab] = useState<'inmobiliario' | 'hipotecario'>('inmobiliario');

  const filteredLeads = mockLeads.filter(l => l.type === activeTab);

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
                <th className="px-6 py-4 font-medium hidden md:table-cell">Interés</th>
                <th className="px-6 py-4 font-medium">Asignado a</th>
                <th className="px-6 py-4 font-medium">Estatus</th>
                <th className="px-6 py-4 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors cursor-pointer">
                  <td className="px-6 py-4">
                    <div className="font-medium text-foreground">{lead.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                      <span className="flex items-center gap-1"><Phone size={10}/> {lead.phone}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell text-muted-foreground">
                    {lead.property}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                        {lead.agent.charAt(0)}
                      </div>
                      <span className="text-sm">{lead.agent}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles[lead.status as keyof typeof statusStyles]}`}>
                      {statusLabels[lead.status as keyof typeof statusLabels]}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1">
                       <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><Mail size={16} /></button>
                       <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><FileText size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                    No hay interesados en esta categoría.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
