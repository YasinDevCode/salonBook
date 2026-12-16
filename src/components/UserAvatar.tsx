import { useState } from 'react';
import { isSafeImageUrl } from '../shared/types';

interface UserAvatarProps {
  name: string;
  image?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

function getInitials(name: string): string {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({ name, image = '', size = 'md', className = '' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);
  const safeImage = image && isSafeImageUrl(image) && !image.startsWith('plate:') ? image : '';
  const sizeClass = SIZE_CLASSES[size];

  if (!safeImage || failed) {
    return (
      <div
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#1C3D31] font-medium tracking-wide text-white ${sizeClass} ${className}`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={safeImage}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full border border-[#DFE4E1] object-cover ${sizeClass} ${className}`}
    />
  );
}
