import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  HERO_IMAGE_URL,
  SERVICE_CATEGORIES,
  type CategoryCount,
  type SalonService,
} from '../shared/types';
import { apiRequest } from '../lib/api';
import { ServiceCard } from '../components/ServiceCard';
import { ServiceCardSkeleton } from '../components/LoadingSkeleton';
import { useAuth } from '../context/AuthContext';

const CATEGORY_NOTES: Record<string, string> = {
  'Haircut & Styling': 'Tailored cuts, blowouts, and effortless studio finishes.',
  'Hair Coloring': 'Dimensional balayage, glosses, and root refinement.',
  'Hair Treatment': 'Restorative keratin, bond-building, and scalp rituals.',
  'Facial & Skincare': 'Barrier hydration, gua sha drainage, and dermal care.',
  Makeup: 'Skin-first event artistry and calm editorial looks.',
  'Manicure & Pedicure': 'Precision cuticle care and luminous neutral gel finishes.',
  'Spa & Massage': 'Warm basalt stone therapy and restorative bodywork.',
};

export function HomePage() {
  const { user } = useAuth();
  const [featured, setFeatured] = useState<SalonService[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>(
    SERVICE_CATEGORIES.map((category) => ({ category, count: 0 }))
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const loadHomeData = async () => {
    setLoading(true);
    setError('');
    try {
      const [svcRes, catRes] = await Promise.all([
        apiRequest<{ services: SalonService[] }>('/api/services?limit=6'),
        apiRequest<{ categories: CategoryCount[] }>('/api/services/categories'),
      ]);
      setFeatured(svcRes.services);
      setCategories(catRes.categories);
    } catch (err) {
      setError((err as Error).message || 'Unable to load salon services right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHomeData();
  }, []);

  return (
    <div>
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden bg-[#18211D]">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE_URL}
            alt="Sunlit minimalist SalonBook interior with arched mirrors and limestone styling counters"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#101613]/88 via-[#101613]/62 to-[#101613]/22"
        />
        <div className="relative mx-auto flex min-h-[520px] max-w-[1200px] flex-col justify-end px-4 py-16 sm:px-6 lg:min-h-[600px] lg:justify-center lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <h1 className="font-display text-[clamp(2.65rem,5vw,4.35rem)] font-semibold leading-[1.04] tracking-tight text-white">
              Quiet craft for hair, skin, and daily calm.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#E2E8E4] sm:text-[17px]">
              Explore curated salon treatments with clear timing and pricing. Request a preferred
              appointment window online and pay only once our studio desk confirms your visit.
            </p>
            <div className="mt-8">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded bg-white px-6 py-3 text-sm font-semibold text-[#161A18] transition-colors hover:bg-[#EAF0ED]"
              >
                Explore Salon Services
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Studio Facts Strip */}
      <div className="border-b border-[#DFE4E1] bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 divide-y divide-[#ECEFED] px-4 text-sm text-[#4B5650] sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="py-4 sm:pr-6">
            <span className="font-medium text-[#161A18]">Opening Hours</span>
            <span className="mx-2 text-[#BFC9C3]" aria-hidden="true">
              ·
            </span>
            <span>Tue–Sun, 9:00 AM – 8:00 PM</span>
          </div>
          <div className="py-4 sm:px-6">
            <span className="font-medium text-[#161A18]">Seven Disciplines</span>
            <span className="mx-2 text-[#BFC9C3]" aria-hidden="true">
              ·
            </span>
            <span>Hair, Skin, Nails & Spa</span>
          </div>
          <div className="py-4 sm:pl-6">
            <span className="font-medium text-[#161A18]">Verified Checkout</span>
            <span className="mx-2 text-[#BFC9C3]" aria-hidden="true">
              ·
            </span>
            <span>Pay after confirmation</span>
          </div>
        </div>
      </div>

      {/* 2. Dynamic Section 1: Featured Salon Services */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#161A18] sm:text-4xl">
              Featured Salon Services
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5650] sm:text-base">
              Active studio treatments available for online appointment requests.
            </p>
          </div>
          <Link
            to="/services"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#1C3D31] underline decoration-[#BFC9C3] underline-offset-4 transition-colors hover:text-[#142D24] hover:decoration-[#1C3D31]"
          >
            View all services
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <div className="mt-10 rounded-md border border-[#F0C7CF] bg-[#FCECEC]/60 p-6 text-center">
            <p className="text-sm font-medium text-[#881337]">{error}</p>
            <button
              type="button"
              onClick={loadHomeData}
              className="mt-4 rounded border border-[#DFE4E1] bg-white px-4 py-2 text-sm font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2]"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 6 }).map((_, idx) => <ServiceCardSkeleton key={idx} />)
              : featured.map((service) => <ServiceCard key={service._id} service={service} />)}
          </div>
        )}

        {!loading && !error && featured.length === 0 && (
          <div className="mt-10 rounded-md border border-[#DFE4E1] bg-white p-10 text-center">
            <p className="text-sm text-[#4B5650]">
              No active salon services are published yet. Please check back shortly.
            </p>
          </div>
        )}
      </section>

      {/* 3. Dynamic Section 2: Salon Service Categories */}
      <section className="border-y border-[#DFE4E1] bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#161A18] sm:text-4xl">
              Explore by Category
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5650] sm:text-base">
              Browse treatments tailored to your hair, complexion, hands, or relaxation routine.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 divide-y divide-[#DFE4E1] border-y border-[#DFE4E1] md:grid-cols-2 md:divide-y-0">
            {categories.map((item, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              return (
                <Link
                  key={item.category}
                  to={`/services?category=${encodeURIComponent(item.category)}`}
                  className="group flex items-start justify-between gap-4 border-[#DFE4E1] py-6 transition-colors hover:bg-[#FAFBFB] md:border-b md:px-6 md:odd:border-r md:odd:pl-2 md:even:pr-2"
                >
                  <div className="flex items-start gap-4">
                    <span className="font-mono-num pt-1 text-xs text-[#69746E]">{num}</span>
                    <div>
                      <h3 className="text-base font-semibold text-[#161A18] transition-colors group-hover:text-[#1C3D31]">
                        {item.category}
                      </h3>
                      <p className="mt-1 text-sm text-[#4B5650]">
                        {CATEGORY_NOTES[item.category] || 'Curated salon services.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 pt-1">
                    <span className="font-mono-num text-xs text-[#69746E]">
                      {item.count} {item.count === 1 ? 'service' : 'services'}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-[#69746E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#1C3D31]"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Additional Editorial Section: How SalonBook Works */}
      <section className="bg-[#F1F3F2]">
        <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#161A18] sm:text-4xl">
                A calm, three-step booking flow
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5650] sm:text-base">
                Every appointment request is reviewed personally by our studio before any payment is
                collected.
              </p>
            </div>
            {!user && (
              <Link
                to="/sign-up"
                className="shrink-0 whitespace-nowrap rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#142D24]"
              >
                Create Customer Account
              </Link>
            )}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#D6DDD9] pt-10 md:grid-cols-3">
            <div>
              <p className="font-mono-num text-xs font-medium text-[#1C3D31]">01</p>
              <h3 className="mt-3 text-base font-semibold text-[#161A18]">
                Select your treatment
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5650]">
                Compare active salon services by category, duration, and price. Open any treatment
                to review full session notes.
              </p>
            </div>
            <div>
              <p className="font-mono-num text-xs font-medium text-[#1C3D31]">02</p>
              <h3 className="mt-3 text-base font-semibold text-[#161A18]">
                Request date and time
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5650]">
                Pick an open time slot and add optional notes for your stylist. Duplicate bookings
                on reserved slots are prevented automatically.
              </p>
            </div>
            <div>
              <p className="font-mono-num text-xs font-medium text-[#1C3D31]">03</p>
              <h3 className="mt-3 text-base font-semibold text-[#161A18]">
                Confirm and pay securely
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5650]">
                Once our administrator confirms your booking, complete payment through Stripe
                Checkout directly from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
