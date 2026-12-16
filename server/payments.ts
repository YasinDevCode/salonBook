import crypto from 'node:crypto';
import type { Request } from 'express';
import Stripe from 'stripe';
import type { Appointment, Transaction } from '../src/shared/types.ts';
import { db, generateObjectId } from './db.ts';

export interface StoredCheckoutSession {
  sessionId: string;
  appointmentId: string;
  customerId: string;
  amount: number;
  currency: string;
  mode: 'test' | 'stripe';
  status: 'open' | 'paid' | 'failed' | 'cancelled';
  createdAt: string;
}

const STRIPE_SECRET_KEY = (process.env.STRIPE_SECRET_KEY || '').trim();
const WEBHOOK_SECRET =
  (process.env.STRIPE_WEBHOOK_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

export const isLiveStripeConfigured = Boolean(STRIPE_SECRET_KEY);

const stripeClient = isLiveStripeConfigured ? new Stripe(STRIPE_SECRET_KEY) : null;

export const checkoutSessions = new Map<string, StoredCheckoutSession>();

export function resolveAppBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const host = (req.get('x-forwarded-host') || req.get('host') || 'localhost:3000')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

export async function createCheckoutSessionForAppointment(
  req: Request,
  appointment: Appointment,
  serviceName: string,
  customerEmail: string
): Promise<{ sessionId: string; checkoutUrl: string; mode: 'test' | 'stripe' }> {
  const baseUrl = resolveAppBaseUrl(req);
  const currency = 'usd';
  const amount = Number(appointment.servicePrice);

  if (stripeClient && isLiveStripeConfigured) {
    const session = await stripeClient.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency,
            unit_amount: Math.round(amount * 100),
            product_data: {
              name: serviceName,
              description: `SalonBook appointment on ${appointment.appointmentDate} at ${appointment.timeSlot}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        appointmentId: appointment._id,
        customerId: appointment.customerId,
      },
      success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/payment/cancel?session_id={CHECKOUT_SESSION_ID}`,
    });

    checkoutSessions.set(session.id, {
      sessionId: session.id,
      appointmentId: appointment._id,
      customerId: appointment.customerId,
      amount,
      currency: 'USD',
      mode: 'stripe',
      status: 'open',
      createdAt: new Date().toISOString(),
    });

    return {
      sessionId: session.id,
      checkoutUrl: session.url || `${baseUrl}/payment/cancel?session_id=${encodeURIComponent(session.id)}`,
      mode: 'stripe',
    };
  }

  const sessionId = `cs_test_${crypto.randomBytes(16).toString('hex')}`;
  checkoutSessions.set(sessionId, {
    sessionId,
    appointmentId: appointment._id,
    customerId: appointment.customerId,
    amount,
    currency: 'USD',
    mode: 'test',
    status: 'open',
    createdAt: new Date().toISOString(),
  });

  return {
    sessionId,
    checkoutUrl: `/checkout/${sessionId}`,
    mode: 'test',
  };
}

export function buildStripeSignatureHeader(rawPayload: Buffer, secret = WEBHOOK_SECRET): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${rawPayload.toString('utf8')}`;
  const digest = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  return `t=${timestamp},v1=${digest}`;
}

function verifyHmacSignature(rawPayload: Buffer, signatureHeader: string, secret: string): boolean {
  if (!signatureHeader) return false;
  const parts = signatureHeader.split(',').map((p) => p.trim());
  const timestampPart = parts.find((p) => p.startsWith('t='));
  const v1Parts = parts.filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!timestampPart || v1Parts.length === 0) return false;

  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - timestamp);
  if (ageSeconds > 300) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawPayload.toString('utf8')}`, 'utf8')
    .digest();

  return v1Parts.some((hex) => {
    try {
      const provided = Buffer.from(hex, 'hex');
      if (provided.length !== expected.length) return false;
      return crypto.timingSafeEqual(provided, expected);
    } catch {
      return false;
    }
  });
}

interface VerifiedWebhookEvent {
  type: string;
  data: {
    object: {
      id: string;
      amount_total?: number | null;
      currency?: string | null;
      metadata?: {
        appointmentId?: string;
        customerId?: string;
      } | null;
    };
  };
}

export function verifyAndProcessWebhook(
  rawBody: Buffer,
  signatureHeader: string
): { ok: boolean; status: number; message: string; transaction?: Transaction } {
  let event: VerifiedWebhookEvent;

  try {
    if (stripeClient && isLiveStripeConfigured) {
      if (!(process.env.STRIPE_WEBHOOK_SECRET || '').trim()) {
        return { ok: false, status: 500, message: 'Stripe webhook secret is not configured.' };
      }
      event = stripeClient.webhooks.constructEvent(
        rawBody,
        signatureHeader,
        (process.env.STRIPE_WEBHOOK_SECRET || '').trim()
      ) as unknown as VerifiedWebhookEvent;
    } else {
      const valid = verifyHmacSignature(rawBody, signatureHeader, WEBHOOK_SECRET);
      if (!valid) {
        return { ok: false, status: 400, message: 'Invalid Stripe webhook signature.' };
      }
      event = JSON.parse(rawBody.toString('utf8')) as VerifiedWebhookEvent;
    }
  } catch {
    return { ok: false, status: 400, message: 'Webhook signature verification failed.' };
  }

  const sessionObj = event.data?.object;
  if (!sessionObj || typeof sessionObj.id !== 'string') {
    return { ok: false, status: 400, message: 'Malformed webhook event payload.' };
  }

  const sessionId = sessionObj.id;
  const cached = checkoutSessions.get(sessionId);
  const appointmentId = sessionObj.metadata?.appointmentId || cached?.appointmentId;
  const customerId = sessionObj.metadata?.customerId || cached?.customerId;

  if (!appointmentId || !customerId) {
    return { ok: true, status: 200, message: 'Event ignored (missing appointment metadata).' };
  }

  const appointment = db.appointments.find((a) => a._id === appointmentId);
  if (!appointment) {
    return { ok: true, status: 200, message: 'Event ignored (appointment not found).' };
  }

  const amount =
    typeof sessionObj.amount_total === 'number'
      ? sessionObj.amount_total / 100
      : appointment.servicePrice;
  const currency = (sessionObj.currency || 'usd').toUpperCase();

  if (event.type === 'checkout.session.completed') {
    const existingPaid = db.transactions.find(
      (t) => t.stripeSessionId === sessionId && t.status === 'paid'
    );
    if (existingPaid) {
      if (cached) cached.status = 'paid';
      return { ok: true, status: 200, message: 'Already processed.', transaction: existingPaid };
    }

    if (appointment.status !== 'confirmed') {
      return { ok: false, status: 409, message: 'Appointment is not confirmed for payment.' };
    }

    appointment.paymentStatus = 'paid';
    appointment.updatedAt = new Date().toISOString();

    const transaction: Transaction = {
      _id: generateObjectId(),
      appointmentId: appointment._id,
      customerId: appointment.customerId,
      amount,
      currency,
      stripeSessionId: sessionId,
      status: 'paid',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(transaction);
    db.save();

    if (cached) cached.status = 'paid';
    return { ok: true, status: 200, message: 'Payment verified and recorded.', transaction };
  }

  if (event.type === 'checkout.session.async_payment_failed') {
    const existingFailed = db.transactions.find(
      (t) => t.stripeSessionId === sessionId && t.status === 'failed'
    );
    if (existingFailed) {
      if (cached) cached.status = 'failed';
      return { ok: true, status: 200, message: 'Failure already recorded.', transaction: existingFailed };
    }

    const transaction: Transaction = {
      _id: generateObjectId(),
      appointmentId: appointment._id,
      customerId: appointment.customerId,
      amount,
      currency,
      stripeSessionId: sessionId,
      status: 'failed',
      createdAt: new Date().toISOString(),
    };
    db.transactions.unshift(transaction);
    db.save();

    if (cached) cached.status = 'failed';
    return { ok: true, status: 200, message: 'Failed payment recorded.', transaction };
  }

  if (event.type === 'checkout.session.expired') {
    if (cached) cached.status = 'cancelled';
    return { ok: true, status: 200, message: 'Checkout session expired.' };
  }

  return { ok: true, status: 200, message: `Unhandled event type ${event.type}.` };
}

export function dispatchSignedTestWebhook(
  session: StoredCheckoutSession,
  eventType: 'checkout.session.completed' | 'checkout.session.async_payment_failed' | 'checkout.session.expired'
): { ok: boolean; status: number; message: string; transaction?: Transaction } {
  const payload = {
    id: `evt_test_${crypto.randomBytes(12).toString('hex')}`,
    object: 'event',
    type: eventType,
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: session.sessionId,
        object: 'checkout.session',
        amount_total: Math.round(session.amount * 100),
        currency: session.currency.toLowerCase(),
        payment_status: eventType === 'checkout.session.completed' ? 'paid' : 'unpaid',
        metadata: {
          appointmentId: session.appointmentId,
          customerId: session.customerId,
        },
      },
    },
  };
  const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
  const signature = buildStripeSignatureHeader(rawBody, WEBHOOK_SECRET);
  return verifyAndProcessWebhook(rawBody, signature);
}
