/**
 * Converts SubRip (.srt) text into standard WebVTT (.vtt) format
 * so browsers can natively render uploaded or linked .srt subtitle tracks.
 */
export function srtToVtt(srtRaw: string): string {
  const cleaned = srtRaw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (cleaned.startsWith('WEBVTT')) {
    return cleaned;
  }

  // Convert comma-separated milliseconds (00:01:12,450) to dot-separated (00:01:12.450)
  const converted = cleaned.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2 --> $3.$4'
  );

  return `WEBVTT\n\n${converted}\n`;
}

export function createSubtitleBlobUrl(rawText: string, fileName = ''): string {
  const isSrt =
    fileName.toLowerCase().endsWith('.srt') || !rawText.trim().startsWith('WEBVTT');
  const vtt = isSrt ? srtToVtt(rawText) : rawText;
  const blob = new Blob([vtt], { type: 'text/vtt;charset=utf-8' });
  return URL.createObjectURL(blob);
}

export async function fetchSubtitleToBlobUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Unable to fetch subtitle (${res.status})`);
  }
  const text = await res.text();
  return createSubtitleBlobUrl(text, url);
}

export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatRuntime(minutes?: number): string {
  if (!minutes || minutes <= 0) return '';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function getReleaseYear(dateStr?: string): string {
  if (!dateStr || dateStr.length < 4) return '';
  return dateStr.slice(0, 4);
}

export function detectStreamFormat(url: string): 'hls' | 'mp4' | 'webm' {
  const lower = url.toLowerCase();
  if (lower.includes('.m3u8')) return 'hls';
  if (lower.includes('.webm')) return 'webm';
  return 'mp4';
}

export function isValidStreamUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'blob:';
  } catch {
    return false;
  }
}
