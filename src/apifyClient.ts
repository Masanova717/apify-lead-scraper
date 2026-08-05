import { ApifyClient } from 'apify-client';
import type { RawPlace } from './types.js';

export const DEFAULT_ACTOR_ID = 'compass/crawler-google-places';

export interface ScrapeOptions {
  apiToken: string;
  actorId?: string;
  searchStrings: string[];
  maxCrawledPlacesPerSearch: number;
  language?: string;
  countryCode?: string;
}

export async function scrapePlaces(options: ScrapeOptions): Promise<RawPlace[]> {
  const client = new ApifyClient({ token: options.apiToken });
  const actorId = options.actorId ?? DEFAULT_ACTOR_ID;

  const input: Record<string, unknown> = {
    searchStringsArray: options.searchStrings,
    maxCrawledPlacesPerSearch: options.maxCrawledPlacesPerSearch,
    language: options.language ?? 'ja',
  };
  if (options.countryCode) {
    // Best-effort hint. Some actor versions ignore unknown fields rather than
    // erroring, so this is safe to pass even if unsupported by a given actor.
    input.countryCode = options.countryCode;
  }

  const run = await client.actor(actorId).call(input);
  const { items } = await client.dataset(run.defaultDatasetId).listItems();
  return items as RawPlace[];
}
