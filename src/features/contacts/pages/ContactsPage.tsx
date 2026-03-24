import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search, Plus, Filter, ArrowUpDown, Mail, Phone, Eye, Pencil,
  Trash2, X, Loader2, Check, ChevronDown, XCircle, Users
} from 'lucide-react';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import {
  ref, push, update, remove, onValue, query, orderByChild, equalTo, serverTimestamp
} from 'firebase/database';


// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
type SortOption = 'nameAsc' | 'nameDesc' | 'newest' | 'oldest';
interface FilterState {
  status: string;
  stage: string;
  source: string;
}
const EMPTY_FILTERS: FilterState = { status: '', stage: '', source: '' };
const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'nameAsc', label: 'Nombre A–Z' },
  { value: 'nameDesc', label: 'Nombre Z–A' },
  { value: 'newest', label: 'Más recientes' },
  { value: 'oldest', label: 'Más antiguos' },
];
const STATUS_OPTIONS = ['Activo', 'Inactivo', 'Prospecto', 'Cliente'];
const STAGE_OPTIONS = ['Sin contactar', 'Contactado', 'Cita agendada', 'Propuesta', 'Cerrado'];
const SOURCE_OPTIONS = ['Referido', 'Web', 'Portal inmobiliario', 'WhatsApp', 'Otro'];

// ──────────────────────────────────────────────
// Contact form (shared for create / edit)
// ──────────────────────────────────────────────
interface ContactFormData {
  firstName: string; lastName: string;
  email: string; phone: string;
  status: string; stage: string; source: string; notes: string;
}
const EMPTY_FORM: ContactFormData = {
  firstName: '', lastName: '', email: '', phone: '',
  status: 'Activo', stage: 'Sin contactar', source: '', notes: ''
};

function ContactModal({
  open, onClose, onSave, initial, title
}: {
  open: boolean; onClose: () => void;
  onSave: (d: ContactFormData) => Promise<void>;
  initial?: ContactFormData; title: string;
}) {
  const [form, setForm] = useState<ContactFormData>(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setForm(initial || EMPTY_FORM); setError(''); }
  }, [open, initial]);

  const handleSave = async () => {
    if (!form.firstName.trim()) { setError('El nombre es obligatorio.'); return; }
    setSaving(true); setError('');
    try {
      await onSave(form);
      onClose();
    } catch {
      setError('Error al guardar. Intenta de nuevo.');
    } finally { setSaving(false); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
          <h3 className="font-bold text-base">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Nombre *</label>
              <input value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))}
                placeholder="Juan" className="crm-input w-full" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Apellido</label>
              <input value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))}
                placeholder="Pérez" className="crm-input w-full" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Correo electrónico</label>
            <input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              type="email" placeholder="juan@ejemplo.com" className="crm-input w-full" />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Teléfono</label>
            <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              type="tel" placeholder="+52 81 0000 0000" className="crm-input w-full" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Estado</label>
              <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} className="crm-input w-full">
                {STATUS_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Etapa</label>
              <select value={form.stage} onChange={e => setForm(p => ({ ...p, stage: e.target.value }))} className="crm-input w-full">
                {STAGE_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Fuente</label>
              <select value={form.source} onChange={e => setForm(p => ({ ...p, source: e.target.value }))} className="crm-input w-full">
                <option value="">—</option>
                {SOURCE_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Notas</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              placeholder="Notas sobre el contacto..." rows={3}
              className="crm-input w-full resize-none" />
          </div>
          {error && <p className="text-xs text-destructive font-medium">✕ {error}</p>}
        </div>
        <div className="flex gap-3 px-6 py-4 border-t border-border bg-muted/10">
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Delete confirm modal
// ──────────────────────────────────────────────
function DeleteModal({ open, name, onClose, onConfirm, loading }: {
  open: boolean; name: string; onClose: () => void;
  onConfirm: () => void; loading: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 p-6 text-center">
        <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
          <Trash2 size={24} className="text-destructive" />
        </div>
        <h3 className="font-bold text-base mb-1">¿Eliminar contacto?</h3>
        <p className="text-sm text-muted-foreground mb-6">Se eliminará a <strong>{name}</strong> de forma permanente. Esta acción no se puede deshacer.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-10 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors">Cancelar</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Detail modal
// ──────────────────────────────────────────────
function DetailModal({ contact, onClose }: { contact: any; onClose: () => void }) {
  if (!contact) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
          <h3 className="font-bold">Ficha del contacto</h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">
              {contact.firstName?.[0] || '?'}{contact.lastName?.[0] || ''}
            </div>
            <div>
              <p className="font-bold text-lg">{contact.firstName} {contact.lastName}</p>
              <div className="flex gap-2 mt-1 flex-wrap">
                {contact.status && <span className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">{contact.status}</span>}
                {contact.stage && <span className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{contact.stage}</span>}
              </div>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            {contact.email && <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
              <Mail size={14} className="text-muted-foreground shrink-0" />
              <span>{contact.email}</span>
            </div>}
            {contact.phone && <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-lg">
              <Phone size={14} className="text-muted-foreground shrink-0" />
              <span>{contact.phone}</span>
            </div>}
            {contact.source && <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
              <span className="text-muted-foreground">Fuente:</span>
              <span className="font-medium">{contact.source}</span>
            </div>}
            {contact.notes && <div className="p-3 bg-muted/40 rounded-lg">
              <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Notas</p>
              <p className="text-sm">{contact.notes}</p>
            </div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────
// Main Page
// ──────────────────────────────────────────────
export default function ContactsPage() {
  const { user } = useAuthStore();
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search / Filter / Sort
  const [searchTerm, setSearchTerm] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [editContact, setEditContact] = useState<any | null>(null);
  const [detailContact, setDetailContact] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setFiltersOpen(false);
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Firestore realtime subscription
  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const q = query(
      ref(db, 'contacts'),
      orderByChild('ownerId'),
      equalTo(user.uid)
    );
    const unsub = onValue(q, (snap) => {
      const data = snap.val() || {};
      const docs = Object.entries(data)
        .map(([id, val]: any) => ({ id, ...val }))
        .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
      setContacts(docs);
      setLoading(false);
    }, (err) => {
      console.warn('Contacts subscription error:', err);
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid]);

  const handleCreate = useCallback(async (form: ContactFormData) => {
    if (!user?.uid) return;
    await push(ref(db, 'contacts'), {
      ...form,
      emails: form.email ? [form.email] : [],
      phones: form.phone ? [form.phone] : [],
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setAddOpen(false);
    showToast('Contacto creado exitosamente.');
  }, [user?.uid]);

  const handleUpdate = useCallback(async (form: ContactFormData) => {
    if (!editContact?.id) return;
    await update(ref(db, `contacts/${editContact.id}`), {
      ...form,
      emails: form.email ? [form.email] : [],
      phones: form.phone ? [form.phone] : [],
      updatedAt: serverTimestamp(),
    });
    setEditContact(null);
    showToast('Contacto actualizado correctamente.');
  }, [editContact?.id]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    setDeleteLoading(true);
    try {
      await remove(ref(db, `contacts/${deleteTarget.id}`));
      setDeleteTarget(null);
      showToast('Contacto eliminado.');
    } finally { setDeleteLoading(false); }
  }, [deleteTarget?.id]);

  // Filter + search + sort
  const processed = contacts
    .filter(c => {
      if (filters.status && c.status !== filters.status) return false;
      if (filters.stage && c.stage !== filters.stage) return false;
      if (filters.source && c.source !== filters.source) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q)
      );
    })
    .sort((a, b) => {
      if (sort === 'nameAsc') return `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      if (sort === 'nameDesc') return `${b.firstName} ${b.lastName}`.localeCompare(`${a.firstName} ${a.lastName}`);
      if (sort === 'oldest') {
        const ta = a.createdAt?.seconds || 0; const tb = b.createdAt?.seconds || 0;
        return ta - tb;
      }
      // newest (default)
      const ta = a.createdAt?.seconds || 0; const tb = b.createdAt?.seconds || 0;
      return tb - ta;
    });

  const hasFilters = filters.status || filters.stage || filters.source;
  const activeSort = SORT_OPTIONS.find(s => s.value === sort);
  const countLabel = searchTerm || hasFilters
    ? `${processed.length} resultado${processed.length !== 1 ? 's' : ''}`
    : `${contacts.length} contacto${contacts.length !== 1 ? 's' : ''}`;

  const makeEditForm = (c: any): ContactFormData => ({
    firstName: c.firstName || '', lastName: c.lastName || '',
    email: c.email || (c.emails?.[0] || ''),
    phone: c.phone || (c.phones?.[0] || ''),
    status: c.status || 'Activo', stage: c.stage || 'Sin contactar',
    source: c.source || '', notes: c.notes || '',
  });

  // Stage badge color
  const stageColor = (stage: string) => {
    const map: Record<string, string> = {
      'Sin contactar': 'bg-muted text-muted-foreground',
      'Contactado': 'bg-blue-500/10 text-blue-500',
      'Cita agendada': 'bg-purple-500/10 text-purple-500',
      'Propuesta': 'bg-orange-500/10 text-orange-500',
      'Cerrado': 'bg-emerald-500/10 text-emerald-500',
    };
    return map[stage] || 'bg-muted text-muted-foreground';
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Contactos</h2>
          <p className="text-sm text-muted-foreground">Gestiona tu agenda de clientes e interesados</p>
        </div>
        <button onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 rounded-lg text-sm font-semibold transition-colors">
          <Plus size={16} /> Agregar Contacto
        </button>
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row gap-3 bg-card border border-border p-3 rounded-xl shadow-sm">
        {/* Search */}
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre, email o teléfono..."
            className="w-full h-10 bg-muted/50 border border-border rounded-lg pl-9 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
              <XCircle size={16} />
            </button>
          )}
        </div>

        <div className="flex gap-2 shrink-0">
          {/* Count */}
          <div className="hidden sm:flex items-center px-3 text-sm text-muted-foreground font-medium bg-muted/50 rounded-lg border border-border whitespace-nowrap">
            {countLabel}
          </div>

          {/* Filters */}
          <div className="relative" ref={filterRef}>
            <button onClick={() => { setFiltersOpen(p => !p); setSortOpen(false); }}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-lg border text-sm font-medium transition-colors ${hasFilters ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-muted/50 border-border text-foreground hover:bg-muted'}`}>
              <Filter size={15} />
              Filtros
              {hasFilters && <span className="w-2 h-2 rounded-full bg-primary"></span>}
              <ChevronDown size={13} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
            </button>

            {filtersOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 bg-card border border-border rounded-xl shadow-2xl p-4 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
                <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Filtrar por</h4>
                {[
                  { label: 'Estado', key: 'status', options: STATUS_OPTIONS },
                  { label: 'Etapa', key: 'stage', options: STAGE_OPTIONS },
                  { label: 'Fuente / Origen', key: 'source', options: SOURCE_OPTIONS },
                ].map(({ label, key, options }) => (
                  <div key={key}>
                    <label className="text-xs text-muted-foreground block mb-1">{label}</label>
                    <select
                      value={(filters as any)[key]}
                      onChange={e => setFilters(p => ({ ...p, [key]: e.target.value }))}
                      className="w-full h-9 bg-muted/50 border border-border rounded-lg px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary">
                      <option value="">Todos</option>
                      {options.map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div className="flex gap-2 pt-2 border-t border-border">
                  <button onClick={() => setFilters(EMPTY_FILTERS)}
                    className="flex-1 h-9 rounded-lg border border-border text-sm text-muted-foreground hover:bg-muted transition-colors">
                    Limpiar
                  </button>
                  <button onClick={() => setFiltersOpen(false)}
                    className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sort */}
          <div className="relative" ref={sortRef}>
            <button onClick={() => { setSortOpen(p => !p); setFiltersOpen(false); }}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-border bg-muted/50 text-sm font-medium hover:bg-muted transition-colors">
              <ArrowUpDown size={15} />
              <span className="hidden sm:inline">{activeSort?.label || 'Ordenar'}</span>
              <ChevronDown size={13} className={`transition-transform ${sortOpen ? 'rotate-180' : ''}`} />
            </button>

            {sortOpen && (
              <div className="absolute right-0 top-12 z-50 w-48 bg-card border border-border rounded-xl shadow-2xl py-1 animate-in slide-in-from-top-2 fade-in duration-200">
                {SORT_OPTIONS.map(o => (
                  <button key={o.value} onClick={() => { setSort(o.value); setSortOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center justify-between ${sort === o.value ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-muted text-foreground'}`}>
                    {o.label}
                    {sort === o.value && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile count */}
      <p className="sm:hidden text-sm text-muted-foreground font-medium">{countLabel}</p>

      {/* ── Table ── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-5 py-3.5 font-medium">Nombre</th>
                <th className="px-5 py-3.5 font-medium hidden md:table-cell">Contacto</th>
                <th className="px-5 py-3.5 font-medium hidden lg:table-cell">Etapa</th>
                <th className="px-5 py-3.5 font-medium hidden xl:table-cell">Fuente</th>
                <th className="px-5 py-3.5 font-medium hidden lg:table-cell">Registro</th>
                <th className="px-5 py-3.5 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="py-14 text-center">
                  <Loader2 size={22} className="animate-spin text-muted-foreground mx-auto" />
                </td></tr>
              )}

              {!loading && processed.length === 0 && (
                <tr><td colSpan={6} className="py-16 text-center">
                  <Users size={40} className="text-muted-foreground/40 mx-auto mb-3" />
                  <p className="font-semibold text-muted-foreground">
                    {searchTerm || hasFilters
                      ? 'No hay información relacionada con la búsqueda'
                      : 'Sin contactos todavía'}
                  </p>
                  {!searchTerm && !hasFilters && (
                    <button onClick={() => setAddOpen(true)} className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors">
                      <Plus size={14} /> Agregar primer contacto
                    </button>
                  )}
                  {(searchTerm || hasFilters) && (
                    <button onClick={() => { setSearchTerm(''); setFilters(EMPTY_FILTERS); }}
                      className="mt-3 text-sm text-primary hover:underline flex items-center gap-1 mx-auto">
                      <X size={13} /> Limpiar búsqueda y filtros
                    </button>
                  )}
                </td></tr>
              )}

              {!loading && processed.map(contact => (
                <tr key={contact.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                        {contact.firstName?.[0] || '?'}{contact.lastName?.[0] || ''}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{contact.firstName} {contact.lastName}</p>
                        {contact.status && (
                          <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wide">{contact.status}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 hidden md:table-cell">
                    <div className="space-y-1">
                      {contact.email && <div className="flex items-center gap-1.5 text-muted-foreground text-xs"><Mail size={12} />{contact.email}</div>}
                      {contact.phone && <div className="flex items-center gap-1.5 text-muted-foreground text-xs"><Phone size={12} />{contact.phone}</div>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 hidden lg:table-cell">
                    {contact.stage && (
                      <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${stageColor(contact.stage)}`}>{contact.stage}</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 hidden xl:table-cell text-muted-foreground text-xs">{contact.source || '—'}</td>
                  <td className="px-5 py-3.5 hidden lg:table-cell text-muted-foreground text-xs">
                    {contact.createdAt?.seconds
                      ? new Date(contact.createdAt.seconds * 1000).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setDetailContact(contact)} title="Ver detalle"
                        className="p-2 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => setEditContact(contact)} title="Editar"
                        className="p-2 rounded-md text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeleteTarget(contact)} title="Eliminar"
                        className="p-2 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modals ── */}
      <ContactModal
        open={addOpen} title="Nuevo contacto"
        onClose={() => setAddOpen(false)}
        onSave={handleCreate}
      />
      <ContactModal
        open={!!editContact} title="Editar contacto"
        onClose={() => setEditContact(null)}
        onSave={handleUpdate}
        initial={editContact ? makeEditForm(editContact) : undefined}
      />
      <DetailModal contact={detailContact} onClose={() => setDetailContact(null)} />
      <DeleteModal
        open={!!deleteTarget}
        name={deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}` : ''}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
      />
      {toast && (
        <div className="fixed bottom-4 right-4 z-[200] bg-foreground text-background px-4 py-3 rounded-lg shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-5 font-medium text-sm">
          <Check size={16} className="text-emerald-500" />
          {toast}
        </div>
      )}
    </div>
  );
}
