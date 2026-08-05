import type { Lead } from './types.js';

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

function normalizeText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, '');
}

function leadKey(lead: Lead): string {
  const phone = normalizePhone(lead.phone);
  if (phone) return `phone:${phone}`;

  const website = normalizeText(lead.website);
  if (website) return `site:${website}`;

  return `namead:${normalizeText(lead.name)}|${normalizeText(lead.address)}`;
}

export function dedupeLeads(leads: Lead[]): Lead[] {
  const seen = new Set<string>();
  const result: Lead[] = [];
  for (const lead of leads) {
    const key = leadKey(lead);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(lead);
  }
  return result;
}
