import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2023-10-16' as any,
});

const PLAN_PRICES: Record<string, { mensual: number, anual: number }> = {
  'Básico': { mensual: 499, anual: Math.round(499 * 12 * 0.8) },
  'Pro': { mensual: 999, anual: Math.round(999 * 12 * 0.8) },
  'Corp': { mensual: 2499, anual: Math.round(2499 * 12 * 0.8) },
};

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  try {
    const { planName, isAnnual, uid, email } = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    
    if (!PLAN_PRICES[planName]) {
      return res.status(400).json({ error: 'Plan inválido' });
    }

    const price = PLAN_PRICES[planName][isAnnual ? 'anual' : 'mensual'] * 100; // Cents
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: email || undefined,
      client_reference_id: uid,
      line_items: [
        {
          price_data: {
            currency: 'mxn',
            product_data: {
              name: `Plan ${planName} ${isAnnual ? 'Anual' : 'Mensual'} - CRM Inmobiliario`,
            },
            unit_amount: price,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      metadata: {
        uid,
        plan: planName,
        billingCycle: isAnnual ? 'anual' : 'mensual',
      },
      success_url: `${req.headers.origin || 'http://localhost:5173'}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin || 'http://localhost:5173'}/billing/cancel`,
    });

    res.status(200).json({ url: session.url });
  } catch (error: any) {
    console.error('Error creating checkout session:', error);
    res.status(500).json({ error: error.message });
  }
}
