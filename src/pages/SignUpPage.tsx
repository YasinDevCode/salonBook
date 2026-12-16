import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Upload } from 'lucide-react';
import { isSafeImageUrl, validatePasswordStrength } from '../shared/types';
import { apiRequest, uploadImageFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserAvatar } from '../components/UserAvatar';

export function SignUpPage() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [image, setImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/dashboard/admin' : '/dashboard/customer', {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadImageFile(file);
      setImage(res.url);
      toast.success('Profile image uploaded.');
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

    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }

    if (image.trim() && !isSafeImageUrl(image.trim())) {
      setError('Profile image must be a valid HTTP(S) or uploaded image URL.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        image: image.trim(),
      });
      toast.success(`Account created. Welcome, ${created.name}.`);
      navigate('/dashboard/customer', { replace: true });
    } catch (err) {
      const msg = (err as Error).message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleBusy(true);
    setError('');
    try {
      await apiRequest('/api/auth/google', { method: 'POST' });
    } catch (err) {
      const msg = (err as Error).message || 'Google Sign-In is unavailable.';
      setError(msg);
      toast.info(msg);
    } finally {
      setGoogleBusy(false);
    }
  };

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  return (
    <div className="mx-auto flex max-w-[1200px] items-center justify-center px-4 py-14 sm:px-6 lg:py-20">
      <div className="w-full max-w-md rounded-md border border-[#DFE4E1] bg-white p-7 sm:p-9">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">Create an account</h1>
        <p className="mt-2 text-sm text-[#4B5650]">
          Register as a customer to request appointments, track confirmations, and manage payments.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded border border-[#F0C7CF] bg-[#FCECEC] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#881337]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-xs font-medium text-[#161A18]">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Maya Lin"
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-medium text-[#161A18]">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="maya@example.com"
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-medium text-[#161A18]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="h-11 w-full rounded border border-[#DFE4E1] bg-white pl-3 pr-10 text-sm text-[#161A18] focus:border-[#1C3D31]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#69746E] hover:text-[#161A18]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-[#69746E]">
              <li className={`flex items-center gap-1.5 ${hasMinLen ? 'text-[#14532D]' : ''}`}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Minimum 6 characters
              </li>
              <li className={`flex items-center gap-1.5 ${hasUpper ? 'text-[#14532D]' : ''}`}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                One uppercase letter
              </li>
              <li className={`flex items-center gap-1.5 ${hasLower ? 'text-[#14532D]' : ''}`}>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                One lowercase letter
              </li>
            </ul>
          </div>

          {/* Profile image upload or URL */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#161A18]">
                Profile Photo <span className="text-[#69746E]">(optional)</span>
              </span>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={
                    imageMode === 'upload'
                      ? 'font-medium text-[#1C3D31] underline underline-offset-2'
                      : 'text-[#69746E] hover:text-[#161A18]'
                  }
                >
                  Upload
                </button>
                <span aria-hidden="true" className="text-[#BFC9C3]">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={
                    imageMode === 'url'
                      ? 'font-medium text-[#1C3D31] underline underline-offset-2'
                      : 'text-[#69746E] hover:text-[#161A18]'
                  }
                >
                  Image URL
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <UserAvatar name={name || 'New User'} image={image} size="lg" />
              {imageMode === 'upload' ? (
                <label className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded border border-dashed border-[#BFC9C3] bg-[#FAFBFB] px-3 text-xs font-medium text-[#161A18] transition-colors hover:border-[#1C3D31]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploading ? 'Uploading…' : image ? 'Replace photo' : 'Choose PNG/JPG/WebP'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  aria-label="Profile image URL"
                  className="h-11 flex-1 rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || uploading}
            className="flex h-11 w-full items-center justify-center rounded bg-[#1C3D31] text-sm font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
          >
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#ECEFED]" />
          <span className="text-xs text-[#69746E]">or</span>
          <div className="h-px flex-1 bg-[#ECEFED]" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleBusy}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded border border-[#DFE4E1] bg-white text-sm font-medium text-[#161A18] transition-colors hover:bg-[#F5F7F6] disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {googleBusy ? 'Checking Google…' : 'Continue with Google'}
        </button>

        <p className="mt-6 text-center text-sm text-[#4B5650]">
          Already have an account?{' '}
          <Link
            to="/sign-in"
            className="font-medium text-[#1C3D31] underline underline-offset-4 hover:text-[#142D24]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
