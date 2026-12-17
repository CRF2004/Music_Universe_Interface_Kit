export async function fetchAfternoonMusic(
  url: string,
  signal: AbortSignal,
  request = fetch,
) {
  const response = await request(url, { signal });
  if (!response.ok) throw new Error('配乐载入失败，可继续故事，稍后重试。');
  const blob = await response.blob();
  signal.throwIfAborted();
  return new File([blob], 'Childhood.ogg', { type: blob.type || 'audio/ogg' });
}
