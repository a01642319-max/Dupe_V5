import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

export default function AuthLayout() {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4">
      <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
      <p className="text-sm text-muted-foreground">Verificando sesión...</p>
    </div>
  );
  if (isAuthenticated) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background text-foreground">
      <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16 xl:p-24">
        <div className="mx-auto w-full max-w-sm">
          <Outlet />
        </div>
      </div>
      <div className="hidden lg:flex bg-muted relative items-center justify-center p-12 overflow-hidden shadow-inner">
        {/* Placeholder decorative element */}
        <div className="absolute inset-0 bg-primary/10 backdrop-blur-3xl z-0"></div>
        <div className="relative z-10 max-w-lg text-center space-y-6">
          <h1 className="text-4xl font-bold tracking-tight text-primary drop-shadow-md">
            Tu Inmobiliaria en Piloto Automático
          </h1>
          <p className="text-lg text-muted-foreground drop-shadow-sm">
            Gestiona propiedades, leads y contratos desde una única plataforma diseñada para profesionales de bienes raíces.
          </p>
        </div>
      </div>
    </div>
  );
}
