import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ref, update } from 'firebase/database';
import { rtDb } from '@/lib/firebase';
import { Building2, ArrowRight, Loader2, User } from 'lucide-react';

export default function OnboardingPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    rolePosition: 'Agente Independiente',
    phone: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    
    setLoading(true);
    try {
      // Usamos Promise.race para evitar que se quede "calculando" infinito
      // Guardamos en Realtime Database ya que el usuario no tiene Firestore habilitado
      const savePromise = update(ref(rtDb, `users/${user.uid}`), {
        companyName: formData.companyName,
        rolePosition: formData.rolePosition,
        phone: formData.phone,
        profileCompleted: true,
      });

      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('FIRESTORE_TIMEOUT')), 5000)
      );

      await Promise.race([savePromise, timeoutPromise]);

      // Update local state is handled implicitly by the snapshot listener in App, 
      // but we can manually trigger it to ensure smooth UX:
      useAuthStore.setState({ 
        user: { ...user, profileCompleted: true, ...formData } 
      });

      // Navigate will happen automatically via ProtectedRoute re-evaluating, 
      // but we can explicitly call it too:
      navigate('/');
    } catch (error: any) {
      console.error('Error in onboarding:', error);
      if (error.message === 'FIRESTORE_TIMEOUT') {
        alert('⚠️ Aviso: La base de datos Firestore no se encuentra o no está creada en Firebase Console. Te dejaremos continuar localmente por ahora.');
        // Avanzamos localmente para no bloquear la app
        useAuthStore.setState({ 
          user: { ...user, profileCompleted: true, ...formData } 
        });
        navigate('/');
      } else {
        alert('Hubo un error al guardar tu información.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      {/* Decors */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[120px]" />
      </div>

      <div className="bg-card w-full max-w-md p-8 rounded-2xl border border-border shadow-2xl z-10 animate-in zoom-in-95 duration-500">
        <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 shadow-inner mx-auto">
          <Building2 size={32} />
        </div>
        
        <div className="text-center mb-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground mb-2">Paso Final</h1>
          <p className="text-sm text-muted-foreground">
            Para continuar usando <strong>EstateCRM</strong>, necesitamos unos datos básicos de tu perfil.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Nombre de Inmobiliaria</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/50" />
              <input 
                required
                type="text" 
                value={formData.companyName}
                onChange={e => setFormData({...formData, companyName: e.target.value})}
                placeholder="Ej. Inmuebles Monterrey" 
                className="w-full h-12 bg-muted/40 border border-border rounded-xl pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Tu Rol</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/50" />
              <select 
                value={formData.rolePosition}
                onChange={e => setFormData({...formData, rolePosition: e.target.value})}
                className="w-full h-12 bg-muted/40 border border-border rounded-xl pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all cursor-pointer appearance-none"
              >
                <option value="Agente Independiente">Agente Independiente</option>
                <option value="Propietario Inmobiliaria">Propietario de Inmobiliaria</option>
                <option value="Gerente Comercial">Gerente Comercial</option>
                <option value="Asistente">Asistente</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Teléfono</label>
            <input 
              required
              type="tel" 
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              placeholder="10 dígitos" 
              className="w-full h-12 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 h-12 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-all shadow-md mt-4 disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Completar Perfil'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
}
