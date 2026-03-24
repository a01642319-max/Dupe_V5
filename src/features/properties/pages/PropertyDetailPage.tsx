import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Share2, Heart, Bed, Bath, Maximize, Phone, Mail, FileText, CheckCircle2, Grid, Loader2, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { ref, onValue, get, set, remove } from 'firebase/database';
import { rtDb as db } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';

export default function PropertyDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuthStore();
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [owner, setOwner] = useState<any>(null);
  const [zoneStats, setZoneStats] = useState<{ count: number, avgM2: number } | null>(null);

  useEffect(() => {
    if (!id) return;
    const unsub = onValue(ref(db, `properties/${id}`), async snap => {
      if (snap.exists()) {
        const data = { id: snap.key, ...snap.val() };
        setProperty(data);
        
        // Fetch owner
        if (data.ownerId) {
          const ownerSnap = await get(ref(db, `users/${data.ownerId}`));
          if (ownerSnap.exists()) setOwner(ownerSnap.val());
        }

        // Fetch zone stats
        if (data.municipio) {
           const statsSnap = await get(ref(db, 'properties'));
           if (statsSnap.exists()) {
              const allProps = Object.values(statsSnap.val()) as any[];
              const props = allProps.filter(p => p && typeof p === 'object' && p.municipio === data.municipio);
              let totalM2Price = 0;
              let count = 0;
              props.forEach(p => {
                 const pPrice = Number(p.price);
                 const pArea = Number(p.area);
                 if (pPrice > 0 && pArea > 0) {
                   totalM2Price += (pPrice / pArea);
                   count++;
                 }
              });
              if (count > 0) {
                 setZoneStats({ count, avgM2: totalM2Price / count });
              }
           }
        }
      }
      setLoading(false);
    });
    return () => unsub();
  }, [id]);

  // Verify favorites
  useEffect(() => {
    if (!id || !user?.uid) return;
    const favRef = ref(db, `users/${user.uid}/favorites/${id}`);
    const unsubFav = onValue(favRef, snap => {
      setIsFavorite(snap.exists());
    });
    return () => unsubFav();
  }, [id, user?.uid]);

  const toggleFavorite = async () => {
    if (!user?.uid || !id) return;
    setSavingFavorite(true);
    try {
      if (isFavorite) {
        await remove(ref(db, `users/${user.uid}/favorites/${id}`));
      } else {
        await set(ref(db, `users/${user.uid}/favorites/${id}`), {
           title: property.title || 'Propiedad',
           savedAt: Date.now()
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingFavorite(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 size={32} className="animate-spin text-muted-foreground" /></div>;
  }

  if (!property) {
    return (
      <div className="flex flex-col h-64 items-center justify-center">
        <p className="text-muted-foreground mb-4">La propiedad no existe o fue eliminada.</p>
        <button onClick={() => navigate('/properties')} className="text-primary hover:underline">Volver a propiedades</button>
      </div>
    );
  }

  const images = property.images || [];
  const mainImage = images[0]?.url || images[0] || '';
  const img2 = images[1]?.url || images[1] || '';
  const img3 = images[2]?.url || images[2] || '';
  
  const hasMultipleImages = images.length >= 3;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-10 print:p-0 print:space-y-4">
      {/* ── Print Header Overlay (Only visible when printing) ── */}
      <style>{`
        @media print {
          body { background: white !important; color: black !important; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <button onClick={() => navigate('/properties')} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={16} /> Volver al inventario
        </button>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-muted h-9 px-3 gap-2 text-sm font-medium transition-colors flex-1 sm:flex-none">
            <Share2 size={16} /> Compartir
          </button>
          <button 
            onClick={toggleFavorite} 
            disabled={savingFavorite || !user?.uid}
            className={`inline-flex items-center justify-center rounded-md border h-9 px-3 gap-2 text-sm font-medium transition-colors flex-1 sm:flex-none disabled:opacity-50 ${isFavorite ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100 dark:bg-red-950/50 dark:border-red-900' : 'bg-background hover:bg-muted border-input'}`}
          >
            <Heart size={16} className={isFavorite ? 'fill-current' : ''} /> 
            {isFavorite ? 'Guardado' : 'Guardar'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`${hasMultipleImages ? 'md:col-span-3' : 'md:col-span-4'} rounded-lg overflow-hidden h-[400px] bg-muted relative group`}>
          {mainImage ? (
             <img src={mainImage} alt={property.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
             <div className="w-full h-full flex items-center justify-center bg-muted/80">
               <span className="text-muted-foreground text-sm">Sin imagen</span>
             </div>
          )}
          <div className="absolute top-4 left-4 bg-emerald-500 text-white px-3 py-1 rounded-md text-sm font-bold shadow-sm backdrop-blur-sm uppercase">
            {property.status === 'available' ? 'Disponible' : property.status || 'Disponible'}
          </div>
          {images.length > 3 && (
            <button className="absolute bottom-4 right-4 bg-background/80 hover:bg-background text-foreground backdrop-blur-sm px-4 py-2 rounded-md font-medium text-sm flex items-center gap-2 transition-colors border border-border print:hidden">
              <Grid size={16} /> Ver todas
            </button>
          )}
        </div>
        {hasMultipleImages && (
          <div className="hidden md:flex flex-col gap-4">
            <div className="flex-1 rounded-lg overflow-hidden bg-muted">
               <img src={img2} alt="Interior 1" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 rounded-lg overflow-hidden bg-muted">
               <img src={img3} alt="Interior 2" className="w-full h-full object-cover" />
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="col-span-1 lg:col-span-2 space-y-8">
          <div>
            <div className="flex items-center gap-2 text-emerald-500 text-sm font-semibold mb-2 uppercase tracking-wide">
              <span>{property.type || 'Inmueble'} en {property.venta ? 'Venta' : ''} {property.renta ? 'Renta' : ''}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">{property.title}</h1>
            <p className="text-muted-foreground flex items-center gap-1.5 text-lg">
              <MapPin size={18} /> {property.address || `${property.colonia || ''}, ${property.municipio || ''}`}
            </p>
          </div>

          <div className="flex flex-wrap gap-6 py-6 border-y border-border">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Bed size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{property.bedrooms || 0}</p>
                <p className="text-sm text-muted-foreground">Recámaras</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Bath size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{property.bathrooms || 0}</p>
                <p className="text-sm text-muted-foreground">Baños</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <Maximize size={24} />
              </div>
              <div>
                <p className="text-2xl font-bold">{property.area || 0} <span className="text-lg font-normal">m²</span></p>
                <p className="text-sm text-muted-foreground">Construcción</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold mb-4">Descripción</h3>
            <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap">
              {property.descripcion || 'Sin descripción disponible.'}
            </div>
          </div>

          {property.features && property.features.length > 0 && (
            <div>
              <h3 className="text-xl font-bold mb-4">Características principales</h3>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4">
                {property.features.map((feat: string) => (
                  <li key={feat} className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle2 size={16} className="text-emerald-500" /> {feat}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {zoneStats && zoneStats.avgM2 > 0 && (
            <div className="pt-4 print:hidden">
              <h3 className="text-xl font-bold mb-4">Estadísticas de la Zona</h3>
              <Card>
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground mb-4">
                    Basado en <strong>{zoneStats.count}</strong> propiedad(es) en <strong>{property.municipio}</strong>.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="bg-emerald-500/10 text-emerald-600 p-4 rounded-xl border border-emerald-500/20 w-full sm:w-auto text-center">
                       <p className="text-xs font-semibold uppercase tracking-wide mb-1">Precio Promedio por m²</p>
                       <p className="text-3xl font-bold">${Math.round(zoneStats.avgM2).toLocaleString('es-MX')}</p>
                    </div>
                    <div className="text-sm text-muted-foreground max-w-sm">
                       Conocer el precio promedio de la zona te permite tomar decisiones informadas sobre la compra o venta de esta propiedad.
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <div className="col-span-1 space-y-6">
          <Card className="sticky top-24 print:static print:border-none print:shadow-none print:m-0 print:p-0">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground font-medium mb-1">Precio de venta</p>
              <p className="text-3xl font-bold text-emerald-500 mb-6">${(property.price || 0).toLocaleString()} <span className="text-lg text-muted-foreground font-normal">MXN</span></p>
              
              <div className="space-y-4 print:hidden">
                <a href={owner?.phone ? `https://wa.me/${owner.phone.replace(/[^0-9]/g, '')}?text=Hola,%20me%20interesa%20la%20propiedad:%20${encodeURIComponent(property.title)}` : '#'} 
                   target="_blank" rel="noreferrer"
                   className="w-full flex items-center justify-center gap-2 bg-emerald-500 text-white hover:bg-emerald-400 rounded-md h-12 font-medium transition-colors">
                  <Phone size={18} /> Contactar Asesor
                </a>
                <button onClick={() => window.print()} className="w-full flex items-center justify-center gap-2 border border-input bg-background hover:bg-muted rounded-md h-12 font-medium transition-colors">
                  <FileText size={18} /> Generar Ficha PDF
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-border">
                <h4 className="font-semibold mb-4 text-foreground">Agente Responsable</h4>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                    {owner?.photoURL 
                       ? <img src={owner.photoURL} alt="Agent" className="w-full h-full object-cover" /> 
                       : <User className="text-muted-foreground" size={24} />}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{owner?.displayName || owner?.firstName || 'Asesor Inmobiliario'}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{owner?.email || 'Sin correo registrado'}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-4 print:hidden">
                  <a href={`mailto:${owner?.email}`} className="flex-1 flex justify-center py-2 bg-muted/50 hover:bg-muted rounded-md text-foreground transition-colors"><Mail size={16} /></a>
                  <a href={`tel:${owner?.phone}`} className="flex-1 flex justify-center py-2 bg-muted/50 hover:bg-muted rounded-md text-foreground transition-colors"><Phone size={16} /></a>
                </div>
                <div className="hidden print:block mt-4 text-sm text-foreground">
                   {owner?.phone && <p><strong>Tel:</strong> {owner.phone}</p>}
                   {owner?.email && <p><strong>Email:</strong> {owner.email}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
