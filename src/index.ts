#!/usr/bin/env node
import 'dotenv/config';
import { Command } from 'commander';
import { scrapePlaces, DEFAULT_ACTOR_ID } from './apifyClient.js';
import { toLead, isValidLead } from './normalize.js';
import { dedupeLeads } from './dedupe.js';
import { enrichEmails } from './emailEnrichment.js';
import { exportLeads } from './csvExport.js';

const program = new Command();

program
  .name('apify-lead-scraper')
  .description('Collect business leads via Apify Google Maps scraping, dedupe them, and export CSV/JSON.')
  .requiredOption('-q, --query <keywords>', 'comma-separated search keywords, e.g. "居酒屋,カフェ"')
  .option('-l, --location <location>', 'location appended to each search keyword', '日本')
  .option('-m, --max <number>', 'number of valid unique leads to collect before stopping', '200')
  .option('-o, --output-dir <dir>', 'output directory for CSV/JSON files', './output')
  .option('--actor-id <id>', 'Apify actor id to run', DEFAULT_ACTOR_ID)
  .option('--language <lang>', 'output language code requested from the actor', 'ja')
  .option('--country-code <code>', 'ISO country code hint passed to the actor (best effort)', 'jp')
  .option('--skip-email-enrichment', 'skip visiting business websites to look for an email address')
  .option('--email-concurrency <number>', 'parallel website fetches during email enrichment', '5')
  .option('--email-timeout-ms <number>', 'timeout per website fetch during email enrichment (ms)', '8000')
  .parse(process.argv);

const opts = program.opts();

async function main(): Promise<void> {
  const apiToken = process.env.APIFY_API_TOKEN;
  if (!apiToken) {
    console.error('Error: APIFY_API_TOKEN is not set. Copy .env.example to .env and set your token.');
    process.exitCode = 1;
    return;
  }

  const maxLeads = Number.parseInt(opts.max, 10);
  if (!Number.isFinite(maxLeads) || maxLeads <= 0) {
    console.error('Error: --max must be a positive integer.');
    process.exitCode = 1;
    return;
  }

  const keywords: string[] = String(opts.query)
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  if (keywords.length === 0) {
    console.error('Error: --query must contain at least one keyword.');
    process.exitCode = 1;
    return;
  }

  const searchStrings = keywords.map((keyword) => `${keyword} ${opts.location}`.trim());
  const startedAt = Date.now();

  console.log(`Running Apify actor "${opts.actorId}" for ${searchStrings.length} search string(s)...`);

  // Request more places than the target so dedupe/validity filtering still
  // leaves us with roughly `maxLeads` usable rows.
  const bufferMultiplier = 1.5;
  const requestedCrawl = Math.ceil(maxLeads * bufferMultiplier) + 20;

  const rawPlaces = await scrapePlaces({
    apiToken,
    actorId: opts.actorId,
    searchStrings,
    maxCrawledPlacesPerSearch: requestedCrawl,
    language: opts.language,
    countryCode: opts.countryCode,
  });

  console.log(`Fetched ${rawPlaces.length} raw place(s) from Apify.`);

  const candidateLeads = rawPlaces.map(toLead).filter(isValidLead);
  const dedupedLeads = dedupeLeads(candidateLeads);
  const finalLeads = dedupedLeads.slice(0, maxLeads);

  if (!opts.skipEmailEnrichment) {
    const withWebsite = finalLeads.filter((lead) => lead.website).length;
    console.log(`Looking up emails on ${withWebsite} business website(s)...`);
    const emails = await enrichEmails(
      finalLeads.map((lead) => lead.website),
      Number.parseInt(opts.emailConcurrency, 10),
      Number.parseInt(opts.emailTimeoutMs, 10),
    );
    finalLeads.forEach((lead, index) => {
      lead.email = emails[index];
    });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const { csvPath, jsonPath } = await exportLeads(finalLeads, opts.outputDir, `leads-${timestamp}`);

  const elapsedSeconds = ((Date.now() - startedAt) / 1000).toFixed(1);

  console.log('');
  console.log('=== Summary ===');
  console.log(`Total leads collected: ${finalLeads.length}`);
  console.log(`Time taken: ${elapsedSeconds}s`);
  console.log(`CSV:  ${csvPath}`);
  console.log(`JSON: ${jsonPath}`);

  if (finalLeads.length < maxLeads) {
    console.log(
      `Note: only ${finalLeads.length} valid unique lead(s) were found for this query/location, below the requested ${maxLeads}.`,
    );
  }
}

main().catch((error: unknown) => {
  console.error('Fatal error:', error);
  process.exitCode = 1;
});
