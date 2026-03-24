import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Sparkles, MapPin, UserPlus, X, Check, ImagePlus, XCircle } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { ref, push, set, serverTimestamp, onValue, get } from 'firebase/database';
import { uploadImage } from '@/lib/cloudinary';

// Fix leaflet default icon
const DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

import { ESTADOS, ESTADOS_MUNICIPIOS } from '@/lib/catalog';

const SECTORES = ['Residencial', 'Residencial Plus', 'Residencial Premiere', 'Interés social', 'Comercial', 'Industrial'];
const TIPOS = ['Casa', 'Departamento', 'Local Comercial', 'Oficina', 'Terreno', 'Bodega', 'Penthouse', 'Cabaña'];

const AMENITIES = [
  'Cocina equipada', 'Jardín amplio', 'Cochera doble', 
  'Seguridad 24/7', 'Casa Club', 'Alberca', 
  'Gimnasio', 'Área de asador', 'Balcón/Terraza', 'Cuarto de servicio',
  'Acabados de lujo', 'Amueblado'
];

// ──────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <div className="h-px bg-border mt-2" />
      </div>
      {children}
    </div>
  );
}

function FLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="text-sm font-medium text-foreground block mb-1.5">
      {children}{required && <span className="text-destructive ml-0.5">*</span>}
    </label>
  );
}

function FInput({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props}
      className="w-full h-11 bg-muted/40 border border-border rounded-lg px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all" />
  );
}

function FSelect({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props}
      className="w-full h-11 bg-muted/40 border border-border rounded-lg px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all appearance-none cursor-pointer">
      {children}
    </select>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-foreground">{label}</span>
      <button type="button" onClick={() => onChange(!checked)}
        className={`relative w-12 h-6 rounded-full transition-all ${checked ? 'bg-emerald-500' : 'bg-muted border border-border'}`}>
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${checked ? 'left-6' : 'left-0.5'}`} />
      </button>
      <span className={`text-xs font-semibold ${checked ? 'text-emerald-500' : 'text-muted-foreground'}`}>{checked ? 'Sí' : 'No'}</span>
    </div>
  );
}

function LocationMarker({ position, setPosition }: { position: L.LatLng; setPosition: (p: L.LatLng) => void }) {
  useMapEvents({
    click(e: L.LeafletMouseEvent) { setPosition(e.latlng); },
  });
  return <Marker position={position} draggable={true} eventHandlers={{ dragend: (e: any) => setPosition((e.target as L.Marker).getLatLng()) }} />;
}

// ──────────────────────────────────────────────
// Form state
// ──────────────────────────────────────────────
interface FormState {
  // Ubicación
  estado: string; municipio: string; colonia: string; cp: string;
  calle: string; noExt: string; noInt: string; mostrarCalle: boolean;
  zona: string; referencia: string;
  // Mapa
  lat: number; lng: number; mostrarGeo: boolean;
  // Características
  sector: string; tipo: string;
  // Operación
  compartirComision: boolean; acuerdoExclusividad: boolean;
  venta: boolean; renta: boolean; alojamiento: boolean; remate: boolean;
  // Título / Descripción
  titulo: string; descripcion: string; descripcionPrivada: string;
  // Info confidencial
  dueno: string;
  // Precio
  precio: string; area: string; recamaras: string; banos: string;
  features: string[];
  webEnabled?: boolean;
  subdomain?: string;
}

const INITIAL: FormState = {
  estado: '', municipio: '', colonia: '', cp: '',
  calle: '', noExt: '', noInt: '', mostrarCalle: true,
  zona: '', referencia: '',
  lat: 25.6866, lng: -100.3161, mostrarGeo: true,
  sector: '', tipo: '',
  compartirComision: true, acuerdoExclusividad: false,
  venta: false, renta: false, alojamiento: false, remate: false,
  titulo: '', descripcion: '', descripcionPrivada: '',
  dueno: '',
  precio: '', area: '', recamaras: '', banos: '',
  features: [],
  webEnabled: false,
  subdomain: '',
};

// ──────────────────────────────────────────────
// Main component
// ──────────────────────────────────────────────
export default function PropertyFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuthStore();

  const [form, setForm] = useState<FormState>(INITIAL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadingData, setLoadingData] = useState(!!id);
  const [mapPosition, setMapPosition] = useState<L.LatLng>(new L.LatLng(25.6866, -100.3161));
  const [images, setImages] = useState<any[]>([]);

  // Dynamic Lists for Municipio based on Estado
  const municipiosList = form.estado ? (ESTADOS_MUNICIPIOS[form.estado] || []) : [];

  const [addContactOpen, setAddContactOpen] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [contactForm, setContactForm] = useState({ firstName: '', lastName: '', phone: '', email: '' });

  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugError, setSlugError] = useState('');

  const slugify = (str: string) => {
    return str.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const setFormValue = (field: keyof FormState, value: any) =>
    setForm(p => ({ ...p, [field]: value }));

  useEffect(() => {
    if (form.webEnabled && !form.subdomain && form.titulo) {
       setFormValue('subdomain', slugify(form.titulo));
    }
  }, [form.webEnabled, form.titulo, form.subdomain]);

  useEffect(() => {
    if (!form.webEnabled || !form.subdomain) {
      setSlugError('');
      return;
    }
    const checkSlug = async () => {
      setCheckingSlug(true);
      try {
        const snap = await get(ref(db, 'properties'));
        let isTaken = false;
        if (snap.exists()) {
          const props = snap.val();
          for (const [key, p] of Object.entries<any>(props)) {
            if (p.subdomain === form.subdomain && key !== id) {
              isTaken = true;
              break;
            }
          }
        }
        setSlugError(isTaken ? 'Este subdominio ya está en uso. Por favor elige otro.' : '');
      } catch(e) { console.error(e) }
      finally { setCheckingSlug(false); }
    };
    
    const t = setTimeout(checkSlug, 500);
    return () => clearTimeout(t);
  }, [form.subdomain, form.webEnabled, id]);

  useEffect(() => {
    if (!id) return;
    const unsub = onValue(ref(db, `properties/${id}`), snap => {
      if (snap.exists()) {
        const val = snap.val();
        setForm({
          estado: val.estado || '', municipio: val.municipio || '', colonia: val.colonia || '', cp: val.cp || '',
          calle: val.calle || '', noExt: val.noExt || '', noInt: val.noInt || '', mostrarCalle: val.mostrarCalle ?? true,
          zona: val.zona || '', referencia: val.referencia || '',
          lat: val.lat || 25.6866, lng: val.lng || -100.3161, mostrarGeo: val.mostrarGeo ?? true,
          sector: val.sector || '', tipo: val.tipo || '',
          compartirComision: val.compartirComision ?? true, acuerdoExclusividad: val.acuerdoExclusividad ?? false,
          venta: val.venta ?? false, renta: val.renta ?? false, alojamiento: val.alojamiento ?? false, remate: val.remate ?? false,
          titulo: val.titulo || '', descripcion: val.descripcion || '', descripcionPrivada: val.descripcionPrivada || '',
          dueno: val.dueno || '',
          precio: val.precio?.toString() || '', area: val.area?.toString() || '', recamaras: val.bedrooms?.toString() || '', banos: val.bathrooms?.toString() || '',
          features: val.features || [],
          webEnabled: val.webEnabled ?? false,
          subdomain: val.subdomain || '',
        });
        if (val.lat && val.lng) setMapPosition(new L.LatLng(val.lat, val.lng));
        if (val.images && Array.isArray(val.images)) {
          setImages(val.images.map((img: any) => ({
             preview: img.url || img, url: img.url || img, publicId: img.publicId, ...img
          })));
        }
      }
      setLoadingData(false);
    }, { onlyOnce: true });
    return () => unsub();
  }, [id]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const newImages = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveContact = async () => {
    if (!contactForm.firstName.trim()) { setError('El nombre del contacto es obligatorio.'); return; }
    if (!user?.uid) return;
    setAddingContact(true); setError('');
    try {
      const payload = {
        firstName: contactForm.firstName,
        lastName: contactForm.lastName,
        phone: contactForm.phone,
        email: contactForm.email,
        phones: contactForm.phone ? [contactForm.phone] : [],
        emails: contactForm.email ? [contactForm.email] : [],
        status: 'Activo', stage: 'Sin contactar', source: 'Propiedad',
        ownerId: user.uid,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      };
      await push(ref(db, 'contacts'), payload);
      const fullName = `${contactForm.firstName} ${contactForm.lastName}`.trim();
      setFormValue('dueno', fullName);
      setAddContactOpen(false);
      setContactForm({ firstName: '', lastName: '', phone: '', email: '' });
    } catch {
      setError('Error al guardar el contacto.');
    } finally { setAddingContact(false); }
  };

  const handleSave = async () => {
    if (!form.estado || !form.municipio || !form.colonia || !form.calle || !form.noExt) {
      setError('Completa los campos obligatorios de Ubicación.');
      return;
    }
    if (form.webEnabled && (!form.subdomain || slugError)) {
      setError('Corrige el error en el subdominio de la página web antes de continuar.');
      return;
    }
    if (!user?.uid) return;
    setSaving(true); setError('');
    try {
      const uploadedImages = [];
      if (images.length > 0) {
        for (const img of images) {
          if (img.file) {
            try {
              const res = await uploadImage(img.file);
              uploadedImages.push({
                url: res.secure_url,
                publicId: res.public_id,
                width: res.width,
                height: res.height
              });
            } catch (err) {
              console.error('Error uploading image', err);
              throw new Error('No se pudo subir una imagen a Cloudinary. Revisa tu TU_CLOUD_NAME y el UPLOAD_PRESET en el archivo .env');
            }
          } else {
             uploadedImages.push({ url: img.url, publicId: img.publicId, width: img.width, height: img.height });
          }
        }
      }

      const payload: any = {
        title: form.titulo,
        type: form.tipo?.toLowerCase() === 'casa' ? 'house'
          : form.tipo?.toLowerCase() === 'departamento' ? 'apartment'
          : form.tipo?.toLowerCase() === 'terreno' ? 'land' : 'commercial',
        status: 'available', // Default status, as 'form.estatus' is not present
        price: Number(form.precio) || 0,
        address: `${form.calle} ${form.noExt}${form.noInt ? ' Int.' + form.noInt : ''}`,
        state: form.estado,
        municipio: form.municipio,
        colonia: form.colonia,
        zip: form.cp,
        bedrooms: Number(form.recamaras) || 0,
        bathrooms: Number(form.banos) || 0,
        area: Number(form.area) || 0,
        lotArea: 0, // Assuming no specific field for lotArea, defaulting to 0
        description: form.descripcion,
        privateDescription: form.descripcionPrivada,
        features: form.features,
        lat: mapPosition.lat,
        lng: mapPosition.lng,
        ownerId: user?.uid,
        agencyId: user?.agencyId || user?.uid,
        venta: !!form.venta,
        renta: !!form.renta,
        alojamiento: !!form.alojamiento,
        remate: !!form.remate,
        webEnabled: !!form.webEnabled,
        subdomain: form.webEnabled && form.subdomain ? form.subdomain : null,
        updatedAt: serverTimestamp(),
      };
      
      if (uploadedImages.length > 0) {
        payload.images = uploadedImages;
      } else if (images.length > 0) {
        payload.images = images.map(i => ({ url: i.url, publicId: i.publicId, width: i.width, height: i.height }));
      }

      if (id) {
        // Update existing property
        await set(ref(db, `properties/${id}`), payload);
      } else {
        payload.sku = `PROP-${Math.floor(100000 + Math.random() * 900000)}`;
        payload.createdAt = serverTimestamp();
        const newRef = push(ref(db, 'properties'));
        await set(newRef, payload);
      }
      
      navigate('/properties');
    } catch (e: any) {
      setError(e.message || 'Error al guardar la propiedad. Intenta de nuevo.');
      console.error(e);
    } finally { setSaving(false); }
  };

  if (loadingData) {
    return <div className="flex h-[80vh] items-center justify-center"><Loader2 size={36} className="animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-in fade-in duration-300">
      {/* Sticky header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border py-3 mb-6 flex items-center gap-4">
        <button onClick={() => navigate('/properties')}
          className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors">
          <ArrowLeft size={18} />
        </button>
        <h2 className="text-xl font-extrabold tracking-tight flex-1">{id ? 'Editar propiedad' : 'Agregar propiedad'}</h2>
      </div>

      <div className="space-y-10">

        {/* ── SECCIÓN: Ubicación ── */}
        <Section title="Ubicación">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FLabel required>Estado</FLabel>
              <FSelect value={form.estado} onChange={e => setFormValue('estado', e.target.value)}>
                <option value="">Selecciona un estado</option>
                {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
              </FSelect>
            </div>
            <div>
              <FLabel required>Municipio/Alcaldía</FLabel>
              <div className="relative">
                {municipiosList.length > 0 ? (
                  <FSelect
                    value={form.municipio}
                    onChange={e => setFormValue('municipio', e.target.value)}
                    disabled={!form.estado}
                    className={`w-full h-11 bg-muted/40 border border-border rounded-lg px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all appearance-none cursor-pointer disabled:opacity-50`}
                  >
                    <option value="">Selecciona un municipio</option>
                    {municipiosList.map(m => <option key={m} value={m}>{m}</option>)}
                  </FSelect>
                ) : (
                  <FInput 
                    value={form.municipio} 
                    onChange={e => setFormValue('municipio', e.target.value)} 
                    placeholder="Escribe el municipio" 
                    disabled={!form.estado}
                  />
                )}
              </div>
            </div>
            <div>
              <FLabel required>Colonia/Asentamiento</FLabel>
              <div className="relative">
                <FInput 
                  value={form.colonia} 
                  onChange={e => setFormValue('colonia', e.target.value)} 
                  placeholder="Escribe la colonia" 
                  disabled={!form.municipio}
                />
              </div>
            </div>
            <div>
              <FLabel required>Código postal</FLabel>
              <FInput value={form.cp} onChange={e => setFormValue('cp', e.target.value)} placeholder="66220" maxLength={5} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <FLabel required>Calle</FLabel>
              <FInput value={form.calle} onChange={e => setFormValue('calle', e.target.value)} />
            </div>
            <div>
              <FLabel required>No. exterior</FLabel>
              <FInput value={form.noExt} onChange={e => setFormValue('noExt', e.target.value)} />
            </div>
            <div>
              <FLabel>No. interior</FLabel>
              <FInput value={form.noInt} onChange={e => setFormValue('noInt', e.target.value)} placeholder="Opcional" />
            </div>
          </div>

          <Toggle checked={form.mostrarCalle} onChange={v => setFormValue('mostrarCalle', v)} label="Mostrar calle" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FLabel>Zona</FLabel>
              <FInput value={form.zona} onChange={e => setFormValue('zona', e.target.value)} placeholder="Ej. Norte, Zona Tec" />
            </div>
            <div>
              <FLabel>Referencia</FLabel>
              <FInput value={form.referencia} onChange={e => setFormValue('referencia', e.target.value)} placeholder="Ej. Cerca de Hospital" />
            </div>
          </div>
        </Section>

        {/* ── SECCIÓN: Mapa ── */}
        <Section title="Mapa">
          <p className="text-sm text-muted-foreground italic">
            Siempre tienes la opción de mover manualmente el marcador en el mapa. Solo necesitas seleccionarlo y arrastrarlo hasta la ubicación que desees.
          </p>
          <div className="rounded-xl overflow-hidden border border-border h-72 relative z-0">
            <MapContainer center={[mapPosition.lat, mapPosition.lng] as any} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
              <LocationMarker position={mapPosition} setPosition={setMapPosition} />
            </MapContainer>
            <div className="absolute top-2 right-2 z-[1000] bg-background/90 backdrop-blur text-xs px-2.5 py-1.5 rounded-lg shadow border border-border flex items-center gap-1.5 text-foreground font-medium">
              <MapPin size={13} className="text-emerald-500" /> Haz clic para fijar ubicación
            </div>
          </div>
          <Toggle checked={form.mostrarGeo} onChange={v => setFormValue('mostrarGeo', v)} label="Mostrar geolocalización" />
        </Section>

        {/* ── SECCIÓN: Características ── */}
        <Section title="Características">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FLabel required>Sector</FLabel>
              <FSelect value={form.sector} onChange={e => setFormValue('sector', e.target.value)}>
                <option value="">Selecciona...</option>
                {SECTORES.map(s => <option key={s}>{s}</option>)}
              </FSelect>
            </div>
            <div>
              <FLabel required>Tipo de propiedad</FLabel>
              <FSelect value={form.tipo} onChange={e => setFormValue('tipo', e.target.value)}>
                <option value="">Selecciona...</option>
                {TIPOS.map(t => <option key={t}>{t}</option>)}
              </FSelect>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FLabel>Precio (MXN)</FLabel>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                <input value={form.precio} onChange={e => setFormValue('precio', e.target.value)} type="number" placeholder="0"
                  className="w-full h-11 bg-muted/40 border border-border rounded-lg pl-7 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500" />
              </div>
            </div>
            <div>
              <FLabel>Área (m²)</FLabel>
              <FInput value={form.area} onChange={e => setFormValue('area', e.target.value)} type="number" placeholder="0" />
            </div>
            <div>
              <FLabel>Recámaras</FLabel>
              <FInput value={form.recamaras} onChange={e => setFormValue('recamaras', e.target.value)} type="number" placeholder="0" />
            </div>
          </div>
        </Section>

        {/* ── SECCIÓN: Amenidades ── */}
        <Section title="Amenidades">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {AMENITIES.map(amenity => (
              <label key={amenity} className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors ${form.features.includes(amenity) ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 font-medium' : 'border-border bg-muted/40 hover:bg-muted text-foreground'}`}>
                <input type="checkbox" className="hidden" 
                   checked={form.features.includes(amenity)}
                   onChange={(e) => {
                      if (e.target.checked) setFormValue('features', [...form.features, amenity]);
                      else setFormValue('features', form.features.filter(f => f !== amenity));
                   }} />
                {form.features.includes(amenity) && <Check size={16} className="text-emerald-500" />}
                <span className="text-sm">{amenity}</span>
              </label>
            ))}
          </div>
        </Section>

        {/* ── SECCIÓN: Operación ── */}
        <Section title="Operación">
          <div className="space-y-4">
            <Toggle checked={form.compartirComision} onChange={v => setFormValue('compartirComision', v)} label="Compartir comisión" />
            <Toggle checked={form.acuerdoExclusividad} onChange={v => setFormValue('acuerdoExclusividad', v)} label="Acuerdo de exclusividad" />
          </div>
          <div className="space-y-3 mt-4">
            {(['Venta', 'Renta', 'Alojamiento', 'Remate'] as const).map(op => {
              const key = op.toLowerCase() as 'venta' | 'renta' | 'alojamiento' | 'remate';
              return (
                <label key={op} className="flex items-center gap-3 cursor-pointer group">
                  <input type="checkbox" checked={form[key]} onChange={e => setFormValue(key, e.target.checked)}
                    className="w-5 h-5 rounded border-border bg-muted accent-emerald-500 cursor-pointer" />
                  <span className="text-sm text-foreground group-hover:text-emerald-500 transition-colors">{op}</span>
                </label>
              );
            })}
          </div>
        </Section>

        {/* ── SECCIÓN: Responsable ── */}
        <Section title="Responsable">
          <div>
            <FLabel required>Usuario</FLabel>
            <FSelect defaultValue="">
              <option value={user?.uid || ''}>{user?.displayName || user?.email || 'Mi cuenta'}</option>
            </FSelect>
          </div>
        </Section>

        {/* ── SECCIÓN: Título ── */}
        <Section title="Título">
          <div>
            <FInput value={form.titulo} onChange={e => setFormValue('titulo', e.target.value)}
              placeholder="Escribe hasta 100 caracteres" maxLength={100} />
            <p className="text-xs text-muted-foreground mt-1 text-right">{form.titulo.length} / 100</p>
          </div>
        </Section>

        {/* ── SECCIÓN: Descripción ── */}
        <Section title="Descripción">
          <div className="relative">
            <textarea value={form.descripcion} onChange={e => setFormValue('descripcion', e.target.value)}
              placeholder="Escribe hasta 3500 caracteres" maxLength={3500} rows={7}
              className="w-full bg-muted/40 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all resize-none" />
            <div className="flex items-center justify-between mt-2">
              <button type="button"
                className="flex items-center gap-1.5 text-muted-foreground text-xs hover:text-emerald-500 transition-colors disabled:opacity-40"
                disabled>
                <Sparkles size={13} /> Generar con IA
              </button>
              <span className="text-xs text-muted-foreground">{form.descripcion.length} / 3500</span>
            </div>
            {form.descripcion.length === 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Revisa la descripción y título generado por la IA y asegúrate de que cumple con tus necesidades antes de finalizar la carga del inmueble.
              </p>
            )}
          </div>

          <div>
            <FLabel>Descripción privada <span className="text-muted-foreground font-normal">(visible para tu equipo)</span></FLabel>
            <textarea value={form.descripcionPrivada} onChange={e => setFormValue('descripcionPrivada', e.target.value)}
              placeholder="Escribe hasta 3500 caracteres" maxLength={3500} rows={4}
              className="w-full bg-muted/40 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all resize-none" />
            <p className="text-xs text-muted-foreground mt-1 text-right">{form.descripcionPrivada.length} / 3500</p>
          </div>
        </Section>

        {/* ── SECCIÓN: Información Confidencial ── */}
        <Section title="Información Confidencial">
          <div>
            <FLabel>Dueño</FLabel>
            <div className="relative">
              <input value={form.dueno} onChange={e => setFormValue('dueno', e.target.value)}
                placeholder="Escribe 3 o más caracteres"
                className="w-full h-11 bg-muted/40 border border-border rounded-lg px-4 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all" />
            </div>
            <button onClick={() => setAddContactOpen(true)} type="button" className="flex items-center gap-1.5 text-emerald-500 text-sm font-semibold hover:text-emerald-400 mt-2 transition-colors">
              <UserPlus size={14} /> Agregar nuevo contacto
            </button>
          </div>
        </Section>

        {/* ── SECCIÓN: Imágenes ── */}
        <Section title="Imágenes de la propiedad">
          <div className="space-y-4">
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-xl cursor-pointer bg-muted/20 border-border hover:bg-muted/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-muted-foreground">
                  <ImagePlus size={32} className="mb-3 opacity-50" />
                  <p className="mb-1 text-sm"><span className="font-semibold text-emerald-500">Haz clic para buscar</span> o arrastra y suelta</p>
                  <p className="text-xs">PNG, JPG o WEBP</p>
                </div>
                <input type="file" className="hidden" multiple accept="image/png, image/jpeg, image/webp" onChange={handleImageChange} />
              </label>
            </div>
            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                {images.map((img, i) => (
                  <div key={i} className="relative group rounded-xl overflow-hidden border border-border aspect-[4/3]">
                    <img src={img.preview} alt={`preview-${i}`} className="w-full h-full object-cover" />
                    <button type="button" onClick={() => removeImage(i)}
                      className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow-sm backdrop-blur-sm">
                      <XCircle size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {saving && images.length > 0 && (
              <p className="text-sm text-emerald-500 font-medium animate-pulse mt-2 flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" /> Subiendo imágenes a Cloudinary, por favor espera...
              </p>
            )}
          </div>
        </Section>

        {/* ── SECCIÓN: Página Web de la Propiedad ── */}
        <Section title="🌟 Página Web de la Propiedad">
          <div className="bg-muted/30 border border-border rounded-xl p-5 space-y-4">
             <div className="flex items-center justify-between">
                <div>
                   <h4 className="font-semibold text-foreground">Habilitar Landing Page Pública</h4>
                   <p className="text-sm text-muted-foreground mt-1 max-w-xl">
                     Genera automáticamente una página web compartible para esta propiedad usando los datos y fotos que ingresaste.
                   </p>
                </div>
                <div 
                  onClick={() => setFormValue('webEnabled', !form.webEnabled)}
                  className={`w-12 h-7 shrink-0 flex items-center rounded-full p-1 cursor-pointer transition-colors ${form.webEnabled ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`}
                >
                   <div className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${form.webEnabled ? 'translate-x-5' : ''}`}></div>
                </div>
             </div>
             
             {form.webEnabled && (
                <div className="pt-4 mt-4 border-t border-border animate-in slide-in-from-top-2">
                   <label className="text-sm font-semibold text-foreground block mb-2">URL del Subdominio *</label>
                   <div className="flex bg-muted/40 border border-border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500/40 focus-within:border-emerald-500 transition-all">
                      <span className="flex items-center px-3 sm:px-4 bg-muted text-muted-foreground text-sm border-r border-border font-medium">https://</span>
                      <input 
                        value={form.subdomain || ''} 
                        onChange={e => setFormValue('subdomain', slugify(e.target.value))}
                        className="flex-1 min-w-[100px] h-11 bg-transparent px-3 text-sm text-foreground focus:outline-none"
                        placeholder="mi-casa-magica"
                      />
                      <span className="flex items-center px-3 sm:px-4 bg-muted text-muted-foreground text-sm border-l border-border font-medium whitespace-nowrap hidden sm:flex truncate">.127.0.0.1.nip.io:5173</span>
                   </div>
                   {checkingSlug && <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Verificando disponibilidad...</p>}
                   {slugError && !checkingSlug && <p className="text-xs text-destructive mt-2 font-medium flex items-center gap-1"><XCircle size={14} /> {slugError}</p>}
                   {!slugError && !checkingSlug && form.subdomain && (
                      <p className="text-xs text-emerald-500 mt-2 font-medium flex items-center gap-1"><Check size={14} /> Subdominio disponible</p>
                   )}
                </div>
             )}
          </div>
        </Section>

        {/* ── Contact Modal ── */}
        {addContactOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
                <h3 className="font-bold text-base">Crear nuevo contacto</h3>
                <button onClick={() => setAddContactOpen(false)} className="p-1 rounded-md hover:bg-muted text-muted-foreground"><X size={18} /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Nombre *</label>
                    <input value={contactForm.firstName} onChange={e => setContactForm(p => ({ ...p, firstName: e.target.value }))} placeholder="Ej. Juan" className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none focus:border-emerald-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Apellido</label>
                    <input value={contactForm.lastName} onChange={e => setContactForm(p => ({ ...p, lastName: e.target.value }))} placeholder="Ej. Pérez" className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none focus:border-emerald-500" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Teléfono</label>
                  <input value={contactForm.phone} onChange={e => setContactForm(p => ({ ...p, phone: e.target.value }))} placeholder="+52 81 0000 0000" className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none focus:border-emerald-500" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1">Correo electrónico</label>
                  <input value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} type="email" placeholder="correo@ejemplo.com" className="w-full h-10 bg-muted/40 border border-border rounded-lg px-3 text-sm focus:outline-none focus:border-emerald-500" />
                </div>
              </div>
              <div className="flex gap-3 px-6 py-4 border-t border-border bg-muted/10">
                <button onClick={handleSaveContact} disabled={addingContact} className="flex items-center justify-center gap-2 flex-1 bg-emerald-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-emerald-400 transition-colors disabled:opacity-60">
                  {addingContact ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} 
                  {addingContact ? 'Guardando...' : 'Guardar y Seleccionar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-xl text-sm text-destructive font-medium">
            ✕ {error}
          </div>
        )}

        {/* ── Actions ── */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <button type="button" onClick={() => navigate('/properties')}
            className="px-6 py-2.5 rounded-xl border border-border text-sm text-foreground hover:bg-muted transition-colors font-medium">
            Cancelar
          </button>
          <button type="button" onClick={() => handleSave()} disabled={saving}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-emerald-500/20 transition-colors disabled:opacity-60">
            {saving ? <Loader2 size={15} className="animate-spin" /> : null}
            {saving ? 'Guardando...' : 'Guardar propiedad'}
          </button>
        </div>
      </div>
    </div>
  );
}
