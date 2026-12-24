export function parseMediaUrls(media: unknown): string[] {
  if (!media) return [];

  if (Array.isArray(media)) {
    return media
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((url) => url.length > 0);
  }

  if (typeof media === 'string') {
    const trimmed = media.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter((url) => url.length > 0);
        }
      } catch {}
    }

    if (trimmed.includes(',') && !trimmed.startsWith('data:')) {
      return trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    return [trimmed];
  }

  return [];
}

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const cleaned = url.toLowerCase().split('?')[0];
  return (
    cleaned.endsWith('.mp4') ||
    cleaned.endsWith('.mov') ||
    cleaned.endsWith('.webm') ||
    cleaned.endsWith('.mkv') ||
    cleaned.endsWith('.avi') ||
    cleaned.includes('/video/') ||
    cleaned.includes('resource_type/video') ||
    url.startsWith('data:video/')
  );
}