import { useState } from 'react';
import { Users, CheckCircle, Clock, XCircle, MessageSquare, Home } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

const mockInvitations = [
  { id: '1', type: 'purchase', name: 'Carlos Rodríguez', property: 'Casa en Valle Alto, Monterrey', price: '$3,500,000 MXN', time: 'hace 10 min', status: 'pending', avatar: 'CR' },
  { id: '2', type: 'visit', name: 'María García', property: 'Depto en Cumbres, Monterrey', price: '$1,800,000 MXN', time: 'hace 2 horas', status: 'pending', avatar: 'MG' },
  { id: '3', type: 'purchase', name: 'Roberto Morales', property: 'Local Comercial en San Pedro', price: '$5,200,000 MXN', time: 'hace 1 día', status: 'accepted', avatar: 'RM' },
  { id: '4', type: 'collaboration', name: 'Ana López', property: 'Colaboración en propiedad en Zapopan', price: '3% comisión compartida', time: 'hace 2 días', status: 'rejected', avatar: 'AL' },
];

const statusConfig = {
  pending: { label: 'Pendiente', color: 'text-amber-500 bg-amber-500/10', icon: Clock },
  accepted: { label: 'Aceptada', color: 'text-green-500 bg-green-500/10', icon: CheckCircle },
  rejected: { label: 'Rechazada', color: 'text-muted-foreground bg-muted', icon: XCircle },
};

const typeLabels = {
  purchase: 'Solicitud de compra',
  visit: 'Solicitud de visita',
  collaboration: 'Solicitud de colaboración',
};

export default function InvitationsPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'pending'>('all');

  const filtered = activeTab === 'pending' ? mockInvitations.filter(i => i.status === 'pending') : mockInvitations;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Invitaciones y Solicitudes</h2>
        <p className="text-sm text-muted-foreground">Bandeja de entrada de solicitudes de compra, visita y colaboración</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-lg w-fit">
        {[{ id: 'all', label: `Todas (${mockInvitations.length})` }, { id: 'pending', label: `Pendientes (${mockInvitations.filter(i => i.status === 'pending').length})` }].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <Users size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="font-medium text-muted-foreground">No hay solicitudes pendientes</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(inv => {
            const status = statusConfig[inv.status as keyof typeof statusConfig];
            const StatusIcon = status.icon;
            return (
              <Card key={inv.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                      {inv.avatar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <p className="font-semibold text-sm">{inv.name}</p>
                          <p className="text-xs text-primary mt-0.5">{typeLabels[inv.type as keyof typeof typeLabels]}</p>
                        </div>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>
                          <StatusIcon size={10} /> {status.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Home size={12} className="text-muted-foreground" />
                        <p className="text-sm text-muted-foreground truncate">{inv.property}</p>
                      </div>
                      <p className="text-sm font-semibold mt-1">{inv.price}</p>
                      <p className="text-xs text-muted-foreground mt-1">{inv.time}</p>
                    </div>
                  </div>

                  {inv.status === 'pending' && (
                    <div className="flex gap-2 mt-4 pt-3 border-t border-border">
                      <button className="flex items-center gap-1.5 text-sm bg-primary text-primary-foreground px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors font-medium">
                        <CheckCircle size={14} /> Aceptar
                      </button>
                      <button className="flex items-center gap-1.5 text-sm bg-muted hover:bg-muted/70 px-4 py-1.5 rounded-lg transition-colors font-medium">
                        <MessageSquare size={14} /> Responder
                      </button>
                      <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground px-4 py-1.5 rounded-lg transition-colors">
                        <XCircle size={14} /> Rechazar
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
