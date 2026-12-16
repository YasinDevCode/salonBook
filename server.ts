import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  isSafeImageUrl,
  SERVICE_CATEGORIES,
  TIME_SLOTS,
  validatePasswordStrength,
  type AdminDashboardStats,
  type Appointment,
  type CategoryCount,
  type CustomerDashboardStats,
  type PopulatedAppointment,
  type PopulatedTransaction,
  type SalonService,
} from './src/shared/types.ts';
import {
  clearAuthCookie,
  isAllowedOrigin,
  requireAuth,
  requireRole,
  setAuthCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  db,
  generateObjectId,
  hashPassword,
  toPublicUser,
  UPLOADS_DIR,
  verifyPassword,
} from './server/db.ts';
import {
  checkoutSessions,
  createCheckoutSessionForAppointment,
  dispatchSignedTestWebhook,
  isLiveStripeConfigured,
  verifyAndProcessWebhook,
} from './server/payments.ts';

const PORT = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === 'production';

export const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Strict origin-checked CORS (never wildcard with credentials)
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.get('origin');
  if (origin && isAllowedOrigin(origin, req)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Stripe webhook MUST receive raw body BEFORE express.json()
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  (req: Request, res: Response) => {
    const signature = req.get('stripe-signature') || '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    const result = verifyAndProcessWebhook(rawBody, signature);
    res.status(result.status).json({ received: result.ok, message: result.message });
  }
);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Serve validated uploaded images safely with path confinement
const UPLOAD_FILENAME_RE = /^[a-f0-9-]+\.(png|jpg|webp)$/;
const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

app.get(['/uploads/:filename', '/api/uploads/:filename'], (req: Request, res: Response) => {
  const filename = req.params.filename || '';
  if (!UPLOAD_FILENAME_RE.test(filename)) {
    res.status(400).json({ message: 'Invalid image filename.' });
    return;
  }
  const baseDir = path.resolve(UPLOADS_DIR);
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(baseDir + path.sep)) {
    res.status(403).json({ message: 'Access denied.' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    res.status(404).json({ message: 'Image not found.' });
    return;
  }
  const ext = filename.split('.').pop() || 'jpg';
  res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// Helper: populate appointment relations
function populateAppointment(
  appt: Appointment,
  includeCustomer: boolean
): PopulatedAppointment {
  const service = db.services.find((s) => s._id === appt.serviceId) || null;
  const customer = includeCustomer
    ? db.users.find((u) => u._id === appt.customerId) || null
    : null;
  return {
    ...appt,
    service: service
      ? {
          _id: service._id,
          serviceName: service.serviceName,
          category: service.category,
          image: service.image,
          duration: service.duration,
          status: service.status,
        }
      : null,
    customer: customer
      ? {
          _id: customer._id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          image: customer.image,
        }
      : undefined,
  };
}

// Validation schemas
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(6).max(128),
  image: z.string().trim().max(500).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(1, 'Password is required.').max(128),
});

const claimAdminSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z.string().min(6).max(128),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  phone: z.string().trim().max(30).optional().default(''),
  image: z.string().trim().max(500).optional().default(''),
});

const serviceCreateSchema = z.object({
  serviceName: z.string().trim().min(3, 'Service name must be at least 3 characters.').max(100),
  category: z.enum(SERVICE_CATEGORIES),
  description: z.string().trim().min(15, 'Description must be at least 15 characters.').max(1500),
  price: z.coerce.number().positive('Price must be a positive number.').max(50000),
  duration: z.coerce
    .number()
    .int('Duration must be a whole number of minutes.')
    .positive('Duration must be a positive number.')
    .max(720),
  image: z.string().trim().min(1, 'Please upload a service image.').max(500),
  status: z.enum(['active', 'inactive']).optional().default('active'),
});

const serviceUpdateSchema = serviceCreateSchema.partial();

const appointmentCreateSchema = z.object({
  serviceId: z.string().trim().min(1, 'Service ID is required.').max(64),
  appointmentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a valid appointment date (YYYY-MM-DD).'),
  timeSlot: z.enum(TIME_SLOTS, { message: 'Please choose a valid time slot.' }),
  message: z.string().trim().max(500).optional().default(''),
});

function detectImageType(buffer: Buffer): { ext: 'png' | 'jpg' | 'webp'; mime: string } | null {
  if (buffer.length < 12) return null;
  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // WebP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// ========================
// AUTH ROUTES
// ========================

app.get('/api/auth/setup-status', (_req: Request, res: Response) => {
  res.json({
    adminClaimRequired: !db.hasAdmin() && !db.isEnvAdminConfigured(),
    googleConfigured: Boolean(
      (process.env.GOOGLE_CLIENT_ID || '').trim() &&
        (process.env.GOOGLE_CLIENT_SECRET || '').trim()
    ),
    stripeMode: isLiveStripeConfigured ? 'stripe' : 'test',
  });
});

app.post('/api/auth/claim-admin', (req: Request, res: Response) => {
  if (db.isEnvAdminConfigured() || db.hasAdmin()) {
    res.status(403).json({
      message: 'An administrator account has already been configured for this salon.',
    });
    return;
  }

  const parsed = claimAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
    return;
  }

  const passwordErr = validatePasswordStrength(parsed.data.password);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  const adminUser = {
    _id: generateObjectId(),
    name: parsed.data.name,
    email: normalizedEmail,
    passwordHash: hashPassword(parsed.data.password),
    image: '',
    phone: '',
    role: 'admin' as const,
    isBlocked: false,
    authProvider: 'credentials' as const,
    createdAt: new Date().toISOString(),
  };

  db.users.push(adminUser);
  db.save();

  const token = signAuthToken(adminUser);
  setAuthCookie(req, res, token);
  res.status(201).json({ user: toPublicUser(adminUser), token });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
    return;
  }

  const passwordErr = validatePasswordStrength(parsed.data.password);
  if (passwordErr) {
    res.status(400).json({ message: passwordErr });
    return;
  }

  if (parsed.data.image && !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ message: 'Profile image must be a valid HTTP(S) or uploaded image URL.' });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  // Always enforce customer role on public registration
  const newUser = {
    _id: generateObjectId(),
    name: parsed.data.name,
    email: normalizedEmail,
    passwordHash: hashPassword(parsed.data.password),
    image: parsed.data.image || '',
    phone: '',
    role: 'customer' as const,
    isBlocked: false,
    authProvider: 'credentials' as const,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  db.save();

  const token = signAuthToken(newUser);
  setAuthCookie(req, res, token);
  res.status(201).json({ user: toPublicUser(newUser), token });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  if (user.isBlocked) {
    res.status(403).json({
      code: 'USER_BLOCKED',
      message: 'Your account has been suspended. Please contact the salon administrator.',
    });
    return;
  }

  const token = signAuthToken(user);
  setAuthCookie(req, res, token);
  res.json({ user: toPublicUser(user), token });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.authUser!;
  const freshToken = signAuthToken(user);
  res.json({ user: toPublicUser(user), token: freshToken });
});

app.post('/api/auth/google', (_req: Request, res: Response) => {
  const configured = Boolean(
    (process.env.GOOGLE_CLIENT_ID || '').trim() &&
      (process.env.GOOGLE_CLIENT_SECRET || '').trim()
  );
  if (!configured) {
    res.status(501).json({
      message:
        'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it, or sign in with email and password.',
    });
    return;
  }
  res.status(501).json({
    message: 'Redirect Google OAuth flow requires an authorized callback URI matching your deployment domain.',
  });
});

// ========================
// PROFILE ROUTES
// ========================

app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }

  if (parsed.data.image && !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ message: 'Profile image must be a valid HTTP(S) or uploaded image URL.' });
    return;
  }

  const user = req.authUser!;
  // Strictly allow only name, phone, image — never role or isBlocked
  user.name = parsed.data.name;
  user.phone = parsed.data.phone;
  user.image = parsed.data.image;
  user.updatedAt = new Date().toISOString();
  db.save();

  res.json({ user: toPublicUser(user), message: 'Profile updated successfully.' });
});

// ========================
// IMAGE UPLOAD ROUTE
// ========================

const uploadBuckets = new Map<string, { count: number; resetAt: number }>();

function checkUploadRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxUploads = 25;
  const entry = uploadBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    uploadBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxUploads) return false;
  entry.count += 1;
  return true;
}

// Allow profile image upload (during sign-up/profile) and service uploads with strict magic-byte validation + size cap
app.post('/api/uploads/image', (req: Request, res: Response) => {
  const hasHeader = (req.get('x-requested-with') || '').toLowerCase() === 'xmlhttprequest';
  const hasAuth = (req.get('authorization') || '').startsWith('Bearer ');
  if (!hasHeader && !hasAuth) {
    res.status(403).json({ message: 'Upload request header required.' });
    return;
  }
  const clientIp = req.ip || 'unknown';
  if (!checkUploadRateLimit(clientIp)) {
    res.status(429).json({ message: 'Too many uploads. Please wait a few minutes and try again.' });
    return;
  }

  upload.single('image')(req, res, async (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ message: 'Image must be 5 MB or smaller.' });
        return;
      }
      res.status(400).json({ message: 'Image upload failed.' });
      return;
    }
    if (err || !req.file) {
      res.status(400).json({ message: 'Please select a PNG, JPEG, or WebP image to upload.' });
      return;
    }

    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      res.status(400).json({ message: 'Unsupported file format. Only PNG, JPEG, and WebP images are allowed.' });
      return;
    }

    const imgbbKey = (process.env.IMGBB_API_KEY || '').trim();
    if (imgbbKey) {
      try {
        const form = new URLSearchParams();
        form.set('image', req.file.buffer.toString('base64'));
        const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        });
        const json = (await response.json()) as { success?: boolean; data?: { url?: string } };
        const hostedUrl = json?.data?.url || '';
        if (response.ok && json?.success && isSafeImageUrl(hostedUrl)) {
          res.status(201).json({ url: hostedUrl, provider: 'imgbb' });
          return;
        }
      } catch {
        // Fall through to local validated storage if ImgBB is unreachable
      }
    }

    try {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const filename = `${crypto.randomUUID()}.${detected.ext}`;
      const baseDir = path.resolve(UPLOADS_DIR);
      const target = path.resolve(baseDir, filename);
      if (!target.startsWith(baseDir + path.sep)) {
        res.status(400).json({ message: 'Invalid upload destination.' });
        return;
      }
      fs.writeFileSync(target, req.file.buffer);
      res.status(201).json({ url: `/api/uploads/${filename}`, provider: 'local' });
    } catch {
      res.status(500).json({ message: 'Failed to save uploaded image.' });
    }
  });
});

// ========================
// PUBLIC SERVICES ROUTES
// ========================

app.get('/api/services', (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';
  const limitRaw = typeof req.query.limit === 'string' ? Number(req.query.limit) : 0;

  // Public endpoint returns active services ONLY
  let list = db.services.filter((s) => s.status === 'active');

  if (search) {
    list = list.filter((s) => s.serviceName.toLowerCase().includes(search));
  }
  if (category && category !== 'all') {
    list = list.filter((s) => s.category === category);
  }

  if (sort === 'price_asc') {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    list = [...list].sort((a, b) => b.price - a.price);
  } else {
    list = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  if (Number.isFinite(limitRaw) && limitRaw > 0) {
    list = list.slice(0, Math.min(limitRaw, 50));
  }

  res.json({ services: list, total: list.length });
});

app.get('/api/services/categories', (_req: Request, res: Response) => {
  const active = db.services.filter((s) => s.status === 'active');
  const categories: CategoryCount[] = SERVICE_CATEGORIES.map((category) => ({
    category,
    count: active.filter((s) => s.category === category).length,
  }));
  res.json({ categories });
});

app.get('/api/services/:id', (req: Request, res: Response) => {
  const id = req.params.id || '';
  const service = db.services.find((s) => s._id === id);
  if (!service) {
    res.status(404).json({ message: 'Salon service not found.' });
    return;
  }
  res.json({ service });
});

app.get('/api/services/:id/booked-slots', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ message: 'Valid date (YYYY-MM-DD) is required.' });
    return;
  }
  const bookedSlots = db.appointments
    .filter(
      (a) =>
        a.appointmentDate === date && (a.status === 'pending' || a.status === 'confirmed')
    )
    .map((a) => a.timeSlot);
  res.json({ bookedSlots: Array.from(new Set(bookedSlots)) });
});

// ========================
// CUSTOMER ROUTES
// ========================

app.get(
  '/api/customer/dashboard',
  requireAuth,
  requireRole('customer'),
  (req: AuthenticatedRequest, res: Response) => {
    const mine = db.appointments
      .filter((a) => a.customerId === req.authUser!._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const stats: CustomerDashboardStats = {
      totalRequests: mine.length,
      pending: mine.filter((a) => a.status === 'pending').length,
      confirmed: mine.filter((a) => a.status === 'confirmed').length,
      cancelled: mine.filter((a) => a.status === 'cancelled').length,
      paidCount: mine.filter((a) => a.paymentStatus === 'paid').length,
      recentAppointments: mine.slice(0, 5).map((a) => populateAppointment(a, false)),
    };
    res.json(stats);
  }
);

app.get(
  '/api/appointments/my',
  requireAuth,
  requireRole('customer'),
  (req: AuthenticatedRequest, res: Response) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    let mine = db.appointments
      .filter((a) => a.customerId === req.authUser!._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (['pending', 'confirmed', 'cancelled'].includes(statusFilter)) {
      mine = mine.filter((a) => a.status === statusFilter);
    }

    res.json({ appointments: mine.map((a) => populateAppointment(a, false)) });
  }
);

app.post(
  '/api/appointments',
  requireAuth,
  requireRole('customer'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = appointmentCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid booking request.' });
      return;
    }

    const { serviceId, appointmentDate, timeSlot, message } = parsed.data;
    const service = db.services.find((s) => s._id === serviceId);
    if (!service) {
      res.status(404).json({ message: 'Selected salon service was not found.' });
      return;
    }
    if (service.status !== 'active') {
      res.status(400).json({ message: 'This service is currently unavailable for booking.' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (appointmentDate < today) {
      res.status(400).json({ message: 'Appointment date cannot be in the past.' });
      return;
    }

    const conflict = db.appointments.some(
      (a) =>
        a.appointmentDate === appointmentDate &&
        a.timeSlot === timeSlot &&
        (a.status === 'pending' || a.status === 'confirmed')
    );
    if (conflict) {
      res.status(409).json({
        message: `The ${timeSlot} slot on ${appointmentDate} is already reserved. Please pick another time.`,
      });
      return;
    }

    const appointment: Appointment = {
      _id: generateObjectId(),
      serviceId: service._id,
      customerId: req.authUser!._id,
      appointmentDate,
      timeSlot,
      message: message || '',
      servicePrice: service.price,
      paymentStatus: 'unpaid',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    db.appointments.unshift(appointment);
    db.save();

    res.status(201).json({
      appointment: populateAppointment(appointment, false),
      message: 'Appointment request submitted. Awaiting salon confirmation.',
    });
  }
);

app.patch(
  '/api/appointments/:id/cancel',
  requireAuth,
  requireRole('customer'),
  (req: AuthenticatedRequest, res: Response) => {
    const appointment = db.appointments.find((a) => a._id === req.params.id);
    if (!appointment) {
      res.status(404).json({ message: 'Appointment not found.' });
      return;
    }
    if (appointment.customerId !== req.authUser!._id) {
      res.status(403).json({ message: 'You can only cancel your own appointment requests.' });
      return;
    }
    if (appointment.status !== 'pending') {
      res.status(400).json({
        message: 'Only pending appointment requests can be cancelled by customers.',
      });
      return;
    }

    appointment.status = 'cancelled';
    appointment.updatedAt = new Date().toISOString();
    db.save();

    res.json({
      appointment: populateAppointment(appointment, false),
      message: 'Appointment request cancelled.',
    });
  }
);

// ========================
// PAYMENT ROUTES
// ========================

app.post(
  '/api/payments/create-checkout-session',
  requireAuth,
  requireRole('customer'),
  async (req: AuthenticatedRequest, res: Response) => {
    const appointmentId = typeof req.body?.appointmentId === 'string' ? req.body.appointmentId : '';
    const appointment = db.appointments.find((a) => a._id === appointmentId);
    if (!appointment) {
      res.status(404).json({ message: 'Appointment not found.' });
      return;
    }
    if (appointment.customerId !== req.authUser!._id) {
      res.status(403).json({ message: 'You can only pay for your own appointments.' });
      return;
    }
    if (appointment.status !== 'confirmed') {
      res.status(400).json({
        message: 'Only confirmed appointments are eligible for payment.',
      });
      return;
    }
    if (appointment.paymentStatus === 'paid') {
      res.status(409).json({ message: 'This appointment has already been paid.' });
      return;
    }

    const service = db.services.find((s) => s._id === appointment.serviceId);
    const serviceName = service?.serviceName || 'SalonBook Appointment';

    try {
      const result = await createCheckoutSessionForAppointment(
        req,
        appointment,
        serviceName,
        req.authUser!.email
      );
      res.status(201).json(result);
    } catch {
      res.status(502).json({ message: 'Unable to initialize Stripe checkout right now.' });
    }
  }
);

app.get(
  '/api/payments/session/:sessionId',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.params.sessionId || '';
    const user = req.authUser!;

    const cached = checkoutSessions.get(sessionId);
    const transaction = db.transactions.find((t) => t.stripeSessionId === sessionId) || null;

    if (!cached && !transaction) {
      res.status(404).json({ message: 'Checkout session not found.' });
      return;
    }

    const ownerId = cached?.customerId || transaction?.customerId;
    if (user.role !== 'admin' && ownerId !== user._id) {
      res.status(403).json({ message: 'Access denied to this payment session.' });
      return;
    }

    const appointmentId = cached?.appointmentId || transaction?.appointmentId;
    const appointment = appointmentId
      ? db.appointments.find((a) => a._id === appointmentId) || null
      : null;

    res.json({
      sessionId,
      mode: cached?.mode || (isLiveStripeConfigured ? 'stripe' : 'test'),
      amount: cached?.amount ?? transaction?.amount ?? 0,
      currency: cached?.currency ?? transaction?.currency ?? 'USD',
      status:
        transaction?.status === 'paid'
          ? 'paid'
          : transaction?.status === 'failed'
            ? 'failed'
            : cached?.status || 'open',
      appointment: appointment ? populateAppointment(appointment, true) : null,
      transaction,
    });
  }
);

// Built-in signed test-mode checkout simulator (disabled when STRIPE_SECRET_KEY is set)
app.post(
  '/api/payments/test-checkout/:sessionId/complete',
  requireAuth,
  requireRole('customer'),
  (req: AuthenticatedRequest, res: Response) => {
    if (isLiveStripeConfigured) {
      res.status(404).json({ message: 'Test checkout is disabled while live Stripe is active.' });
      return;
    }

    const sessionId = req.params.sessionId || '';
    const session = checkoutSessions.get(sessionId);
    if (!session || session.mode !== 'test') {
      res.status(404).json({ message: 'Checkout session not found.' });
      return;
    }
    if (session.customerId !== req.authUser!._id) {
      res.status(403).json({ message: 'Access denied.' });
      return;
    }
    if (session.status === 'paid') {
      res.json({ status: 'paid', redirectUrl: `/payment/success?session_id=${sessionId}` });
      return;
    }

    const outcome = req.body?.outcome;
    if (outcome === 'cancelled') {
      dispatchSignedTestWebhook(session, 'checkout.session.expired');
      res.json({ status: 'cancelled', redirectUrl: `/payment/cancel?session_id=${sessionId}` });
      return;
    }

    if (outcome === 'failed') {
      const result = dispatchSignedTestWebhook(session, 'checkout.session.async_payment_failed');
      res.status(result.ok ? 200 : result.status).json({
        status: 'failed',
        message: 'Card was declined in test mode. Transaction logged as failed.',
        redirectUrl: `/payment/cancel?session_id=${sessionId}&reason=failed`,
      });
      return;
    }

    if (outcome === 'paid') {
      const result = dispatchSignedTestWebhook(session, 'checkout.session.completed');
      if (!result.ok) {
        res.status(result.status).json({ message: result.message });
        return;
      }
      res.json({
        status: 'paid',
        redirectUrl: `/payment/success?session_id=${sessionId}`,
        transaction: result.transaction,
      });
      return;
    }

    res.status(400).json({ message: 'Invalid checkout outcome.' });
  }
);

// ========================
// ADMIN ROUTES
// ========================

app.get(
  '/api/admin/dashboard',
  requireAuth,
  requireRole('admin'),
  (_req: AuthenticatedRequest, res: Response) => {
    const customers = db.users.filter((u) => u.role === 'customer');
    const paidTransactions = db.transactions.filter((t) => t.status === 'paid');
    const sortedAppointments = [...db.appointments].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );

    const stats: AdminDashboardStats = {
      totalCustomers: customers.length,
      totalActiveServices: db.services.filter((s) => s.status === 'active').length,
      totalServices: db.services.length,
      totalAppointments: db.appointments.length,
      pendingAppointments: db.appointments.filter((a) => a.status === 'pending').length,
      confirmedAppointments: db.appointments.filter((a) => a.status === 'confirmed').length,
      cancelledAppointments: db.appointments.filter((a) => a.status === 'cancelled').length,
      totalSuccessfulPayments: paidTransactions.length,
      totalRevenue: paidTransactions.reduce((sum, t) => sum + t.amount, 0),
      recentAppointments: sortedAppointments.slice(0, 6).map((a) => populateAppointment(a, true)),
    };
    res.json(stats);
  }
);

app.get(
  '/api/admin/services',
  requireAuth,
  requireRole('admin'),
  (_req: AuthenticatedRequest, res: Response) => {
    const sorted = [...db.services].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ services: sorted });
  }
);

app.post(
  '/api/admin/services',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = serviceCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid service data.' });
      return;
    }
    if (!isSafeImageUrl(parsed.data.image)) {
      res.status(400).json({ message: 'Invalid uploaded image reference.' });
      return;
    }

    const service: SalonService = {
      _id: generateObjectId(),
      serviceName: parsed.data.serviceName,
      category: parsed.data.category,
      description: parsed.data.description,
      price: Number(parsed.data.price),
      duration: Number(parsed.data.duration),
      image: parsed.data.image,
      status: parsed.data.status,
      createdAt: new Date().toISOString(),
    };

    db.services.unshift(service);
    db.save();
    res.status(201).json({ service, message: 'Salon service created successfully.' });
  }
);

app.patch(
  '/api/admin/services/:id',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const service = db.services.find((s) => s._id === req.params.id);
    if (!service) {
      res.status(404).json({ message: 'Service not found.' });
      return;
    }

    const parsed = serviceUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid service update.' });
      return;
    }

    if (parsed.data.image !== undefined && !isSafeImageUrl(parsed.data.image)) {
      res.status(400).json({ message: 'Invalid image reference.' });
      return;
    }

    if (parsed.data.serviceName !== undefined) service.serviceName = parsed.data.serviceName;
    if (parsed.data.category !== undefined) service.category = parsed.data.category;
    if (parsed.data.description !== undefined) service.description = parsed.data.description;
    if (parsed.data.price !== undefined) service.price = Number(parsed.data.price);
    if (parsed.data.duration !== undefined) service.duration = Number(parsed.data.duration);
    if (parsed.data.image !== undefined) service.image = parsed.data.image;
    if (parsed.data.status !== undefined) service.status = parsed.data.status;
    service.updatedAt = new Date().toISOString();

    db.save();
    res.json({ service, message: 'Service updated successfully.' });
  }
);

app.delete(
  '/api/admin/services/:id',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const idx = db.services.findIndex((s) => s._id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ message: 'Service not found.' });
      return;
    }
    const [removed] = db.services.splice(idx, 1);
    db.save();
    res.json({ message: `"${removed.serviceName}" has been deleted.` });
  }
);

app.get(
  '/api/admin/appointments',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    let list = [...db.appointments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (['pending', 'confirmed', 'cancelled'].includes(statusFilter)) {
      list = list.filter((a) => a.status === statusFilter);
    }
    res.json({ appointments: list.map((a) => populateAppointment(a, true)) });
  }
);

app.patch(
  '/api/admin/appointments/:id/status',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const nextStatus = req.body?.status;
    if (nextStatus !== 'confirmed' && nextStatus !== 'cancelled') {
      res.status(400).json({ message: 'Status must be either "confirmed" or "cancelled".' });
      return;
    }

    const appointment = db.appointments.find((a) => a._id === req.params.id);
    if (!appointment) {
      res.status(404).json({ message: 'Appointment not found.' });
      return;
    }

    if (nextStatus === 'confirmed' && appointment.status !== 'pending') {
      res.status(400).json({ message: 'Only pending appointments can be confirmed.' });
      return;
    }
    if (nextStatus === 'cancelled' && appointment.status === 'cancelled') {
      res.status(400).json({ message: 'This appointment is already cancelled.' });
      return;
    }
    if (nextStatus === 'cancelled' && appointment.paymentStatus === 'paid') {
      res.status(400).json({ message: 'Paid appointments cannot be cancelled directly.' });
      return;
    }

    appointment.status = nextStatus;
    appointment.updatedAt = new Date().toISOString();
    db.save();

    res.json({
      appointment: populateAppointment(appointment, true),
      message:
        nextStatus === 'confirmed'
          ? 'Appointment confirmed. The customer can now complete payment.'
          : 'Appointment cancelled.',
    });
  }
);

app.get(
  '/api/admin/users',
  requireAuth,
  requireRole('admin'),
  (_req: AuthenticatedRequest, res: Response) => {
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((u) => ({
        ...toPublicUser(u),
        appointmentCount: db.appointments.filter((a) => a.customerId === u._id).length,
      }));
    res.json({ users: customers });
  }
);

app.patch(
  '/api/admin/users/:id/block',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const isBlocked = req.body?.isBlocked;
    if (typeof isBlocked !== 'boolean') {
      res.status(400).json({ message: 'isBlocked boolean is required.' });
      return;
    }
    const target = db.users.find((u) => u._id === req.params.id);
    if (!target || target.role !== 'customer') {
      res.status(404).json({ message: 'Customer not found.' });
      return;
    }
    if (target._id === req.authUser!._id) {
      res.status(400).json({ message: 'You cannot block your own account.' });
      return;
    }

    target.isBlocked = isBlocked;
    target.updatedAt = new Date().toISOString();
    db.save();

    res.json({
      user: toPublicUser(target),
      message: isBlocked
        ? `${target.name} has been blocked from protected features.`
        : `${target.name} has been unblocked.`,
    });
  }
);

// Immutable transactions read endpoint (no manual status update route allowed)
app.get(
  '/api/admin/transactions',
  requireAuth,
  requireRole('admin'),
  (_req: AuthenticatedRequest, res: Response) => {
    const list: PopulatedTransaction[] = [...db.transactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((t) => {
        const customer = db.users.find((u) => u._id === t.customerId) || null;
        const appt = db.appointments.find((a) => a._id === t.appointmentId) || null;
        const service = appt ? db.services.find((s) => s._id === appt.serviceId) || null : null;
        return {
          ...t,
          customer: customer
            ? { _id: customer._id, name: customer.name, email: customer.email }
            : null,
          appointment: appt
            ? {
                _id: appt._id,
                appointmentDate: appt.appointmentDate,
                timeSlot: appt.timeSlot,
                serviceName: service?.serviceName || 'Removed Service',
              }
            : null,
        };
      });
    res.json({ transactions: list });
  }
);

// Reject any unknown /api route with clean JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

// ========================
// FRONTEND / VITE SERVING
// ========================

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Application build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SalonBook server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start SalonBook server:', err);
    process.exit(1);
  });
}

export default app;
