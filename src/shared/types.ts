export type UserRole = 'customer' | 'admin';

export type ServiceStatus = 'active' | 'inactive';

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid';

export type TransactionStatus = 'paid' | 'failed';

export const SERVICE_CATEGORIES = [
  'Haircut & Styling',
  'Hair Coloring',
  'Hair Treatment',
  'Facial & Skincare',
  'Makeup',
  'Manicure & Pedicure',
  'Spa & Massage',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const TIME_SLOTS = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:30 PM',
  '02:30 PM',
  '03:30 PM',
  '04:30 PM',
  '05:30 PM',
  '06:30 PM',
] as const;

export const HERO_IMAGE_URL = '/src/assets/images/hero_salon_interior_1797434961188.jpg';

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  image: string;
  phone: string;
  role: UserRole;
  isBlocked: boolean;
  authProvider: 'credentials' | 'google';
  createdAt: string;
}

export interface SalonService {
  _id: string;
  serviceName: string;
  category: ServiceCategory;
  description: string;
  price: number;
  duration: number;
  image: string;
  status: ServiceStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface Appointment {
  _id: string;
  serviceId: string;
  customerId: string;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: string;
  message: string;
  servicePrice: number;
  paymentStatus: PaymentStatus;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface PopulatedAppointment extends Appointment {
  service: {
    _id: string;
    serviceName: string;
    category: ServiceCategory;
    image: string;
    duration: number;
    status: ServiceStatus;
  } | null;
  customer?: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    image: string;
  } | null;
}

export interface Transaction {
  _id: string;
  appointmentId: string;
  customerId: string;
  amount: number;
  currency: string;
  stripeSessionId: string;
  status: TransactionStatus;
  createdAt: string;
}

export interface PopulatedTransaction extends Transaction {
  customer: {
    _id: string;
    name: string;
    email: string;
  } | null;
  appointment: {
    _id: string;
    appointmentDate: string;
    timeSlot: string;
    serviceName: string;
  } | null;
}

export interface CategoryCount {
  category: ServiceCategory;
  count: number;
}

export interface CustomerDashboardStats {
  totalRequests: number;
  pending: number;
  confirmed: number;
  cancelled: number;
  paidCount: number;
  recentAppointments: PopulatedAppointment[];
}

export interface AdminDashboardStats {
  totalCustomers: number;
  totalActiveServices: number;
  totalServices: number;
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  totalSuccessfulPayments: number;
  totalRevenue: number;
  recentAppointments: PopulatedAppointment[];
}

export interface CheckoutSessionInfo {
  sessionId: string;
  mode: 'test' | 'stripe';
  amount: number;
  currency: string;
  status: 'open' | 'paid' | 'failed' | 'cancelled';
  appointment: PopulatedAppointment | null;
  transaction: Transaction | null;
}

export function isSafeImageUrl(value: string): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (trimmed.startsWith('plate:')) return /^plate:[a-z0-9-]+$/.test(trimmed);
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(isoOrYmd: string): string {
  if (!isoOrYmd) return '—';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(isoOrYmd)
    ? new Date(`${isoOrYmd}T12:00:00`)
    : new Date(isoOrYmd);
  if (Number.isNaN(date.getTime())) return isoOrYmd;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  return null;
}

export function shortenSessionId(id: string): string {
  if (!id || id.length <= 18) return id || '—';
  return `${id.slice(0, 12)}…${id.slice(-6)}`;
}

export function getTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
