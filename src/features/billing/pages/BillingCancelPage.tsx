import { XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function BillingCancelPage() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 animate-in fade-in zoom-in-95 duration-500">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <XCircle size={40} className="text-red-600" />
      </div>
      <h1 className="text-3xl font-extrabold text-foreground mb-4">Pago Cancelado</h1>
      <p className="text-muted-foreground text-center max-w-md mb-8 leading-relaxed">
        El proceso de pago fue interrumpido y no se ha realizado ningún cobro a tu tarjeta. Puedes intentar nuevamente cuando estés listo.
      </p>
      <Link 
        to="/plans" 
        className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:-translate-y-0.5 hover:shadow-lg transition-all"
      >
        Volver a Planes
      </Link>
    </div>
  );
}
