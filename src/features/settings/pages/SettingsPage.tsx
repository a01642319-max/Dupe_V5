import { useState, useEffect, useRef } from 'react';
import {
  User, CreditCard, Zap, Trash2, AlertTriangle, Eye, EyeOff,
  Upload, Loader2, Check, Building2, Phone, Mail, Lock, ShieldAlert, Smartphone
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { auth, db } from '@/lib/firebase';
import {
  updateProfile, updateEmail, updatePassword,
  reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useSearchParams } from 'react-router-dom';

// ──────────────────────────────────────────────
// Tipos
// ──────────────────────────────────────────────
interface CompanyProfile {
  name: string; industry: string; role: string; companySize: string;
  state: string; municipality: string; previousPlatforms: string; logoURL?: string;
}
interface UserPhones { company: string; user: string; }
interface UserEmails { company: string; user: string; }

const INDUSTRIES = ['Inmobiliaria', 'Construcción', 'Arquitectura', 'Inversión', 'Otro'];
const ROLES = ['Asesor inmobiliario', 'Director', 'Propietario', 'Agente independiente', 'Otro'];
const SIZES = ['Solo yo', '2–5 personas', '6–20 personas', '21–50 personas', '+50 personas'];
const STATES = ['Nuevo León', 'Jalisco', 'Ciudad de México', 'Querétaro', 'Estado de México', 'Otro'];
const PLATFORMS = ['Sí', 'No', 'En proceso'];

// ──────────────────────────────────────────────
// Save helper
// ──────────────────────────────────────────────
async function saveToFirestore(uid: string, data: Record<string, any>) {
  await setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ──────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────
function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-border bg-muted/20">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground block">{label}</label>
      {children}
    </div>
  );
}

function InputField({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props}
      className="w-full bg-muted/50 border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all" />
  );
}

function SelectField({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props}
      className="w-full bg-muted/50 border border-border rounded-lg px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all appearance-none cursor-pointer">
      {children}
    </select>
  );
}

function ActionButtons({ onSave, onCancel, loading, label = 'Guardar' }: { onSave: () => void; onCancel?: () => void; loading?: boolean; label?: string }) {
  return (
    <div className="flex items-center gap-3 mt-6 pt-4 border-t border-border">
      <button onClick={onSave} disabled={loading}
        className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60">
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        {label}
      </button>
      {onCancel && (
        <button onClick={onCancel} className="px-5 py-2 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground border border-border transition-colors">
          Cancelar
        </button>
      )}
    </div>
  );
}

function SaveFeedback({ msg, type }: { msg: string; type: 'ok' | 'error' }) {
  return (
    <p className={`text-xs mt-2 font-medium ${type === 'ok' ? 'text-emerald-500' : 'text-destructive'}`}>
      {type === 'ok' ? '✓ ' : '✕ '}{msg}
    </p>
  );
}

function AvatarUpload({ label, note, url }: { label: string; note?: string; url?: string }) {
  return (
    <div className="flex items-center gap-5 mb-6">
      <div className="w-20 h-20 rounded-xl border-2 border-dashed border-border bg-muted/50 flex items-center justify-center shrink-0 overflow-hidden">
        {url ? <img src={url} alt="avatar" className="w-full h-full object-cover" /> : <User size={28} className="text-muted-foreground" />}
      </div>
      <div>
        <button className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors mb-2">
          <Upload size={14} /> {label}
        </button>
        {note && <p className="text-xs text-muted-foreground leading-relaxed">{note}</p>}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Main component
// ──────────────────────────────────────────────
export default function SettingsPage() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'cuenta');
  const { user, login } = useAuthStore();

  // Company
  const [company, setCompany] = useState<CompanyProfile>({
    name: '', industry: '', role: '', companySize: '', state: '', municipality: '', previousPlatforms: ''
  });
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companyMsg, setCompanyMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // Company phone
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyPhoneLoading, setCompanyPhoneLoading] = useState(false);
  const [companyPhoneMsg, setCompanyPhoneMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // Company email
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyEmailLoading, setCompanyEmailLoading] = useState(false);
  const [companyEmailMsg, setCompanyEmailMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // User name
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [userNameLoading, setUserNameLoading] = useState(false);
  const [userNameMsg, setUserNameMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // User phone
  const [userPhone, setUserPhone] = useState('');
  const [userPhoneLoading, setUserPhoneLoading] = useState(false);
  const [userPhoneMsg, setUserPhoneMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // User email
  const [userEmail, setUserEmail] = useState(user?.email || '');
  const [userEmailLoading, setUserEmailLoading] = useState(false);
  const [userEmailMsg, setUserEmailMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ text: string; type: 'ok' | 'error' } | null>(null);

  // Delete account
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Load Firestore data on mount
  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'users', user.uid)).then(snap => {
      if (snap.exists()) {
        const d = snap.data();
        setCompany({
          name: d.companyName || '', industry: d.industry || '', role: d.professionalRole || '',
          companySize: d.companySize || '', state: d.state || '', municipality: d.municipality || '',
          previousPlatforms: d.previousPlatforms || ''
        });
        setCompanyPhone(d.companyPhone || '');
        setCompanyEmail(d.companyEmail || '');
        setUserPhone(d.userPhone || '');
        setDisplayName(d.displayName || user.displayName || '');
        setUserEmail(user.email || '');
      }
    }).catch(console.warn);
  }, [user?.uid]);

  // ── Handlers ──

  const handleSaveCompany = async () => {
    if (!user?.uid) return;
    setCompanyLoading(true); setCompanyMsg(null);
    try {
      await saveToFirestore(user.uid, {
        companyName: company.name, industry: company.industry, professionalRole: company.role,
        companySize: company.companySize, state: company.state, municipality: company.municipality,
        previousPlatforms: company.previousPlatforms
      });
      setCompanyMsg({ text: 'Información de empresa guardada correctamente.', type: 'ok' });
    } catch {
      setCompanyMsg({ text: 'Error al guardar. Intenta de nuevo.', type: 'error' });
    } finally { setCompanyLoading(false); }
  };

  const handleSaveCompanyPhone = async () => {
    if (!user?.uid) return;
    setCompanyPhoneLoading(true); setCompanyPhoneMsg(null);
    try {
      await saveToFirestore(user.uid, { companyPhone });
      setCompanyPhoneMsg({ text: 'Teléfono de empresa guardado.', type: 'ok' });
    } catch {
      setCompanyPhoneMsg({ text: 'Error al guardar.', type: 'error' });
    } finally { setCompanyPhoneLoading(false); }
  };

  const handleSaveCompanyEmail = async () => {
    if (!user?.uid) return;
    setCompanyEmailLoading(true); setCompanyEmailMsg(null);
    try {
      await saveToFirestore(user.uid, { companyEmail });
      setCompanyEmailMsg({ text: 'Correo de empresa guardado.', type: 'ok' });
    } catch {
      setCompanyEmailMsg({ text: 'Error al guardar.', type: 'error' });
    } finally { setCompanyEmailLoading(false); }
  };

  const handleSaveUserName = async () => {
    if (!user?.uid || !auth.currentUser) return;
    setUserNameLoading(true); setUserNameMsg(null);
    try {
      await updateProfile(auth.currentUser, { displayName });
      await saveToFirestore(user.uid, { displayName });
      setUserNameMsg({ text: 'Nombre actualizado correctamente.', type: 'ok' });
    } catch {
      setUserNameMsg({ text: 'Error al actualizar nombre.', type: 'error' });
    } finally { setUserNameLoading(false); }
  };

  const handleSaveUserPhone = async () => {
    if (!user?.uid) return;
    setUserPhoneLoading(true); setUserPhoneMsg(null);
    try {
      await saveToFirestore(user.uid, { userPhone });
      setUserPhoneMsg({ text: 'Teléfono guardado.', type: 'ok' });
    } catch {
      setUserPhoneMsg({ text: 'Error al guardar.', type: 'error' });
    } finally { setUserPhoneLoading(false); }
  };

  const handleSaveUserEmail = async () => {
    if (!user?.uid || !auth.currentUser) return;
    setUserEmailLoading(true); setUserEmailMsg(null);
    try {
      await updateEmail(auth.currentUser, userEmail);
      await saveToFirestore(user.uid, { email: userEmail });
      setUserEmailMsg({ text: 'Correo actualizado. Puede requerir verificación.', type: 'ok' });
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        setUserEmailMsg({ text: 'Necesitas reautenticarte. Cierra sesión e inicia de nuevo para cambiar tu correo.', type: 'error' });
      } else {
        setUserEmailMsg({ text: 'Error al actualizar correo.', type: 'error' });
      }
    } finally { setUserEmailLoading(false); }
  };

  const handleChangePassword = async () => {
    if (!auth.currentUser || !user?.email) return;
    if (newPassword.length < 6) {
      setPwMsg({ text: 'La contraseña debe tener al menos 6 caracteres.', type: 'error' }); return;
    }
    setPwLoading(true); setPwMsg(null);
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);
      setCurrentPassword(''); setNewPassword('');
      setPwMsg({ text: 'Contraseña actualizada correctamente.', type: 'ok' });
    } catch (err: any) {
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setPwMsg({ text: 'La contraseña actual es incorrecta.', type: 'error' });
      } else {
        setPwMsg({ text: 'Error al cambiar contraseña. Intenta de nuevo.', type: 'error' });
      }
    } finally { setPwLoading(false); }
  };

  const handleDeleteAccount = async () => {
    if (!auth.currentUser || !user?.uid) return;
    setDeleteLoading(true);
    try {
      // Delete Firestore document first
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(auth.currentUser);
      // Auth will automatically redirect via onAuthStateChanged
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        alert('Necesitas reautenticarte antes de eliminar la cuenta. Cierra sesión e inicia de nuevo.');
      }
      setDeleteLoading(false);
      setDeleteConfirm(false);
    }
  };

  const TABS = [
    { id: 'cuenta', label: 'Cuenta', icon: User },
    { id: 'pagos', label: 'Pagos y facturas', icon: CreditCard },
    { id: 'metodos', label: 'Métodos de pago', icon: Smartphone },
    { id: 'automatizaciones', label: 'Automatizaciones', icon: Zap },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 max-w-5xl">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Configuraciones</h2>
        <p className="text-sm text-muted-foreground mt-1">Administra tu cuenta, empresa y preferencias</p>
      </div>

      {/* Tabs */}
      <div className="bg-muted/40 border border-border rounded-xl p-1.5 flex gap-1 w-fit flex-wrap">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === tab.id
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}>
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB: CUENTA ─── */}
      {activeTab === 'cuenta' && (
        <div className="space-y-5">

          {/* Empresa */}
          <SectionCard title="Empresa">
            <AvatarUpload
              label="Agregar logotipo"
              note="Formatos: PNG, JPG, JPEG, GIF, WEBP. Tamaño recomendado: 320×320 px."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Nombre de empresa">
                <InputField value={company.name} onChange={e => setCompany(p => ({ ...p, name: e.target.value }))} placeholder="Ej. Inmobiliaria Propiedades S.A." />
              </FormField>
              <FormField label="Principal industria">
                <SelectField value={company.industry} onChange={e => setCompany(p => ({ ...p, industry: e.target.value }))}>
                  <option value="">Selecciona...</option>
                  {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
                </SelectField>
              </FormField>
              <FormField label="Rol profesional">
                <SelectField value={company.role} onChange={e => setCompany(p => ({ ...p, role: e.target.value }))}>
                  <option value="">Selecciona...</option>
                  {ROLES.map(r => <option key={r}>{r}</option>)}
                </SelectField>
              </FormField>
              <FormField label="Personas en la empresa">
                <SelectField value={company.companySize} onChange={e => setCompany(p => ({ ...p, companySize: e.target.value }))}>
                  <option value="">Selecciona...</option>
                  {SIZES.map(s => <option key={s}>{s}</option>)}
                </SelectField>
              </FormField>
              <FormField label="Estado">
                <SelectField value={company.state} onChange={e => setCompany(p => ({ ...p, state: e.target.value }))}>
                  <option value="">Selecciona...</option>
                  {STATES.map(s => <option key={s}>{s}</option>)}
                </SelectField>
              </FormField>
              <FormField label="Municipio / Alcaldía">
                <InputField value={company.municipality} onChange={e => setCompany(p => ({ ...p, municipality: e.target.value }))} placeholder="Ej. San Pedro Garza García" />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="¿Has publicado en EasyBroker, Tokko, Wiggot o Propiedades.com?">
                  <SelectField value={company.previousPlatforms} onChange={e => setCompany(p => ({ ...p, previousPlatforms: e.target.value }))}>
                    <option value="">Selecciona...</option>
                    {PLATFORMS.map(p => <option key={p}>{p}</option>)}
                  </SelectField>
                </FormField>
              </div>
            </div>
            {companyMsg && <SaveFeedback msg={companyMsg.text} type={companyMsg.type} />}
            <ActionButtons onSave={handleSaveCompany} loading={companyLoading} onCancel={() => setCompanyMsg(null)} />
          </SectionCard>

          {/* Teléfono empresa + Correo empresa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <SectionCard title="Teléfono de empresa">
              <div className="space-y-3">
                <FormField label="Código de país">
                  <InputField placeholder="+52" />
                </FormField>
                <FormField label="Número de teléfono">
                  <InputField value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} placeholder="81 0000 0000" type="tel" />
                </FormField>
              </div>
              {companyPhoneMsg && <SaveFeedback msg={companyPhoneMsg.text} type={companyPhoneMsg.type} />}
              <ActionButtons onSave={handleSaveCompanyPhone} loading={companyPhoneLoading} onCancel={() => setCompanyPhoneMsg(null)} label="Continuar" />
            </SectionCard>

            <SectionCard title="Correo empresa">
              <div className="space-y-3">
                <FormField label="Correo de empresa">
                  <InputField value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} type="email" placeholder="empresa@ejemplo.com" />
                </FormField>
              </div>
              {companyEmailMsg && <SaveFeedback msg={companyEmailMsg.text} type={companyEmailMsg.type} />}
              <ActionButtons onSave={handleSaveCompanyEmail} loading={companyEmailLoading} onCancel={() => setCompanyEmailMsg(null)} label="Continuar" />
            </SectionCard>
          </div>

          {/* Usuario */}
          <SectionCard title="Usuario">
            <AvatarUpload
              label="Agregar imagen"
              note="Formatos: PNG, JPG, JPEG, GIF, WEBP. Tamaño recomendado: 320×320 px."
              url={user?.photoURL || undefined}
            />
            <FormField label="Tu nombre completo">
              <InputField value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Juan Pérez" />
            </FormField>
            {userNameMsg && <SaveFeedback msg={userNameMsg.text} type={userNameMsg.type} />}
            <ActionButtons onSave={handleSaveUserName} loading={userNameLoading} onCancel={() => setUserNameMsg(null)} />
          </SectionCard>

          {/* Teléfono usuario + Correo usuario */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <SectionCard title="Teléfono usuario">
              <div className="space-y-3">
                <FormField label="Código de país">
                  <InputField placeholder="+52" />
                </FormField>
                <FormField label="Número de teléfono">
                  <InputField value={userPhone} onChange={e => setUserPhone(e.target.value)} type="tel" placeholder="81 0000 0000" />
                </FormField>
              </div>
              {userPhoneMsg && <SaveFeedback msg={userPhoneMsg.text} type={userPhoneMsg.type} />}
              <ActionButtons onSave={handleSaveUserPhone} loading={userPhoneLoading} onCancel={() => setUserPhoneMsg(null)} label="Continuar" />
            </SectionCard>

            <SectionCard title="Correo usuario">
              <div className="space-y-3">
                <FormField label="Correo electrónico">
                  <InputField value={userEmail} onChange={e => setUserEmail(e.target.value)} type="email" placeholder="tu@correo.com" />
                </FormField>
              </div>
              {userEmailMsg && <SaveFeedback msg={userEmailMsg.text} type={userEmailMsg.type} />}
              <ActionButtons onSave={handleSaveUserEmail} loading={userEmailLoading} onCancel={() => setUserEmailMsg(null)} label="Continuar" />
            </SectionCard>
          </div>

          {/* Contraseña */}
          <SectionCard title="Contraseña">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Contraseña actual">
                <div className="relative">
                  <InputField
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button type="button" onClick={() => setShowCurrentPw(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </FormField>
              <FormField label="Nueva contraseña">
                <div className="relative">
                  <InputField
                    type={showNewPw ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pr-10"
                  />
                  <button type="button" onClick={() => setShowNewPw(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                    {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </FormField>
            </div>
            <div className="mt-3 p-3 bg-muted/40 border border-border rounded-lg flex items-start gap-2">
              <Lock size={14} className="text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">La contraseña debe tener un mínimo de 6 caracteres. Se te pedirá ingresar tu contraseña actual para confirmar el cambio.</p>
            </div>
            {pwMsg && <SaveFeedback msg={pwMsg.text} type={pwMsg.type} />}
            <ActionButtons onSave={handleChangePassword} loading={pwLoading} onCancel={() => { setCurrentPassword(''); setNewPassword(''); setPwMsg(null); }} />
          </SectionCard>

          {/* Eliminar cuenta */}
          <div className="bg-card border border-destructive/30 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-destructive/20 bg-destructive/5">
              <h3 className="text-sm font-bold uppercase tracking-widest text-destructive flex items-center gap-2">
                <ShieldAlert size={14} /> Eliminar cuenta
              </h3>
            </div>
            <div className="p-6">
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed max-w-xl">
                Al presionar <strong>"Eliminar mi cuenta"</strong>, tu información se perderá de manera permanente. Esto incluye todas tus propiedades, interesados, mensajes y configuraciones. Esta acción no se puede deshacer.
              </p>
              <button onClick={() => setDeleteConfirm(true)}
                className="flex items-center gap-2 bg-destructive hover:bg-destructive/80 text-destructive-foreground px-5 py-2.5 rounded-lg text-sm font-bold transition-colors">
                <Trash2 size={14} /> Eliminar mi cuenta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB: PAGOS ─── */}
      {activeTab === 'pagos' && <PaymentsTab />}

      {/* ─── TAB: MÉTODOS DE PAGO ─── */}
      {activeTab === 'metodos' && <PaymentMethodsTab />}

      {/* ─── TAB: AUTOMATIZACIONES ─── */}
      {activeTab === 'automatizaciones' && <AutomationsTab />}

      {/* ─── DELETE CONFIRM MODAL ─── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl p-7 max-w-sm w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle size={28} className="text-destructive" />
            </div>
            <h3 className="text-lg font-extrabold text-center mb-2">¿Eliminar cuenta permanentemente?</h3>
            <p className="text-sm text-muted-foreground text-center mb-5 leading-relaxed">
              Escribe <strong className="text-foreground">ELIMINAR</strong> para confirmar. No hay vuelta atrás.
            </p>
            <input value={deleteInput} onChange={e => setDeleteInput(e.target.value)} placeholder="ELIMINAR"
              className="w-full bg-muted border border-border rounded-lg px-4 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-destructive text-center tracking-widest font-bold" />
            <div className="flex gap-3">
              <button onClick={() => { setDeleteConfirm(false); setDeleteInput(''); }} className="flex-1 h-11 rounded-xl border border-border hover:bg-muted text-sm font-semibold transition-colors">Cancelar</button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteInput !== 'ELIMINAR' || deleteLoading}
                className="flex-1 h-11 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                {deleteLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// Sub-tab components
// ──────────────────────────────────────────────
function PaymentsTab() {
  const invoices = [
    { id: 'INV-2024-001', date: '01 Mar 2024', amount: 999, desc: 'Plan Pro - Mensual' },
    { id: 'INV-2024-002', date: '01 Feb 2024', amount: 999, desc: 'Plan Pro - Mensual' },
    { id: 'INV-2024-003', date: '01 Ene 2024', amount: 999, desc: 'Plan Pro - Mensual' },
  ];
  return (
    <div className="space-y-5">
      <SectionCard title="Suscripción activa">
        <div className="flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <p className="text-2xl font-extrabold">Plan Pro</p>
            <p className="text-sm text-muted-foreground mt-1">Se renueva el 01 de Abril de 2024</p>
            <div className="mt-3">
              <div className="flex justify-between text-xs text-muted-foreground mb-1"><span>Propiedades usadas</span><span>45 / 100</span></div>
              <div className="w-full bg-muted rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: '45%' }}></div></div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-3xl font-extrabold">$999 <span className="text-sm font-normal text-muted-foreground">MXN/mes</span></p>
          </div>
        </div>
        <ActionButtons onSave={() => {}} label="Cambiar plan" />
      </SectionCard>

      <SectionCard title="Historial de facturas">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground uppercase">
              <tr>
                <th className="py-3 text-left">Factura</th>
                <th className="py-3 text-left">Fecha</th>
                <th className="py-3 text-left">Monto</th>
                <th className="py-3 text-left">Estatus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3"><p className="font-medium">{inv.id}</p><p className="text-xs text-muted-foreground">{inv.desc}</p></td>
                  <td className="py-3 text-muted-foreground">{inv.date}</td>
                  <td className="py-3 font-semibold">${inv.amount.toLocaleString()} MXN</td>
                  <td className="py-3"><span className="text-xs bg-emerald-500/10 text-emerald-500 px-2.5 py-1 rounded-full font-semibold">Pagada</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

function PaymentMethodsTab() {
  return (
    <div className="space-y-5">
      <SectionCard title="Tarjeta principal">
        <div className="flex items-center justify-between p-4 border border-border bg-muted/30 rounded-xl mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-8 bg-muted rounded border border-border flex items-center justify-center text-[10px] font-black tracking-wider">VISA</div>
            <div>
              <p className="text-sm font-semibold tracking-widest">•••• •••• •••• 4242</p>
              <p className="text-xs text-muted-foreground">Expira 12/25</p>
            </div>
          </div>
          <span className="text-[10px] uppercase font-bold bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded-full tracking-wider">Principal</span>
        </div>
        <button className="flex items-center gap-2 border border-dashed border-border hover:border-emerald-500 text-muted-foreground hover:text-emerald-500 w-full justify-center py-3 rounded-xl text-sm font-medium transition-all">
          + Añadir tarjeta
        </button>
      </SectionCard>

      <SectionCard title="Datos de facturación">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Razón social"><InputField placeholder="Nombre o empresa" /></FormField>
          <FormField label="RFC"><InputField placeholder="IPR010101AAA" /></FormField>
          <div className="sm:col-span-2">
            <FormField label="Uso de CFDI"><InputField placeholder="G03 - Gastos en general" /></FormField>
          </div>
        </div>
        <ActionButtons onSave={() => {}} label="Guardar datos fiscales" />
      </SectionCard>
    </div>
  );
}

function AutomationsTab() {
  return (
    <SectionCard title="Automatizaciones activas">
      <div className="space-y-3">
        {[
          { title: 'Respuesta automática a nuevos interesados', desc: 'Envía un mensaje cuando alguien se contacte', enabled: false },
          { title: 'Recordatorio de seguimiento', desc: 'Notifica si un interesado lleva más de 3 días sin respuesta', enabled: true },
          { title: 'Reporte semanal por email', desc: 'Recibe un resumen de tu actividad cada lunes', enabled: true },
          { title: 'Alertas de propiedades por vencer', desc: 'Avisa 7 días antes de que venza una publicación', enabled: false },
          { title: 'Sincronización automática con portales', desc: 'Actualiza tus propiedades en portales cada 24h', enabled: false },
        ].map(item => (
          <div key={item.title} className="flex items-center justify-between p-4 bg-muted/40 border border-border rounded-xl hover:bg-muted/70 transition-colors">
            <div className="mr-4">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input type="checkbox" className="sr-only peer" defaultChecked={item.enabled} />
              <div className="w-10 h-5 bg-muted rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 border border-border"></div>
            </label>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
