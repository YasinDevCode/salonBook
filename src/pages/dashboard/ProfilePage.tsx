import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { formatDate, isSafeImageUrl, type PublicUser } from '../../shared/types';
import { apiRequest, uploadImageFile } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { UserAvatar } from '../../components/UserAvatar';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [image, setImage] = useState(user?.image || '');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setImage(user.image || '');
    }
  }, [user]);

  if (!user) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadImageFile(file);
      setImage(res.url);
      toast.success('Profile photo uploaded. Save changes to keep it.');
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

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (image.trim() && !isSafeImageUrl(image.trim())) {
      setError('Profile image must be a valid HTTP(S) or uploaded image URL.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{ user: PublicUser; message: string }>('/api/profile', {
        method: 'PATCH',
        body: {
          name: name.trim(),
          phone: phone.trim(),
          image: image.trim(),
        },
      });
      setUser(res.user);
      toast.success(res.message || 'Profile updated.');
    } catch (err) {
      const msg = (err as Error).message || 'Failed to update profile.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <div className="border-b border-[#DFE4E1] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">My Profile</h1>
        <p className="mt-1.5 text-sm text-[#4B5650]">
          Update your display name, contact phone number, and profile photo.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-md border border-[#DFE4E1] bg-white p-6 sm:p-8"
      >
        {error && (
          <div
            role="alert"
            className="rounded border border-[#F0C7CF] bg-[#FCECEC] px-3.5 py-2.5 text-xs font-medium text-[#881337]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-5 border-b border-[#ECEFED] pb-6 sm:flex-row sm:items-center">
          <UserAvatar name={name || user.name} image={image} size="xl" />
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#161A18]">Profile Photo</span>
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
                  Upload Image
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

            {imageMode === 'upload' ? (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded border border-[#DFE4E1] bg-[#FAFBFB] px-3.5 text-xs font-medium text-[#161A18] transition-colors hover:border-[#1C3D31]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploading ? 'Uploading…' : 'Upload PNG/JPG/WebP'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="text-xs font-medium text-[#69746E] hover:text-[#881337]"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            ) : (
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                aria-label="Profile image URL"
                className="h-10 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
              />
            )}
            <p className="text-xs text-[#69746E]">Maximum file size 5 MB. PNG, JPEG, or WebP.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-[#161A18]">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-medium text-[#161A18]">
              Phone Number <span className="text-[#69746E]">(optional)</span>
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (503) 555-0142"
              className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
            />
          </div>
        </div>

        {/* Read-only account metadata */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#ECEFED] pt-5 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-[#69746E]">Email Address</p>
            <p className="mt-1 truncate font-medium text-[#161A18]">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#69746E]">Account Role</p>
            <p className="mt-1 font-medium capitalize text-[#161A18]">{user.role}</p>
          </div>
          <div>
            <p className="text-xs text-[#69746E]">Member Since</p>
            <p className="font-mono-num mt-1 font-medium text-[#161A18]">
              {formatDate(user.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#ECEFED] pt-5">
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
          >
            {saving ? 'Saving changes…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
