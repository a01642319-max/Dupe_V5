import Stripe from 'stripe';
import * as admin from 'firebase-admin';

// Vercel config equivalent for raw body parsing
export const config = {
  api: {
    bodyParser: false,
  },
};

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2023-10-16' as any,
});

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') : '',
      }),
      databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
    });
    console.log('Firebase admin initialized.');
  } catch (error) {
    console.error('Firebase admin init error', error);
  }
}

async function buffer(readable: any) {
  const chunks = [];
  for await (const chunk of readable) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;
  try {
    const rawBody = await buffer(req);
    event = stripe.webhooks.constructEvent(rawBody, sig as string, webhookSecret as string);
  } catch (err: any) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const uid = session.client_reference_id || session.metadata?.uid;
    const plan = session.metadata?.plan;
    const billingCycle = session.metadata?.billingCycle;

    if (uid && plan) {
      try {
        const db = admin.firestore();
        await db.collection('users').doc(uid).set({
          plan,
          billingCycle,
          subscriptionStatus: 'active',
          stripeCustomerId: session.customer || '',
          lastPaymentAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
        console.log(`Updated plan for UID ${uid} to ${plan}`);
      } catch (err) {
        console.error('Error updating firestore:', err);
        return res.status(500).send('Database update failed');
      }
    }
  }

  res.json({ received: true });
}
