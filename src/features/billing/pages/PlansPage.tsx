import { useState, useEffect } from 'react';
import { Check, CheckCircle2, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useAuthStore } from '@/store/authStore';

const plans = [
  {
    name: 'Básico',
    price: 499,
    description: 'Perfecto para asesores independientes comenzando.',
    features: ['Hasta 20 propiedades', '1 Usuario', 'Soporte por email', 'Estadísticas básicas', '1 Portal gratuito'],
    current: false,
    recommended: false,
  },
  {
    name: 'Pro',
    price: 999,
    description: 'Para agencias pequeñas y profesionales establecidos.',
    features: ['Hasta 100 propiedades', '3 Usuarios', 'Soporte prioritario', 'Estadísticas avanzadas', 'Integración con 5 portales', 'Página web personalizada', 'CRM de interesados completo'],
    current: true,
    recommended: true,
  },
  {
    name: 'Corp',
    price: 2499,
    description: 'Para grandes inmobiliarias con múltiples sucursales.',
    features: ['Propiedades ilimitadas', 'Usuarios ilimitados', 'Soporte 24/7', 'API de integración', 'Todos los portales', 'Múltiples páginas web', 'Marca blanca', 'Roles y permisos personalizados'],
    current: false,
    recommended: false,
  }
];

export default function PlansPage() {
  const { user } = useAuthStore();
  const [isAnnual, setIsAnnual] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'users', user.uid)).then(snap => {
      if (snap.exists() && snap.data().plan) {
        setCurrentPlan(snap.data().plan);
      } else {
        setCurrentPlan('Básico'); // Default fallback
      }
    });
  }, [user?.uid]);

  const handleSelectPlan = async (planName: string) => {
    if (!user?.uid) return;
    if (planName === currentPlan) return;
    
    setLoadingPlan(planName);
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planName,
          isAnnual,
          uid: user.uid,
          email: user.email,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al conectar con Stripe');
      }

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No se recibió la URL de Stripe');
      }
    } catch (e: any) {
      console.error(e);
      showToast('Error al iniciar el pago: ' + e.message);
      setLoadingPlan(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="text-center max-w-2xl mx-auto mb-10 mt-6 lg:mt-10">
        <h2 className="text-4xl font-extrabold tracking-tight mb-4 text-foreground">Planes y Precios</h2>
        <p className="text-lg text-muted-foreground ml-auto mr-auto max-w-lg leading-relaxed">Elige el plan que mejor se adapte al tamaño de tu inmobiliaria. Puedes cambiar de plan en cualquier momento.</p>
        
        <div className="mt-8 flex justify-center">
          <div className="bg-muted p-1.5 rounded-lg inline-flex shadow-inner border border-border">
            <button 
              onClick={() => setIsAnnual(false)}
              className={`px-6 py-2 rounded-md text-sm transition-all ${!isAnnual ? 'bg-background shadow font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground font-medium'}`}
            >
              Mensual
            </button>
            <button 
              onClick={() => setIsAnnual(true)}
              className={`px-6 py-2 rounded-md text-sm transition-all flex items-center gap-1 ${isAnnual ? 'bg-background shadow font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground font-medium'}`}
            >
              Anual <span className="text-emerald-500 font-bold">-20%</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto items-start pb-8 px-4 sm:px-6">
        {plans.map((plan) => (
          <Card key={plan.name} className={`relative overflow-visible transition-all duration-300 hover:shadow-xl ${plan.recommended ? 'border-primary shadow-lg lg:-mt-4 lg:mb-4 scale-100 lg:scale-105 z-10 bg-card' : 'border-border bg-card/50 hover:bg-card'}`}>
            {plan.recommended && (
              <div className="absolute -top-4 left-0 right-0 flex justify-center z-20">
                 <span className="bg-primary text-primary-foreground text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-md">
                   Más Popular
                 </span>
              </div>
            )}
            <CardContent className={`p-8 ${plan.recommended ? 'pt-10' : ''}`}>
              <h3 className={`text-2xl font-black mb-2 ${plan.recommended ? 'text-primary' : 'text-foreground'}`}>{plan.name}</h3>
              <p className="text-sm text-muted-foreground mb-6 h-10 leading-relaxed">{plan.description}</p>
              
              <div className="mb-8">
                <span className="text-5xl font-extrabold tracking-tight">
                  ${isAnnual ? Math.round(plan.price * 0.8 * 12).toLocaleString() : plan.price.toLocaleString()}
                </span>
                <span className="text-muted-foreground font-semibold"> / {isAnnual ? 'año' : 'mes'}</span>
                <div className="text-xs text-muted-foreground mt-2 font-medium">Precios en MXN, no incluye IVA.</div>
              </div>

              <button 
                onClick={() => handleSelectPlan(plan.name)}
                disabled={plan.name === currentPlan || loadingPlan !== null}
                className={`w-full mb-8 h-12 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  plan.name === currentPlan 
                    ? 'bg-muted text-muted-foreground cursor-default border border-border' 
                    : plan.recommended 
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-md hover:-translate-y-0.5 disabled:opacity-50 disabled:-translate-y-0' 
                      : 'border-2 border-input bg-transparent hover:bg-muted text-foreground disabled:opacity-50'
                }`}
              >
                {loadingPlan === plan.name ? <Loader2 size={16} className="animate-spin" /> : null}
                {plan.name === currentPlan ? 'Plan Actual' : 'Seleccionar Plan'}
              </button>

              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">Incluye:</p>
                {plan.features.map(feature => (
                  <div key={feature} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Check size={12} className="text-primary font-black" />
                    </div>
                    <span className="text-sm text-foreground font-medium">{feature}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
