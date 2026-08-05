const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const EXCLUDED_DOMAIN_SUFFIXES = ['example.com', 'sentry.io', 'w3.org', 'schema.org'];

function normalizeUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    return new URL(withProtocol).toString();
  } catch {
    return null;
  }
}

function pickBestEmail(matches: string[]): string {
  const candidate = matches.find(
    (email) => !EXCLUDED_DOMAIN_SUFFIXES.some((domain) => email.toLowerCase().endsWith(domain)),
  );
  return candidate ?? '';
}

export async function findEmailOnWebsite(url: string, timeoutMs: number): Promise<string> {
  const normalized = normalizeUrl(url);
  if (!normalized) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(normalized, { signal: controller.signal, redirect: 'follow' });
    if (!response.ok) return '';
    const html = await response.text();
    const matches = html.match(EMAIL_REGEX) ?? [];
    return pickBestEmail(matches);
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function enrichEmails(
  websites: string[],
  concurrency: number,
  timeoutMs: number,
): Promise<string[]> {
  const results: string[] = new Array(websites.length).fill('');
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < websites.length) {
      const current = cursor++;
      const website = websites[current];
      if (website) {
        results[current] = await findEmailOnWebsite(website, timeoutMs);
      }
    }
  }

  const workerCount = Math.max(1, concurrency);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
