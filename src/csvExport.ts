import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { Lead } from './types.js';

const COLUMNS: { key: keyof Lead; header: string }[] = [
  { key: 'name', header: 'Name' },
  { key: 'website', header: 'Websites' },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'address', header: 'Address' },
  { key: 'category', header: 'Category' },
];

function escapeCsvField(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsv(leads: Lead[]): string {
  const header = COLUMNS.map((column) => column.header).join(',');
  const rows = leads.map((lead) => COLUMNS.map((column) => escapeCsvField(lead[column.key])).join(','));
  return [header, ...rows].join('\n') + '\n';
}

export async function exportLeads(
  leads: Lead[],
  outputDir: string,
  baseName: string,
): Promise<{ csvPath: string; jsonPath: string }> {
  await mkdir(outputDir, { recursive: true });
  const csvPath = path.join(outputDir, `${baseName}.csv`);
  const jsonPath = path.join(outputDir, `${baseName}.json`);
  await writeFile(csvPath, toCsv(leads), 'utf8');
  await writeFile(jsonPath, JSON.stringify(leads, null, 2), 'utf8');
  return { csvPath, jsonPath };
}
