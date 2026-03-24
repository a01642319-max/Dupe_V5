import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Building, Users, Star, HomeIcon, CheckCircle2, XCircle, ArrowRight } from "lucide-react"
import { ref, onValue } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from "recharts"

const dataMessages = [
  { name: 'Lun', v: 0 }, { name: 'Mar', v: 0 }, { name: 'Mié', v: 0 },
  { name: 'Jue', v: 0 }, { name: 'Vie', v: 0 }, { name: 'Sáb', v: 0 }, { name: 'Dom', v: 0 },
]

const TOOLTIP = {
  contentStyle: { backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '12px' },
  cursor: { fill: 'hsl(var(--muted))' },
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [properties, setProperties] = useState<any[]>([])
  const [leads, setLeads] = useState<any[]>([])

  useEffect(() => {
    if (!user?.uid) return;
    const myTeamId = user.agencyId || user.uid;

    const propsUnsub = onValue(ref(db, 'properties'), snap => {
      const data = snap.val() || {};
      const teamProps = Object.values(data).filter((p: any) => p.agencyId === myTeamId || p.ownerId === myTeamId);
      setProperties(teamProps);
    });

    const leadsUnsub = onValue(ref(db, 'contacts'), snap => {
      const data = snap.val() || {};
      const teamLeads = Object.values(data).filter((c: any) => c.agencyId === myTeamId || c.ownerId === myTeamId);
      setLeads(teamLeads);
    });

    return () => { propsUnsub(); leadsUnsub(); };
  }, [user]);

  const activeProperties = properties.filter(p => p.status === 'available' || p.status === 'active').length;

  const propertyStatuses = [
    { label: 'Publicadas', icon: CheckCircle2, color: 'text-green-500', count: activeProperties },
    { label: 'No Publicadas', icon: XCircle, color: 'text-muted-foreground', count: properties.filter(p => p.status === 'inactive').length },
    { label: 'Vendidas/Reservadas', icon: HomeIcon, color: 'text-blue-500', count: properties.filter(p => p.status === 'sold' || p.status === 'reserved').length },
  ]

  // Dynamic Chart Data
  const byStage: Record<string, number> = {};
  leads.forEach(l => {
    const stage = l.status || 'Nuevo';
    byStage[stage] = (byStage[stage] || 0) + 1;
  });
  const dataLeadsByStage = Object.entries(byStage).map(([name, value]) => ({ name, value }));

  const dataLeadsByMonth = [
    { name: 'Este mes', interesados: leads.length } // Simplified for now since dates might be missing
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Escritorio</h2>
          <p className="text-sm text-muted-foreground">Resumen de tu actividad inmobiliaria</p>
        </div>
      </div>

      {/* Top KPI row — like NOCNOK reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Propiedades */}
        <Card className="relative overflow-hidden">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 flex items-center justify-center">
                <Building size={20} className="text-blue-500" />
              </div>
            </div>
            <p className="text-3xl font-extrabold">{activeProperties}</p>
            <p className="text-sm font-semibold mt-0.5">Propiedades</p>
            <p className="text-xs text-muted-foreground mt-0.5">Activas / Disponibles</p>
            <button onClick={() => navigate('/properties')} className="mt-3 inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">
              Ver <ArrowRight size={12} />
            </button>
          </CardContent>
        </Card>

        {/* Interesados */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center">
                <Users size={20} className="text-orange-500" />
              </div>
            </div>
            <p className="text-3xl font-extrabold">{leads.length}</p>
            <p className="text-sm font-semibold mt-0.5">Interesados</p>
            <p className="text-xs text-muted-foreground mt-0.5">Totales Registrados</p>
            <button onClick={() => navigate('/leads')} className="mt-3 inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">
              Ver <ArrowRight size={12} />
            </button>
          </CardContent>
        </Card>

        {/* Plan actual */}
        <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20 sm:col-span-2 xl:col-span-1">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                <Star size={20} className="text-primary" />
              </div>
              <span className="text-xs text-muted-foreground">7 días para renovar</span>
            </div>
            <p className="text-3xl font-extrabold text-primary">Pro</p>
            <p className="text-sm font-semibold mt-0.5">Plan actual</p>
            <p className="text-xs text-muted-foreground mt-0.5">45/100 propiedades</p>
            <button onClick={() => navigate('/plans')} className="mt-3 inline-flex items-center gap-1 text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-full font-semibold hover:bg-primary/90 transition-colors">
              Renovar <ArrowRight size={12} />
            </button>
          </CardContent>
        </Card>
      </div>

      {/* Main grid — 3 col: properties by status | interesados by stage | mensajes */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* Propiedades por estatus - LIST style like NOCNOK */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Propiedades por estatus</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pb-5">
            {propertyStatuses.map(s => {
              const Icon = s.icon
              return (
                <div key={s.label} className="flex items-center justify-between py-2.5 border-b border-border/50 last:border-0 group cursor-pointer hover:bg-muted/40 px-2 rounded-lg -mx-2 transition-colors">
                  <div className="flex items-center gap-3">
                    <Icon size={16} className={s.color} />
                    <span className="text-sm text-foreground">{s.label}</span>
                  </div>
                  <span className="text-sm font-semibold">{s.count}</span>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* Interesados totales por estatus - NOCNOK style with bar chart */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Interesados totales</CardTitle>
                <p className="text-xs text-muted-foreground">por estatus</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pb-5">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataLeadsByStage} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={TOOLTIP.cursor} contentStyle={TOOLTIP.contentStyle} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Mensajes recibidos */}
        <Card className="md:col-span-2 xl:col-span-1">
          <CardHeader className="pb-2">
            <div>
              <CardTitle className="text-sm font-semibold">Mensajes recibidos</CardTitle>
              <p className="text-xs text-muted-foreground">últimos 7 días</p>
            </div>
          </CardHeader>
          <CardContent className="pb-5">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataMessages} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={TOOLTIP.cursor} contentStyle={TOOLTIP.contentStyle} />
                  <Bar dataKey="v" fill="#6366f1" radius={[4, 4, 0, 0]} name="Mensajes" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: interesados por mes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Interesados por mes</CardTitle>
        </CardHeader>
        <CardContent className="pl-2 pb-5">
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dataLeadsByMonth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP.contentStyle} />
                <Line type="monotone" dataKey="interesados" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3, fill: 'hsl(var(--primary))' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
