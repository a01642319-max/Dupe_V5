import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, Key, Plus, Search, Trash2, X, Loader2, 
  CheckCircle2, XCircle
} from 'lucide-react';
import { ref, onValue, set, remove, serverTimestamp } from 'firebase/database';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { rtDb as db, app } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

const PERMISSION_GROUPS = [
  {
    name: 'Mis Propiedades',
    perms: [
      { label: 'Ver propiedades', p: true, adm: true, ae: true, a: true },
      { label: 'Ver propietario', p: true, adm: true, ae: false, a: false },
      { label: 'Agregar propiedades', p: true, adm: true, ae: true, a: true },
      { label: 'Editar propiedades', p: true, adm: true, ae: true, a: false },
      { label: 'Eliminar propiedades', p: true, adm: true, ae: false, a: false },
      { label: 'Reasignar propiedad a usuario', p: true, adm: true, ae: false, a: false },
      { label: 'Compartir propiedades', p: true, adm: true, ae: true, a: true },
      { label: 'Descargar PDF de propiedades', p: true, adm: true, ae: true, a: true },
      { label: 'Descargar lista de propiedades', p: true, adm: true, ae: true, a: true },
    ]
  },
  {
    name: 'Contactos',
    perms: [
      { label: 'Ver contactos', p: true, adm: true, ae: true, a: true },
      { label: 'Agregar contactos', p: true, adm: true, ae: true, a: true },
      { label: 'Editar contactos', p: true, adm: true, ae: true, a: false },
      { label: 'Reasignar contactos', p: true, adm: true, ae: false, a: false },
      { label: 'Eliminar contactos', p: true, adm: true, ae: false, a: false },
      { label: 'Agregar notas a contactos', p: true, adm: true, ae: true, a: false },
      { label: 'Contactar contactos', p: true, adm: true, ae: true, a: false },
      { label: 'Descargar contactos', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Interesados',
    perms: [
      { label: 'Ver interesados', p: true, adm: true, ae: true, a: true },
      { label: 'Agregar interesados', p: true, adm: true, ae: true, a: true },
      { label: 'Editar interesados', p: true, adm: true, ae: true, a: false },
      { label: 'Eliminar interesados', p: true, adm: true, ae: false, a: false },
      { label: 'Administrar monitoreo de chats', p: true, adm: true, ae: false, a: false },
      { label: 'Agregar notas a interesados', p: true, adm: true, ae: true, a: true },
      { label: 'Cambiar interesados de etapa', p: true, adm: true, ae: true, a: true },
      { label: 'Reasignar interesados', p: true, adm: true, ae: false, a: false },
      { label: 'Contactar interesados', p: true, adm: true, ae: true, a: true },
      { label: 'Descargar interesados en Excel', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Usuarios',
    perms: [
      { label: 'Ver usuarios', p: true, adm: true, ae: false, a: false },
      { label: 'Agregar usuarios', p: true, adm: true, ae: false, a: false },
      { label: 'Editar usuarios', p: true, adm: true, ae: false, a: false },
      { label: 'Eliminar usuario', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Página web',
    perms: [
      { label: 'Configuración de página web', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Colaboraciones',
    perms: [
      { label: 'Administrar colaboraciones', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Hipotecas',
    perms: [
      { label: 'Ver procesos hipotecarios', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Cuenta',
    perms: [
      { label: 'Configuración de cuenta', p: true, adm: true, ae: false, a: false },
    ]
  },
  {
    name: 'Pagos y Facturación',
    perms: [
      { label: 'Administrar plan, pagos y facturas', p: true, adm: false, ae: false, a: false },
    ]
  },
  {
    name: 'Otros',
    perms: [
      { label: 'Ver estadísticas mías', p: true, adm: true, ae: true, a: true },
    ]
  }
];

export default function UsersPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'permissions'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Agente',
    status: 'Activo'
  });
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  useEffect(() => {
    const unsub = onValue(ref(db, 'users'), (snap) => {
      const data = snap.val() || {};
      setUsers(Object.entries(data).map(([id, val]: any) => ({ id, ...val })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = users.filter(u => {
    const matchesSearch = 
      (u.displayName || u.name || '').toLowerCase().includes(search.toLowerCase()) || 
      (u.email || '').toLowerCase().includes(search.toLowerCase());
    const matchesRole = !filterRole || u.role === filterRole;
    const matchesStatus = !filterStatus || (u.status || 'Activo') === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Eliminar este usuario definitivamente?')) {
      try {
        await remove(ref(db, `users/${id}`));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleAddSubmit = async (e: any) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) {
      showToast('Llena los campos obligatorios.');
      return;
    }
    setSaving(true);
    try {
      const secondaryApp = initializeApp(app.options, 'Secondary_' + Date.now());
      const secondaryAuth = getAuth(secondaryApp);
      
      const { user: newAuthUser } = await createUserWithEmailAndPassword(
        secondaryAuth, 
        newUser.email, 
        newUser.password
      );
      
      await set(ref(db, `users/${newAuthUser.uid}`), {
        uid: newAuthUser.uid,
        email: newUser.email,
        displayName: newUser.name,
        role: newUser.role,
        status: newUser.status,
        agencyId: user?.agencyId || user?.uid,
        profileCompleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      await signOut(secondaryAuth);
      
      setShowAdd(false);
      setNewUser({ name: '', email: '', password: '', role: 'Agente', status: 'Activo' });
      showToast('Usuario creado exitosamente.');
    } catch (e: any) {
      console.error(e);
      showToast('Error al crear usuario: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const ROLES_AVAILABLE = ['Propietario', 'Administrador', 'Agente Editor', 'Agente'];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Usuarios y Permisos</h2>
          <p className="text-muted-foreground mt-1">Administra los accesos de tu equipo</p>
        </div>
        {activeTab === 'users' && (
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center justify-center rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 gap-2 transition-colors shadow-sm">
            <Plus size={16} />
            <span>Agregar Usuario</span>
          </button>
        )}
      </div>

      <div className="flex space-x-1 border-b border-border overflow-x-auto pb-[1px]">
        <button 
          onClick={() => setActiveTab('users')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'users' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
        >
          <Users size={16} /> Usuarios
        </button>
        <button 
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'roles' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
        >
          <Shield size={16} /> Roles
        </button>
        <button 
          onClick={() => setActiveTab('permissions')}
          className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'permissions' ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}
        >
          <Key size={16} /> Permisos
        </button>
      </div>

      {activeTab === 'users' && (
        <div className="space-y-4 animate-in slide-in-from-bottom-2 fade-in duration-300">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input 
                type="text" 
                placeholder="Buscar empleado por nombre o correo..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full h-11 bg-card border border-border rounded-xl pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all shadow-sm"
              />
            </div>
            <div className="flex gap-3">
              <select 
                value={filterRole}
                onChange={e => setFilterRole(e.target.value)}
                className="h-11 bg-card border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all cursor-pointer shadow-sm"
              >
                <option value="">Cualquier Rol</option>
                {ROLES_AVAILABLE.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <select 
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="h-11 bg-card border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all cursor-pointer shadow-sm w-36"
              >
                <option value="">Cualquier Estado</option>
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap border-collapse">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-6 py-4 font-bold">Usuario</th>
                    <th className="px-6 py-4 font-bold">Rol</th>
                    <th className="px-6 py-4 font-bold">Estado</th>
                    <th className="px-6 py-4 font-bold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-16 text-center text-muted-foreground">
                        No hay empleados que coincidan con la búsqueda.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => (
                      <tr key={u.id} className="hover:bg-muted/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-bold text-foreground">{u.displayName || u.name || 'Sin nombre'}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{u.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border-transparent">
                            {u.role || 'Sin rol'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            (u.status || 'Activo') === 'Activo' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                          }`}>
                            {u.status || 'Activo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => handleDelete(u.id)} className="inline-flex items-center justify-center text-muted-foreground hover:text-destructive transition-colors p-2 rounded-lg hover:bg-destructive/10 opacity-0 group-hover:opacity-100">
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 animate-in slide-in-from-bottom-2 fade-in duration-300">
          {ROLES_AVAILABLE.map(role => {
            const count = users.filter(u => u.role === role).length;
            return (
              <div key={role} className="rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col items-start gap-4 hover:border-primary/50 transition-colors cursor-default">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <Shield size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{role}</h3>
                  <p className="text-3xl font-extrabold mt-1">
                    {count} <span className="text-sm font-medium text-muted-foreground">usuarios</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'permissions' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm animate-in slide-in-from-bottom-2 fade-in duration-300">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#4b5563]/50 text-white">
                  <th className="px-6 py-5 font-bold text-xs uppercase tracking-wider w-1/3 border-b border-[#374151]">PERMISO</th>
                  <th className="px-6 py-5 font-bold text-xs uppercase tracking-wider text-center border-b border-[#374151]">PROPIETARIO</th>
                  <th className="px-6 py-5 font-bold text-xs uppercase tracking-wider text-center border-b border-[#374151]">ADMINISTRADOR</th>
                  <th className="px-6 py-5 font-bold text-xs uppercase tracking-wider text-center border-b border-[#374151]">AGENTE EDITOR</th>
                  <th className="px-6 py-5 font-bold text-xs uppercase tracking-wider text-center border-b border-[#374151]">AGENTE</th>
                </tr>
              </thead>
              <tbody>
                {PERMISSION_GROUPS.map((group) => (
                  <React.Fragment key={group.name}>
                    <tr className="bg-[#374151]/30">
                      <td colSpan={5} className="px-6 py-4 font-bold text-foreground text-sm border-b border-border">
                        {group.name}
                      </td>
                    </tr>
                    {group.perms.map((perm) => (
                      <tr key={perm.label} className="border-b border-border/50 hover:bg-muted/10 transition-colors text-[13px]">
                        <td className="px-6 py-3.5 text-muted-foreground font-medium">{perm.label}</td>
                        <td className="px-6 py-3.5 text-center">
                          {perm.p ? <CheckCircle2 className="mx-auto text-green-500" size={18} /> : <XCircle className="mx-auto text-muted-foreground/40" size={18} />}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          {perm.adm ? <CheckCircle2 className="mx-auto text-green-500" size={18} /> : <XCircle className="mx-auto text-muted-foreground/40" size={18} />}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          {perm.ae ? <CheckCircle2 className="mx-auto text-green-500" size={18} /> : <XCircle className="mx-auto text-muted-foreground/40" size={18} />}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          {perm.a ? <CheckCircle2 className="mx-auto text-green-500" size={18} /> : <XCircle className="mx-auto text-muted-foreground/40" size={18} />}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Agregar Usuario Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <form onSubmit={handleAddSubmit} className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-xl font-bold">Agregar Empleado</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="p-2 hover:bg-muted rounded-full transition-colors"><X size={20} /></button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Nombre Completo *</label>
                <input 
                  required
                  value={newUser.name}
                  onChange={e => setNewUser({...newUser, name: e.target.value})}
                  className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="Ej. Juan Pérez"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Correo Electrónico *</label>
                <input 
                  required
                  type="email"
                  value={newUser.email}
                  onChange={e => setNewUser({...newUser, email: e.target.value})}
                  className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="juan@inmobiliaria.com"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Contraseña Temporal *</label>
                <input 
                  required
                  type="text"
                  value={newUser.password}
                  onChange={e => setNewUser({...newUser, password: e.target.value})}
                  className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="********"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Rol</label>
                  <select 
                    value={newUser.role}
                    onChange={e => setNewUser({...newUser, role: e.target.value})}
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                  >
                    {ROLES_AVAILABLE.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Estado</label>
                  <select 
                    value={newUser.status}
                    onChange={e => setNewUser({...newUser, status: e.target.value})}
                    className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                  >
                    <option value="Activo">Activo</option>
                    <option value="Inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-border flex justify-end gap-3 bg-muted/10 rounded-b-2xl">
              <button type="button" onClick={() => setShowAdd(false)} className="px-5 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted transition-colors">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-50">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                {saving ? 'Guardando...' : 'Guardar Empleado'}
              </button>
            </div>
          </form>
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
