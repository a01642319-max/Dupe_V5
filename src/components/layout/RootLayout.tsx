import { useState, useRef, useEffect } from "react"
import { Outlet, NavLink, useNavigate } from "react-router-dom"
import {
  LayoutDashboard, Users, Building, FileText, Settings, Menu, Bell,
  Globe, ChevronDown, Shield, Sun, Moon,
  UserPlus, ShoppingBag, CreditCard, LogOut, MessageSquare,
  Star, CheckCircle, AlertCircle, Clock, Heart, LayoutGrid, Plus
} from "lucide-react"
import { useTheme } from "@/hooks/useTheme"
import { useAuthStore } from "@/store/authStore"
import { logout } from "@/services/auth"
import { ref, onValue, update } from 'firebase/database'
import { rtDb as db } from '@/lib/firebase'

const ICONS: Record<string, any> = {
  MessageSquare, UserPlus, CheckCircle, Clock, AlertCircle, Building, Heart
}

const quickAccessItems = [
  { label: 'Mis propiedades', icon: Building, to: '/properties', color: 'text-blue-400' },
  { label: 'Interesados', icon: UserPlus, to: '/leads', color: 'text-green-400' },
  { label: 'Bolsa inmobiliaria', icon: ShoppingBag, to: '/market', color: 'text-orange-400' },
  { label: 'Agregar propiedad', icon: Plus, to: '/properties/new', color: 'text-primary' },
]

export default function RootLayout() {
  const { theme, toggleTheme } = useTheme()
  const { user } = useAuthStore()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [quickAccessOpen, setQuickAccessOpen] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])

  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const quickRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = onValue(ref(db, `notifications/${user.uid}`), snap => {
      const data = snap.val() || {};
      const notifs = Object.entries(data).map(([id, val]: any) => ({ id, ...val }))
        .sort((a, b) => b.createdAt - a.createdAt);
      setNotifications(notifs);
    });
    return () => unsub();
  }, [user]);

  const unreadCount = notifications.filter(n => n.unread !== false).length

  const markAllAsRead = async () => {
    if (!user?.uid) return;
    const updates: any = {};
    notifications.forEach(n => {
      if (n.unread !== false) updates[`${n.id}/unread`] = false;
    });
    await update(ref(db, `notifications/${user.uid}`), updates);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) setQuickAccessOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const closeAll = () => { setNotifOpen(false); setProfileOpen(false); setQuickAccessOpen(false) }
  const openNotif = () => { setNotifOpen(p => !p); setProfileOpen(false); setQuickAccessOpen(false) }
  const openProfile = () => { setProfileOpen(p => !p); setNotifOpen(false); setQuickAccessOpen(false) }
  const openQuick = () => { setQuickAccessOpen(p => !p); setNotifOpen(false); setProfileOpen(false) }

  const handleLogout = async () => { await logout(); navigate('/login') }

  const userInitials = user?.displayName
    ? user.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <aside className={`flex-shrink-0 border-r border-border bg-card flex flex-col transition-all duration-300 ${sidebarOpen ? 'w-60' : 'w-16'} hidden md:flex`}>
        <div className={`h-16 flex items-center border-b border-border font-bold text-lg tracking-tight ${sidebarOpen ? 'px-5 justify-between' : 'justify-center px-2'}`}>
          {sidebarOpen && <span className="font-extrabold"><span className="text-primary">Estate</span>CRM</span>}
          <button onClick={() => setSidebarOpen(p => !p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground">
            <Menu size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          <NavItem to="/" icon={<LayoutDashboard size={18} />} label="Escritorio" collapsed={!sidebarOpen} end />
          <NavItem to="/contacts" icon={<Users size={18} />} label="Contactos" collapsed={!sidebarOpen} />
          <NavItem to="/properties" icon={<Building size={18} />} label="Mis propiedades" collapsed={!sidebarOpen} />
          <NavGroup
            icon={<UserPlus size={18} />}
            label="Interesados"
            collapsed={!sidebarOpen}
            active={window.location.pathname.startsWith('/leads')}
          >
            <NavItem to="/leads/mortgage" icon={<FileText size={14} />} label="Hipotecarios" collapsed={!sidebarOpen} sub />
            <NavItem to="/leads/real-estate" icon={<Building size={14} />} label="Inmobiliarios" collapsed={!sidebarOpen} sub />
          </NavGroup>
          <NavItem to="/users" icon={<Shield size={18} />} label="Usuarios" collapsed={!sidebarOpen} />
          <NavItem to="/web" icon={<Globe size={18} />} label="Página web" collapsed={!sidebarOpen} />
          <NavItem to="/market" icon={<ShoppingBag size={18} />} label="Bolsa Inmobiliaria" collapsed={!sidebarOpen} />
          <NavItem to="/integrations" icon={<Globe size={18} />} label="Portales inmobiliarios" collapsed={!sidebarOpen} />
          <NavItem to="/billing" icon={<FileText size={18} />} label="Pagos y facturas" collapsed={!sidebarOpen} />
          <NavItem to="/plans" icon={<Star size={18} />} label="Planes" collapsed={!sidebarOpen} />
        </nav>
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        {/* Topbar */}
        <header className="h-14 flex-shrink-0 border-b border-border bg-card flex items-center justify-between px-4 gap-4 z-40">
          <div className="flex items-center gap-3 min-w-0">
            <button className="md:hidden p-2 rounded-md hover:bg-muted text-muted-foreground" onClick={() => setSidebarOpen(p => !p)}>
              <Menu size={20} />
            </button>
          </div>

          {/* Right side actions - exact order: theme | favorites | quick-access | bell | profile */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Theme */}
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors" title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Favorites (heart) */}
            <button onClick={() => navigate('/properties?filter=favorites')} className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-red-400 transition-colors" title="Mis favoritos">
              <Heart size={18} />
            </button>

            {/* Quick Access */}
            <div className="relative" ref={quickRef}>
              <button onClick={openQuick} className={`p-2 rounded-full hover:bg-muted transition-colors ${quickAccessOpen ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`} title="Accesos directos">
                <LayoutGrid size={18} />
              </button>
              {quickAccessOpen && (
                <div className="absolute right-0 top-11 w-64 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                  <div className="px-4 py-3 border-b border-border">
                    <h3 className="font-semibold text-sm">Accesos directos</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2 p-3">
                    {quickAccessItems.map(item => {
                      const Icon = item.icon
                      return (
                        <button key={item.label} onClick={() => { navigate(item.to); closeAll() }}
                          className="flex flex-col items-center gap-2 p-3 rounded-lg border border-border hover:bg-muted hover:border-primary/30 transition-all text-center group">
                          <div className={`w-10 h-10 rounded-xl bg-muted flex items-center justify-center group-hover:scale-110 transition-transform ${item.color}`}>
                            <Icon size={20} />
                          </div>
                          <span className="text-xs font-medium text-foreground leading-tight">{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button onClick={openNotif} className="relative p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors">
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-destructive text-destructive-foreground rounded-full text-[9px] font-bold flex items-center justify-center">{unreadCount}</span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <h3 className="font-semibold text-sm">Notificaciones</h3>
                    <button onClick={markAllAsRead} className="text-xs text-primary hover:underline">Marcar todo leído</button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-muted-foreground text-sm">No tienes notificaciones</div>
                    ) : notifications.map(notif => {
                      const Icon = ICONS[notif.icon] || Bell
                      return (
                        <div key={notif.id} className={`flex gap-3 px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors ${notif.unread !== false ? 'bg-primary/5' : ''}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${notif.color || 'bg-muted text-muted-foreground'}`}><Icon size={14} /></div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium leading-tight">{notif.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{notif.desc}</p>
                            <p className="text-[10px] text-muted-foreground/60 mt-1">hace un momento</p>
                          </div>
                          {notif.unread !== false && <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-1.5"></div>}
                        </div>
                      )
                    })}
                  </div>
                  <div className="px-4 py-3 border-t border-border text-center">
                    <button className="text-xs text-primary hover:underline font-medium">Ver todas</button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative" ref={profileRef}>
              <button onClick={openProfile} className="flex items-center gap-1.5 px-2 py-1 rounded-full hover:bg-muted transition-colors">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold text-sm">{userInitials}</div>
                <ChevronDown size={14} className={`text-muted-foreground hidden sm:block transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 w-72 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                  {/* User header */}
                  <div className="p-4 border-b border-border bg-muted/20">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">{userInitials}</div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{user?.displayName || 'Usuario'}</p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email || ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <span className="flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium"><Star size={10} /> Plan Pro</span>
                      <span className="flex items-center gap-1 text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full font-medium"><CheckCircle size={10} /> Propietario</span>
                    </div>
                  </div>

                  {/* ¿Es propietario? */}
                  <div className="px-4 py-3 border-b border-border bg-muted/10">
                    <p className="text-xs text-muted-foreground font-medium mb-2 uppercase tracking-wide">¿Eres propietario?</p>
                    <button className="w-full text-left text-sm text-primary hover:underline">Completar cuestionario →</button>
                  </div>

                  <div className="p-2">
                    <PMenuItem icon={<Users size={14} />} label="Invitaciones" onClick={() => { setProfileOpen(false); navigate('/invitations') }} />
                    <PMenuItem icon={<Settings size={14} />} label="Configuración" onClick={() => { setProfileOpen(false); navigate('/settings') }} />
                    <PMenuItem
                      icon={<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>}
                      label="Vincular WhatsApp"
                      onClick={() => { setProfileOpen(false); navigate('/settings?tab=whatsapp') }}
                      badge="nuevo"
                    />
                    <div className="h-px bg-border my-1 mx-2" />
                    <PMenuItem icon={<CreditCard size={14} />} label="Pagos y facturas" onClick={() => { setProfileOpen(false); navigate('/billing') }} />
                    <PMenuItem icon={<Star size={14} />} label="Planes" onClick={() => { setProfileOpen(false); navigate('/plans') }} />
                    <div className="h-px bg-border my-1 mx-2" />
                    <PMenuItem icon={<LogOut size={14} />} label="Cerrar sesión" onClick={handleLogout} danger />
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Delete account confirm modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="text-lg font-bold mb-2">¿Eliminar cuenta?</h3>
              <p className="text-sm text-muted-foreground mb-6">Esta acción es irreversible. Se eliminarán todos tus datos, propiedades e interesados.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 h-10 rounded-lg border border-border hover:bg-muted text-sm font-medium transition-colors">Cancelar</button>
                <button className="flex-1 h-10 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 text-sm font-medium transition-colors">Sí, eliminar</button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto bg-muted/20 p-4 sm:p-6 lg:p-8 min-w-0">
          <Outlet context={{ onDeleteAccount: () => setShowDeleteConfirm(true) }} />
        </main>
      </div>
    </div>
  )
}

function NavItem({ to, icon, label, collapsed, end, sub }: { to: string; icon: React.ReactNode; label: string; collapsed?: boolean; end?: boolean; sub?: boolean }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'bg-primary/15 text-primary font-semibold' : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'} ${collapsed ? 'justify-center px-2' : ''} ${sub && !collapsed ? 'ml-4' : ''}`
      }
      title={collapsed ? label : undefined}
    >
      <span className="shrink-0">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </NavLink>
  )
}

function NavGroup({ icon, label, collapsed, active, children }: { icon: React.ReactNode; label: string; collapsed?: boolean; active?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(active || false)

  useEffect(() => {
    if (active) setOpen(true)
  }, [active])

  return (
    <div className="space-y-0.5">
      <button onClick={() => setOpen(!open)}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${active || open ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'} ${collapsed ? 'justify-center px-2' : ''}`}
      >
        <span className="shrink-0">{icon}</span>
        {!collapsed && (
          <>
            <span className="flex-1 truncate text-left">{label}</span>
            <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>
      {!collapsed && open && (
        <div className="space-y-0.5 mt-0.5">
          {children}
        </div>
      )}
    </div>
  )
}

function PMenuItem({ icon, label, onClick, danger, badge }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; badge?: string }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left ${danger ? 'text-destructive hover:bg-destructive/10' : 'hover:bg-muted text-foreground'}`}
    >
      <span className={`shrink-0 ${danger ? 'text-destructive' : 'text-muted-foreground'}`}>{icon}</span>
      <span className="flex-1">{label}</span>
      {badge && <span className="text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-bold uppercase">{badge}</span>}
    </button>
  )
}
