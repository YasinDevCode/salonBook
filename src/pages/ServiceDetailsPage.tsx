import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock } from 'lucide-react';
import {
  formatCurrency,
  formatDuration,
  getTodayYmd,
  TIME_SLOTS,
  type SalonService,
} from '../shared/types';
import { apiRequest, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ServiceMedia } from '../components/ServiceMedia';
import { PageLoader } from '../components/LoadingSkeleton';

function getTomorrowYmd(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function ServiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [service, setService] = useState<SalonService | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState('');

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState(getTomorrowYmd());
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [message, setMessage] = useState('');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadService = useCallback(async () => {
    if (!id) {
      setNotFoundError('Invalid service link.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFoundError('');
    try {
      const data = await apiRequest<{ service: SalonService }>(`/api/services/${encodeURIComponent(id)}`);
      setService(data.service);
    } catch (err) {
      setNotFoundError(
        err instanceof ApiError && err.status === 404
          ? 'We could not find a salon service matching that address.'
          : (err as Error).message || 'Unable to load service details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadService();
  }, [loadService]);

  const loadBookedSlots = useCallback(
    async (dateStr: string) => {
      if (!id || !dateStr || !showBookingForm) return;
      setLoadingSlots(true);
      try {
        const data = await apiRequest<{ bookedSlots: string[] }>(
          `/api/services/${encodeURIComponent(id)}/booked-slots?date=${encodeURIComponent(dateStr)}`
        );
        setBookedSlots(data.bookedSlots);
        setTimeSlot((prev) => (data.bookedSlots.includes(prev) ? '' : prev));
      } catch {
        setBookedSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    },
    [id, showBookingForm]
  );

  useEffect(() => {
    void loadBookedSlots(appointmentDate);
  }, [appointmentDate, loadBookedSlots]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!service || service.status !== 'active') {
      setFormError('This service is currently inactive and cannot be booked.');
      return;
    }
    if (!appointmentDate) {
      setFormError('Please select an appointment date.');
      return;
    }
    if (!timeSlot) {
      setFormError('Please choose an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/appointments', {
        method: 'POST',
        body: {
          serviceId: service._id,
          appointmentDate,
          timeSlot,
          message: message.trim(),
        },
      });
      toast.success(res.message || 'Appointment request submitted.');
      navigate('/dashboard/customer/appointments');
    } catch (err) {
      const msg = (err as Error).message || 'Could not submit your appointment request.';
      setFormError(msg);
      toast.error(msg);
      if (err instanceof ApiError && err.status === 409) {
        void loadBookedSlots(appointmentDate);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading treatment details…" />;
  }

  if (notFoundError || !service) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">Service unavailable</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5650]">
          {notFoundError || 'The requested salon service could not be found.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/services"
            className="rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#142D24]"
          >
            Browse Services
          </Link>
        </div>
      </div>
    );
  }

  const isActive = service.status === 'active';
  const isAdmin = user?.role === 'admin';

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5650] transition-colors hover:text-[#161A18]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Browse Services
      </Link>

      <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left: Sticky image gallery */}
        <div className="lg:sticky lg:top-24 lg:col-span-7">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-md border border-[#DFE4E1] bg-[#EAEFED]">
            <ServiceMedia
              src={service.image}
              alt={service.serviceName}
              category={service.category}
            />
          </div>

          <div className="mt-8 border-t border-[#DFE4E1] pt-6">
            <h2 className="text-sm font-semibold text-[#161A18]">What to expect</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#4B5650]">
              <li>Requests begin as pending while our desk confirms stylist availability.</li>
              <li>Payment is never collected upfront; pay via Stripe after confirmation.</li>
              <li>Pending requests may be cancelled directly from your customer dashboard.</li>
            </ul>
          </div>
        </div>

        {/* Right: Contiguous purchase / booking module */}
        <div className="rounded-md border border-[#DFE4E1] bg-white p-6 sm:p-8 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs text-[#69746E]">
            <span>{service.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatDuration(service.duration)}</span>
            {!isActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#881337]">Inactive</span>
              </>
            )}
          </div>

          <h1 className="font-display mt-3 text-3xl font-semibold leading-tight text-[#161A18] sm:text-4xl">
            {service.serviceName}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 border-b border-[#ECEFED] pb-5">
            <span className="font-mono-num text-2xl font-medium text-[#161A18]">
              {formatCurrency(service.price)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[#69746E]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Est. {service.duration} minutes
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#4B5650]">{service.description}</p>

          <div className="mt-7 border-t border-[#ECEFED] pt-6">
            {!isActive ? (
              <div className="rounded border border-[#DFE4E1] bg-[#F1F3F2] p-4 text-sm text-[#4B5650]">
                This treatment is currently inactive and cannot accept new appointment requests.
              </div>
            ) : isAdmin ? (
              <div className="space-y-3 rounded border border-[#DFE4E1] bg-[#F1F3F2] p-4 text-sm text-[#4B5650]">
                <p>
                  You are signed in as an administrator. Customer appointment requests can only be
                  submitted from a customer account.
                </p>
                <Link
                  to={`/dashboard/admin/services/${service._id}/edit`}
                  className="inline-block font-medium text-[#1C3D31] underline underline-offset-4 hover:text-[#142D24]"
                >
                  Edit this service in Admin Console
                </Link>
              </div>
            ) : !showBookingForm ? (
              <button
                type="button"
                onClick={() => setShowBookingForm(true)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded bg-[#1C3D31] px-5 text-sm font-medium text-white transition-colors hover:bg-[#142D24]"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Request Appointment
              </button>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#161A18]">
                    Request an Appointment
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowBookingForm(false)}
                    className="text-xs font-medium text-[#69746E] hover:text-[#161A18]"
                  >
                    Cancel
                  </button>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded border border-[#F0C7CF] bg-[#FCECEC] px-3.5 py-2.5 text-xs font-medium text-[#881337]"
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="appointment-date"
                    className="block text-xs font-medium text-[#161A18]"
                  >
                    Appointment Date
                  </label>
                  <input
                    id="appointment-date"
                    type="date"
                    required
                    min={getTodayYmd()}
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#161A18]">Available Time Slot</span>
                    {loadingSlots && (
                      <span className="text-xs text-[#69746E]">Checking slots…</span>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const isBooked = bookedSlots.includes(slot);
                      const isSelected = timeSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setTimeSlot(slot)}
                          className={`flex h-10 items-center justify-center rounded border px-2 text-xs font-medium transition-colors font-mono-num ${
                            isBooked
                              ? 'cursor-not-allowed border-[#ECEFED] bg-[#F5F7F6] text-[#9AA49E] line-through'
                              : isSelected
                                ? 'border-[#1C3D31] bg-[#1C3D31] text-white'
                                : 'border-[#DFE4E1] bg-white text-[#161A18] hover:border-[#1C3D31]'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="appointment-message"
                    className="block text-xs font-medium text-[#161A18]"
                  >
                    Additional Message <span className="text-[#69746E]">(optional)</span>
                  </label>
                  <textarea
                    id="appointment-message"
                    rows={3}
                    maxLength={500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share stylist preferences, hair length, or skin sensitivities…"
                    className="mt-1.5 w-full rounded border border-[#DFE4E1] bg-white px-3 py-2 text-sm text-[#161A18] placeholder:text-[#69746E] focus:border-[#1C3D31]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-11 w-full items-center justify-center rounded bg-[#1C3D31] px-4 text-sm font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
                >
                  {submitting ? 'Submitting request…' : 'Submit Appointment Request'}
                </button>
                <p className="text-center text-xs text-[#69746E]">
                  Saved as Pending · Payment requested only after confirmation
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
