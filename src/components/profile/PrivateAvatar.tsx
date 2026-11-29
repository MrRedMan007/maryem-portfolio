import { useEffect, useState } from 'react';
import { downloadAvatarBlob } from '@/services/storage.service';
import { cn, getInitials } from '@/lib/utils';

interface PrivateAvatarProps {
  avatarPath: string | null | undefined;
  fullName: string | null | undefined;
  previewUrl?: string | null;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  md: 'h-12 w-12 text-base',
  lg: 'h-20 w-20 text-2xl',
  xl: 'h-28 w-28 text-3xl',
};

export function PrivateAvatar({
  avatarPath,
  fullName,
  previewUrl = null,
  size = 'lg',
  className,
}: PrivateAvatarProps) {
  const [loadedAvatar, setLoadedAvatar] = useState<{
    path: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (previewUrl || !avatarPath) {
      return;
    }

    let active = true;
    let createdUrl: string | null = null;

    async function fetchAvatar() {
      if (!avatarPath) return;
      try {
        const blob = await downloadAvatarBlob(avatarPath);
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setLoadedAvatar({ path: avatarPath, url: createdUrl });
      } catch {
        if (active) setLoadedAvatar(null);
      }
    }

    void fetchAvatar();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [avatarPath, previewUrl]);

  const activeSrc =
    previewUrl ??
    (avatarPath && loadedAvatar?.path === avatarPath ? loadedAvatar.url : null);
  const initials = getInitials(fullName, 'M');

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border-rose bg-rose-poudre text-charbon shadow-subtle',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={fullName ? `Photo de profil de ${fullName}` : 'Photo de profil'}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-serif font-semibold tracking-wide">
          {initials}
        </span>
      )}
    </div>
  );
}
