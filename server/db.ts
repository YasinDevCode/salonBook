import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Appointment,
  PublicUser,
  SalonService,
  Transaction,
  UserRole,
} from '../src/shared/types.ts';

export interface StoredUser {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  image: string;
  phone: string;
  role: UserRole;
  isBlocked: boolean;
  authProvider: 'credentials' | 'google';
  createdAt: string;
  updatedAt?: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  services: SalonService[];
  appointments: Appointment[];
  transactions: Transaction[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'salonbook-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'salonbook.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

export function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    image: user.image,
    phone: user.phone,
    role: user.role,
    isBlocked: user.isBlocked,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
  };
}

function createSeedServices(): SalonService[] {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  return [
    {
      _id: generateObjectId(),
      serviceName: 'Precision Cut & Signature Blowout',
      category: 'Haircut & Styling',
      description:
        'Begins with a tailored texture and face-shape consultation, followed by a clarifying scalp cleanse, precision dry-and-wet tailoring, and a luminous round-brush blowout designed to hold effortless movement for days.',
      price: 85,
      duration: 60,
      image: '/src/assets/images/service_haircut_styling_1797434961368.jpg',
      status: 'active',
      createdAt: daysAgo(24),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Dimensional Balayage & Gloss',
      category: 'Hair Coloring',
      description:
        'Hand-painted, low-maintenance ribbons customized to complement your natural base tone. Finished with an ammonia-free botanical gloss treatment and bond-protecting mask for mirror-like depth and softness.',
      price: 210,
      duration: 150,
      image: '/src/assets/images/service_hair_coloring_1797434962537.jpg',
      status: 'active',
      createdAt: daysAgo(22),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Botanical Hydration Facial',
      category: 'Facial & Skincare',
      description:
        'A restorative dermal ritual combining gentle enzymatic exfoliation, chilled jade gua sha lymphatic drainage, hyaluronic barrier infusion, and LED calming light therapy to leave skin visibly balanced and supple.',
      price: 135,
      duration: 75,
      image: '/src/assets/images/service_facial_skincare_1797434963052.jpg',
      status: 'active',
      createdAt: daysAgo(20),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Gel Polish Manicure & Care',
      category: 'Manicure & Pedicure',
      description:
        'Detailed Russian-style cuticle refinement, custom nail shaping, mineral oil exfoliation, warm towel wrap, and your choice of breathable sheer neutral or rich pigmented gel finish cured to a crisp glass shine.',
      price: 60,
      duration: 50,
      image: '/src/assets/images/service_manicure_pedicure_1797434963685.jpg',
      status: 'active',
      createdAt: daysAgo(18),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Warm Basalt Stone Massage',
      category: 'Spa & Massage',
      description:
        'Full-body tension release using hand-smoothed heated volcanic basalt stones paired with cold-pressed eucalyptus and cedarwood body oil. Targets deep shoulder, lower-back, and neck stiffness in a quiet private suite.',
      price: 155,
      duration: 90,
      image: '/src/assets/images/service_spa_massage_1797434961456.jpg',
      status: 'active',
      createdAt: daysAgo(16),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Keratin Silk Repair Ritual',
      category: 'Hair Treatment',
      description:
        'Intensive formaldehyde-free keratin and amino-acid infusion that seals porous cuticles, neutralizes frizz, and cuts daily drying time in half. Ideal for heat-stressed, color-treated, or textured hair.',
      price: 175,
      duration: 105,
      image: 'plate:hair-treatment',
      status: 'active',
      createdAt: daysAgo(14),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Soft Editorial Event Makeup',
      category: 'Makeup',
      description:
        'Skin-first complexion preparation and long-wear camera-ready artistry tailored to your occasion. Emphasizes refined luminosity, subtle sculpted definition, and comfortable breathable wear from ceremony to evening.',
      price: 120,
      duration: 60,
      image: 'plate:makeup',
      status: 'active',
      createdAt: daysAgo(11),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Express Wash & Blowdry Styling',
      category: 'Haircut & Styling',
      description:
        'Refresh your look before meetings or evening plans with a revitalizing botanical cleanse, heat-shield serum application, and sleek straight finish or soft effortless waves.',
      price: 55,
      duration: 40,
      image: 'plate:styling',
      status: 'active',
      createdAt: daysAgo(9),
    },
    {
      _id: generateObjectId(),
      serviceName: 'Private Bridal Suite Preview',
      category: 'Makeup',
      description:
        'Seasonal full hair and makeup trial session hosted in our private sunlit suite with lookbook photography and customized touch-up timing schedule. Currently paused pending seasonal calendar release.',
      price: 290,
      duration: 120,
      image: 'plate:bridal',
      status: 'inactive',
      createdAt: daysAgo(5),
    },
  ];
}

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

class SalonDatabase {
  private data: DatabaseSchema;

  constructor() {
    ensureDirectories();
    this.data = this.load();
    this.bootstrap();
  }

  private load(): DatabaseSchema {
    if (!fs.existsSync(DB_FILE)) {
      return { users: [], services: [], appointments: [], transactions: [] };
    }
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        services: Array.isArray(parsed.services) ? parsed.services : [],
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      };
    } catch {
      return { users: [], services: [], appointments: [], transactions: [] };
    }
  }

  public save(): void {
    ensureDirectories();
    const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  private bootstrap(): void {
    let dirty = false;

    if (this.data.services.length === 0) {
      this.data.services = createSeedServices();
      dirty = true;
    }

    const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envAdminPassword = process.env.ADMIN_PASSWORD || '';
    if (envAdminEmail && envAdminPassword) {
      const existing = this.data.users.find((u) => u.email.toLowerCase() === envAdminEmail);
      const nextHash = hashPassword(envAdminPassword);
      if (existing) {
        existing.role = 'admin';
        existing.isBlocked = false;
        existing.passwordHash = nextHash;
        existing.updatedAt = new Date().toISOString();
      } else {
        this.data.users.push({
          _id: generateObjectId(),
          name: 'Salon Administrator',
          email: envAdminEmail,
          passwordHash: nextHash,
          image: '',
          phone: '',
          role: 'admin',
          isBlocked: false,
          authProvider: 'credentials',
          createdAt: new Date().toISOString(),
        });
      }
      dirty = true;
    }

    if (dirty) {
      this.save();
    }
  }

  public get users(): StoredUser[] {
    return this.data.users;
  }

  public get services(): SalonService[] {
    return this.data.services;
  }

  public get appointments(): Appointment[] {
    return this.data.appointments;
  }

  public get transactions(): Transaction[] {
    return this.data.transactions;
  }

  public hasAdmin(): boolean {
    return this.data.users.some((u) => u.role === 'admin');
  }

  public isEnvAdminConfigured(): boolean {
    return Boolean((process.env.ADMIN_EMAIL || '').trim() && process.env.ADMIN_PASSWORD);
  }
}

export const db = new SalonDatabase();
