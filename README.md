# Apify Lead Scraper

Collects business leads in Japan via an Apify Google Maps scraping actor, removes duplicates, enriches with a best-effort email lookup, and exports clean CSV/JSON files.

Output columns: `Name | Websites | Email | Phone | Address | Category`

## Setup

```sh
npm install
cp .env.example .env
```

Edit `.env` and set your Apify API token:

```
APIFY_API_TOKEN=your-token-here
```

Never commit `.env` or any real token — `.gitignore` already excludes it.

## Usage

```sh
npm run dev -- --query "居酒屋,カフェ" --location "東京" --max 200
```

Or after building:

```sh
npm run build
npm start -- --query "美容室" --location "大阪" --max 200
```

### Options

| Flag | Default | Description |
|---|---|---|
| `-q, --query <keywords>` | (required) | Comma-separated search keywords, e.g. `"居酒屋,カフェ"` |
| `-l, --location <location>` | `日本` | Appended to each keyword to target a region, e.g. `東京` |
| `-m, --max <number>` | `200` | Stop once this many valid, deduplicated leads are collected |
| `-o, --output-dir <dir>` | `./output` | Where CSV/JSON files are written |
| `--actor-id <id>` | `compass/crawler-google-places` | Apify actor to run |
| `--language <lang>` | `ja` | Output language requested from the actor |
| `--country-code <code>` | `jp` | Best-effort country hint passed to the actor |
| `--skip-email-enrichment` | off | Skip visiting business websites to look for an email |
| `--email-concurrency <n>` | `5` | Parallel website fetches during email lookup |
| `--email-timeout-ms <n>` | `8000` | Timeout per website fetch during email lookup |

Each run prints a summary (total leads collected, time taken) and writes a timestamped CSV and JSON file to the output directory.

## How it works

1. Calls the configured Apify actor (`compass/crawler-google-places` by default) with your search keywords plus the location, requesting more raw places than `--max` to leave headroom for filtering.
2. Filters out results missing a name or address, then deduplicates by phone number, then website, then name+address.
3. Trims to the requested `--max` count.
4. Unless `--skip-email-enrichment` is set, fetches each lead's website (best effort, with a timeout) and extracts the first plausible email address found on the homepage. Google Maps listings do not include email addresses directly, so this step is not guaranteed to find one for every lead.
5. Exports the result as CSV and JSON and prints a summary.

## Notes and limitations

- Running the actor consumes your Apify platform usage/credits. Test with a small `--max` first.
- This project was built without live access to Apify's documentation site (blocked by this environment's network policy), so the actor input field names (`searchStringsArray`, `maxCrawledPlacesPerSearch`, `language`) reflect the actor's well-established public schema. If Apify has since changed the schema, verify the actor's "Input" tab in the Apify Console before running large jobs.
- Email enrichment only scans each business's homepage HTML for a `mailto:`-style address; it does not crawl contact/about pages.
