import type { RawPlace, Lead } from './types.js';

export function toLead(raw: RawPlace): Lead {
  return {
    name: String(raw.title ?? '').trim(),
    website: String(raw.website ?? '').trim(),
    email: '',
    phone: String(raw.phone ?? raw.phoneUnformatted ?? '').trim(),
    address: String(raw.address ?? '').trim(),
    category: String(raw.categoryName ?? raw.category ?? '').trim(),
  };
}

export function isValidLead(lead: Lead): boolean {
  return lead.name.length > 0 && lead.address.length > 0;
}
