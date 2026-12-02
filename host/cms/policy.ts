/** Only anonymous public documents opt into Next's persistent data cache. */
export function publicCmsPolicy(value: string | undefined = process.env.CMS_REVALIDATE_SECONDS) {
  const seconds = value === undefined || value === '' ? 30 : Number(value);
  if (!Number.isSafeInteger(seconds) || seconds < 0 || seconds > 86400)
    throw new Error('CMS_REVALIDATE_SECONDS must be an integer between 0 and 86400');
  return seconds === 0
    ? { cache: 'no-store' as const }
    : { next: { revalidate: seconds, tags: ['cms-public'] } };
}
