export const PDF_FIELD_CANDIDATES = [
  'pdf_files',
  'files',
  'pdf',
  'pdf_file',
  'pattern_files',
  'documents',
  'attachments',
];

const CACHE_KEY = 'sc_pdf_field';

export const getCachedPdfField = (): string | null => {
  try { return localStorage.getItem(CACHE_KEY); } catch { return null; }
};

export const cachePdfField = (field: string) => {
  try { localStorage.setItem(CACHE_KEY, field); } catch { /* ignore */ }
};

export const isPdfName = (v: any): boolean =>
  typeof v === 'string' && /\.pdf$/i.test(v);

export const collectPdfs = (record: any): string[] => {
  if (!record) return [];
  const out: string[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (key === 'photos' || key === 'expand') continue;
    if (Array.isArray(value) && value.length > 0 && value.every(isPdfName)) {
      out.push(...(value as string[]));
    }
  }
  return Array.from(new Set(out));
};

export const findPdfField = (record: any): string | null => {
  if (!record) return null;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'photos' || key === 'expand') continue;
    if (Array.isArray(value) && value.length > 0 && value.every(isPdfName)) return key;
  }
  const cached = getCachedPdfField();
  if (cached && Array.isArray(record[cached])) return cached;
  for (const candidate of PDF_FIELD_CANDIDATES) {
    if (Array.isArray(record[candidate])) return candidate;
  }
  return null;
};
