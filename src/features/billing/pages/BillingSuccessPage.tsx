import { CheckCircle2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

export default function BillingSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-500 text-center">
      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
        <CheckCircle2 size={40} className="text-emerald-600" />
      </div>
      <h1 className="text-3xl font-extrabold text-foreground mb-4">¡Pago exitoso!</h1>
      <p className="text-muted-foreground max-w-md mb-8 leading-relaxed">
        Tu pago ha sido procesado correctamente. Tu plan ha sido actualizado y ya puedes disfrutar de todos los beneficios de tu suscripción.
      </p>
      
      {sessionId && (
        <p className="text-xs text-muted-foreground opacity-50 mb-8 max-w-sm truncate" title={sessionId}>
          Ref: {sessionId}
        </p>
      )}

      <div className="flex gap-4">
        <Link 
          to="/plans" 
          className="px-6 py-3 bg-muted text-foreground font-semibold rounded-xl hover:bg-muted/80 transition-all border border-border"
        >
          Ver mi plan
        </Link>
        <Link 
          to="/" 
          className="px-6 py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/20 transition-all"
        >
          Ir al Panel
        </Link>
      </div>
    </div>
  );
}
