import { useState, useEffect } from 'react';
import { CreditCard, Download, FileText, Plus, AlertCircle, X, Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '@/store/authStore';

const mockInvoices = [
  { id: 'INV-2024-001', date: '01 Mar 2024', amount: 999, status: 'paid', description: 'Plan Pro - Suscripción Mensual' },
  { id: 'INV-2024-002', date: '01 Feb 2024', amount: 999, status: 'paid', description: 'Plan Pro - Suscripción Mensual' },
  { id: 'INV-2024-003', date: '01 Ene 2024', amount: 999, status: 'paid', description: 'Plan Pro - Suscripción Mensual' },
];

export default function BillingPage() {
  const { user } = useAuthStore();
  const [toast, setToast] = useState('');
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // Billing Data State
  const [billingData, setBillingData] = useState<any>({
    razonSocial: 'Inmobiliaria Propiedades S.A. de C.V.',
    rfc: 'IPR010101AAA',
    usoCfdi: 'G03 - Gastos en general'
  });
  
  const [paymentData, setPaymentData] = useState<any>({
    last4: '4242',
    expMonth: '12',
    expYear: '25',
    brand: 'VISA'
  });

  const [currentPlan, setCurrentPlan] = useState('Básico');

  // Modals
  const [showCardModal, setShowCardModal] = useState(false);
  const [showFiscalModal, setShowFiscalModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Forms
  const [fiscalForm, setFiscalForm] = useState(billingData);
  const [cardForm, setCardForm] = useState({ number: '', name: '', exp: '', cvc: '' });

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'users', user.uid)).then(snap => {
      if (snap.exists() && snap.data().plan) {
        setCurrentPlan(snap.data().plan);
      }
      return getDoc(doc(db, 'users', `${user.uid}/billing/data`));
    }).then(snap => {
      if (snap?.exists()) {
        const d = snap.data();
        if (d.fiscal) setBillingData(d.fiscal);
        if (d.payment) setPaymentData(d.payment);
      }
    }).catch(e => {
      console.error(e);
    });
  }, [user?.uid]);

  const handleSaveFiscal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'users', `${user.uid}/billing/data`), {
        fiscal: fiscalForm,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setBillingData(fiscalForm);
      setShowFiscalModal(false);
      showToast('Datos fiscales actualizados');
    } catch (e) {
      console.error(e);
      showToast('Error al guardar datos fiscales');
    } finally { setSaving(false); }
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      // Dummy logic to save card
      const newCard = {
        last4: cardForm.number.slice(-4) || '1234',
        expMonth: cardForm.exp.split('/')[0] || '12',
        expYear: cardForm.exp.split('/')[1] || '28',
        brand: cardForm.number.startsWith('5') ? 'MC' : 'VISA'
      };
      await setDoc(doc(db, 'users', `${user.uid}/billing/data`), {
        payment: newCard,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setPaymentData(newCard);
      setShowCardModal(false);
      showToast('Tarjeta agregada exitosamente');
      setCardForm({ number: '', name: '', exp: '', cvc: '' });
    } catch (e) {
      console.error(e);
      showToast('Error al guardar tarjeta');
    } finally { setSaving(false); }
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
                <button className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-6 py-2 transition-colors">
                  Cambiar Plan
                </button>
                <button className="inline-flex items-center justify-center rounded-md border border-input text-sm font-medium bg-background hover:bg-muted h-10 px-6 py-2 transition-colors text-destructive hover:text-destructive hover:bg-destructive/10">
                  Cancelar Suscripción
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              <div className="p-6 border-b border-border flex justify-between items-center bg-muted/20">
                <h3 className="text-lg font-bold">Historial de Facturas</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left whitespace-nowrap">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                    <tr>
                      <th className="px-6 py-4 font-medium">Factura</th>
                      <th className="px-6 py-4 font-medium">Fecha</th>
                      <th className="px-6 py-4 font-medium">Monto</th>
                      <th className="px-6 py-4 font-medium">Estatus</th>
                      <th className="px-6 py-4 font-medium text-right">Descargar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockInvoices.map(invoice => (
                      <tr key={invoice.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-foreground">{invoice.id}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{invoice.description}</div>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">{invoice.date}</td>
                        <td className="px-6 py-4 font-semibold">${invoice.amount.toLocaleString()} MXN</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-semibold text-green-500">
                            Pagada
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"><Download size={16} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><CreditCard size={18} className="text-primary"/> Método de Pago</h3>
              <div className="border border-border bg-background rounded-lg p-4 mb-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-8 bg-muted rounded flex items-center justify-center text-[10px] font-black tracking-widest border border-border text-foreground">
                    {paymentData.brand}
                  </div>
                  <div>
                    <p className="font-semibold text-sm tracking-widest">•••• {paymentData.last4}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Expira {paymentData.expMonth}/{paymentData.expYear}</p>
                  </div>
                </div>
                <span className="text-[10px] uppercase tracking-wider bg-primary/10 px-2 py-1 rounded-full text-primary font-bold">Principal</span>
              </div>
              <button 
                onClick={() => setShowCardModal(true)}
                className="w-full inline-flex items-center justify-center rounded-md border border-input text-sm font-medium bg-background hover:bg-muted h-10 px-4 py-2 transition-colors gap-2 text-primary border-primary/20 hover:border-primary/50"
              >
                <Plus size={16} /> Añadir Tarjeta
              </button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><FileText size={18} className="text-primary" /> Datos de Facturación</h3>
              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground mb-1">Razón Social</p>
                  <p className="font-medium text-sm">{billingData.razonSocial || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground mb-1">RFC</p>
                  <p className="font-medium text-sm tracking-wide">{billingData.rfc || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground mb-1">Uso de CFDI</p>
                  <p className="font-medium text-sm">{billingData.usoCfdi || '—'}</p>
                </div>
              </div>
              <button 
                onClick={() => { setFiscalForm(billingData); setShowFiscalModal(true); }}
                className="w-full inline-flex items-center justify-center rounded-md border border-input text-sm font-medium bg-background hover:bg-muted h-10 px-4 py-2 transition-colors"
              >
                Editar Datos Fiscales
              </button>
            </CardContent>
          </Card>

          <div className="bg-muted/50 rounded-lg p-4 flex items-start gap-3 border border-border">
            <AlertCircle size={16} className="text-muted-foreground shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">Todos los cobros se realizan de forma segura y están encriptados con AES-256. No almacenamos los datos completos de tu tarjeta.</p>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCardModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <form onSubmit={handleSaveCard} className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-xl font-bold flex items-center gap-2"><CreditCard size={18} className="text-primary"/> Añadir Tarjeta</h3>
              <button type="button" onClick={() => setShowCardModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Número de Tarjeta *</label>
                <input required value={cardForm.number} onChange={e => setCardForm({...cardForm, number: e.target.value})} placeholder="0000 0000 0000 0000" className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Nombre en la tarjeta *</label>
                <input required value={cardForm.name} onChange={e => setCardForm({...cardForm, name: e.target.value})} placeholder="Juan Pérez" className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Vencimiento *</label>
                  <input required value={cardForm.exp} onChange={e => setCardForm({...cardForm, exp: e.target.value})} placeholder="MM/YY" className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">CVC *</label>
                  <input required type="password" value={cardForm.cvc} onChange={e => setCardForm({...cardForm, cvc: e.target.value})} placeholder="***" maxLength={4} className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-border flex justify-end gap-3 bg-muted/10 rounded-b-2xl">
              <button type="button" onClick={() => setShowCardModal(false)} className="px-5 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted transition-colors">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-50">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                {saving ? 'Guardando...' : 'Guardar Tarjeta'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showFiscalModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <form onSubmit={handleSaveFiscal} className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-xl font-bold flex items-center gap-2"><FileText size={18} className="text-primary"/> Datos Fiscales</h3>
              <button type="button" onClick={() => setShowFiscalModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Razón Social *</label>
                <input required value={fiscalForm.razonSocial} onChange={e => setFiscalForm({...fiscalForm, razonSocial: e.target.value})} placeholder="Razón social" className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">RFC *</label>
                <input required value={fiscalForm.rfc} onChange={e => setFiscalForm({...fiscalForm, rfc: e.target.value})} placeholder="XXXX000000XXX" className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Uso de CFDI</label>
                <select value={fiscalForm.usoCfdi} onChange={e => setFiscalForm({...fiscalForm, usoCfdi: e.target.value})} className="w-full h-11 bg-muted/40 border border-border rounded-xl px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer">
                  <option>G01 - Adquisición de mercancias</option>
                  <option>G03 - Gastos en general</option>
                  <option>P01 - Por definir</option>
                </select>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-border flex justify-end gap-3 bg-muted/10 rounded-b-2xl">
              <button type="button" onClick={() => setShowFiscalModal(false)} className="px-5 py-2.5 rounded-xl border border-border text-sm font-bold hover:bg-muted transition-colors">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-50">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                {saving ? 'Guardando...' : 'Guardar Datos'}
              </button>
            </div>
          </form>
        </div>
      )}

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
