import { useState, useEffect } from 'react';
import { CreditCard, FileText, AlertCircle, ExternalLink, Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';

export default function BillingPage() {
  const { user } = useAuthStore();
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const navigate = useNavigate();

  // Billing Data State
  const [currentPlan, setCurrentPlan] = useState('Básico');
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('inactive');
  const [loadingPortal, setLoadingPortal] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'users', user.uid)).then(snap => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.plan) setCurrentPlan(data.plan);
        if (data.stripeCustomerId) setStripeCustomerId(data.stripeCustomerId);
        if (data.subscriptionStatus) setSubscriptionStatus(data.subscriptionStatus);
      }
    }).catch(e => {
      console.error(e);
    });
  }, [user?.uid]);

  const handleOpenPortal = async () => {
    if (!stripeCustomerId) {
      showToast('Aún no tienes un perfil de facturación activo. Selecciona un plan primero.');
      return;
    }
    
    setLoadingPortal(true);
    try {
      const response = await fetch('/api/create-portal-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stripeCustomerId }),
      });

      if (!response.ok) {
        throw new Error('No se pudo conectar con el portal.');
      }

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('URL de portal no válida.');
      }
    } catch (e: any) {
      console.error(e);
      showToast('Error al abrir el portal de cliente.');
    } finally {
      setLoadingPortal(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Facturación y Pagos</h2>
          <p className="text-muted-foreground">Administra tu suscripción, métodos de pago y facturas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <div>
                  <h3 className="text-xl font-bold mb-1">Plan Actual: <span className="text-primary">{currentPlan}</span></h3>
                  <p className="text-sm text-muted-foreground">Tu plan se renovará automáticamente el 01 de Abril de 2024</p>
                </div>
                <div className="text-left sm:text-right flex flex-col sm:items-end">
                  <div className="text-3xl font-bold text-foreground">$999 <span className="text-sm text-muted-foreground font-normal">MXN / mes</span></div>
                </div>
              </div>
              
              <div className="w-full bg-muted/50 overflow-hidden rounded-full h-2 mb-2 mt-8">
                <div className="bg-primary h-2 rounded-full transition-all duration-1000" style={{ width: '45%' }}></div>
              </div>
              <p className="text-xs text-muted-foreground mb-6 font-medium">45 de 100 propiedades utilizadas</p>

              <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
                <button onClick={() => navigate('/plans')} className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-6 py-2 transition-colors">
                  Cambiar Plan
                </button>
                <button onClick={handleOpenPortal} disabled={loadingPortal || !stripeCustomerId} className="inline-flex items-center justify-center rounded-md border border-input text-sm font-medium bg-background hover:bg-muted h-10 px-6 py-2 transition-colors text-destructive hover:text-destructive hover:bg-destructive/10 disabled:opacity-50">
                  Cancelar Suscripción
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0 flex flex-col items-center justify-center text-center p-12 py-16">
              <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                <FileText size={28} className="text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold mb-2">Portal de Facturación Seguro</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-8 leading-relaxed">
                Descarga tus facturas pasadas, actualiza tus tarjetas de pago o actualiza tus datos fiscales directamente desde el portal oficial y encriptado de Stripe.
              </p>
              <button 
                onClick={handleOpenPortal}
                disabled={loadingPortal || !stripeCustomerId}
                className="inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-md hover:shadow-lg hover:-translate-y-0.5 h-12 px-6 transition-all gap-2 disabled:opacity-50 disabled:-translate-y-0"
              >
                {loadingPortal ? <Loader2 size={18} className="animate-spin" /> : <ExternalLink size={18} />}
                Gestionar en Stripe
              </button>
              
              {!stripeCustomerId && (
                 <p className="text-xs text-amber-600 mt-4 font-medium bg-amber-50 px-3 py-1.5 rounded-lg">Aún no tienes un perfil de pago activo.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <div className="bg-muted/50 rounded-lg p-5 flex items-start gap-4 border border-border">
            <AlertCircle size={20} className="text-muted-foreground shrink-0 mt-0.5" />
            <div>
               <p className="text-sm font-bold text-foreground mb-1">Pagos Seguros</p>
               <p className="text-xs text-muted-foreground leading-relaxed">Todos los cobros y la gestión de suscripciones se realizan de forma integral y privada a través de Stripe (AES-256). Nosotros no almacenamos los datos completos de tu tarjeta.</p>
            </div>
          </div>
        </div>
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
