import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import {
  SERVICE_CATEGORIES,
  type SalonService,
  type ServiceCategory,
  type ServiceStatus,
} from '../../shared/types';
import { apiRequest, uploadImageFile } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { ServiceMedia } from '../../components/ServiceMedia';
import { PageLoader } from '../../components/LoadingSkeleton';

export function AdminServiceFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEditing);
  const [serviceName, setServiceName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>(SERVICE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [status, setStatus] = useState<ServiceStatus>('active');
  const [image, setImage] = useState('');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing || !id) return;
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<{ service: SalonService }>(
          `/api/services/${encodeURIComponent(id)}`
        );
        if (!active) return;
        const s = res.service;
        setServiceName(s.serviceName);
        setCategory(s.category);
        setDescription(s.description);
        setPrice(String(s.price));
        setDuration(String(s.duration));
        setStatus(s.status);
        setImage(s.image);
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Could not load service for editing.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadImageFile(file);
      setImage(res.url);
      toast.success('Service image uploaded.');
    } catch (err) {
      const msg = (err as Error).message || 'Image upload failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedPrice = Number(price);
    const parsedDuration = Number(duration);

    if (serviceName.trim().length < 3) {
      setError('Service name must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Description must be at least 15 characters.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Price must be a positive number.');
      return;
    }
    if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
      setError('Estimated duration must be a positive whole number of minutes.');
      return;
    }
    if (!image) {
      setError('Please upload a service image before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        serviceName: serviceName.trim(),
        category,
        description: description.trim(),
        price: parsedPrice,
        duration: parsedDuration,
        status,
        image,
      };
      if (isEditing && id) {
        const res = await apiRequest<{ message: string }>(`/api/admin/services/${id}`, {
          method: 'PATCH',
          body: payload,
        });
        toast.success(res.message || 'Service updated.');
      } else {
        const res = await apiRequest<{ message: string }>('/api/admin/services', {
          method: 'POST',
          body: payload,
        });
        toast.success(res.message || 'Service created.');
      }
      navigate('/dashboard/admin/services');
    } catch (err) {
      const msg = (err as Error).message || 'Unable to save service.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading service…" />;

  return (
    <div className="max-w-3xl">
      <Link
        to="/dashboard/admin/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5650] hover:text-[#161A18]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Manage Services
      </Link>

      <div className="mt-4 border-b border-[#DFE4E1] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">
          {isEditing ? 'Update Service' : 'Add New Service'}
        </h1>
        <p className="mt-1.5 text-sm text-[#4B5650]">
          Upload a treatment photograph (PNG, JPEG, or WebP) and configure pricing and duration.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-md border border-[#DFE4E1] bg-white p-6 sm:p-8"
        noValidate
      >
        {error && (
          <div
            role="alert"
            className="rounded border border-[#F0C7CF] bg-[#FCECEC] px-3.5 py-2.5 text-xs font-medium text-[#881337]"
          >
            {error}
          </div>
        )}

        {/* Service Image Upload (File upload only, no URL input) */}
        <div>
          <span className="block text-xs font-medium text-[#161A18]">Service Image</span>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="aspect-[4/3] overflow-hidden rounded border border-[#DFE4E1] bg-[#F1F3F2] sm:col-span-5">
              {image ? (
                <ServiceMedia src={image} alt={serviceName || 'Service preview'} category={category} />
              ) : (
                <div className="flex h-full items-center justify-center p-4 text-center text-xs text-[#69746E]">
                  No image uploaded yet
                </div>
              )}
            </div>
            <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded border border-dashed border-[#BFC9C3] bg-[#FAFBFB] p-5 text-center transition-colors hover:border-[#1C3D31] sm:col-span-7">
              <Upload className="h-5 w-5 text-[#1C3D31]" aria-hidden="true" />
              <span className="text-sm font-medium text-[#161A18]">
                {uploading
                  ? 'Uploading image…'
                  : image
                    ? 'Click to replace service image'
                    : 'Click to upload service image'}
              </span>
              <span className="text-xs text-[#69746E]">PNG, JPEG, or WebP up to 5 MB</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploading}
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="svc-name" className="block text-xs font-medium text-[#161A18]">
              Service Name
            </label>
            <input
              id="svc-name"
              type="text"
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="Precision Cut & Blowout"
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="svc-category" className="block text-xs font-medium text-[#161A18]">
              Service Category
            </label>
            <select
              id="svc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ServiceCategory)}
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="svc-description" className="block text-xs font-medium text-[#161A18]">
            Description
          </label>
          <textarea
            id="svc-description"
            rows={4}
            required
            maxLength={1500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what is included during this session, products used, and ideal hair or skin types…"
            className="mt-1.5 w-full rounded border border-[#DFE4E1] bg-white px-3 py-2.5 text-sm text-[#161A18] focus:border-[#1C3D31]"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="svc-price" className="block text-xs font-medium text-[#161A18]">
              Price (USD)
            </label>
            <input
              id="svc-price"
              type="number"
              required
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="85"
              className="font-mono-num mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="svc-duration" className="block text-xs font-medium text-[#161A18]">
              Duration (minutes)
            </label>
            <input
              id="svc-duration"
              type="number"
              required
              min="5"
              step="5"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="60"
              className="font-mono-num mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="svc-status" className="block text-xs font-medium text-[#161A18]">
              Service Status
            </label>
            <select
              id="svc-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ServiceStatus)}
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#ECEFED] pt-5">
          <Link
            to="/dashboard/admin/services"
            className="rounded border border-[#DFE4E1] bg-white px-4 py-2.5 text-sm font-medium text-[#161A18] hover:bg-[#F1F3F2]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
          >
            {saving ? 'Saving…' : isEditing ? 'Save Updates' : 'Create Service'}
          </button>
        </div>
      </form>
    </div>
  );
}
