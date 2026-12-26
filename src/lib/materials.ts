export type MaterialRole =
  | 'main' | 'lining' | 'interfacing' | 'tape_bias'
  | 'tape_straight' | 'notion' | 'thread' | 'other';

export interface MaterialLine {
  id: string;
  role: MaterialRole;
  title: string;
  fabric_id: string | null;
  width_cm: number | null;
  weight_gsm: number | null;
  unit: string;
  qty: string;
  qty_by_size: Record<string, string>;
  note: string;
}

export const UNITS = ['м', 'см', 'шт', 'компл', 'г'];

export const ROLES: {
  value: MaterialRole;
  label: string;
  badge: string;
  dot: string;
  defaultTitle: string;
  textile: boolean;
}[] = [
  { value: 'main', label: 'Основная', badge: 'bg-indigo-100 text-indigo-800', dot: 'bg-indigo-500', defaultTitle: 'Основной материал', textile: true },
  { value: 'lining', label: 'Подкладка', badge: 'bg-sky-100 text-sky-800', dot: 'bg-sky-500', defaultTitle: 'Подкладочный материал', textile: true },
  { value: 'interfacing', label: 'Дублерин', badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', defaultTitle: 'Дублерин', textile: true },
  { value: 'tape_bias', label: 'Косая кромка', badge: 'bg-fuchsia-100 text-fuchsia-800', dot: 'bg-fuchsia-500', defaultTitle: 'Косая клеевая кромка', textile: true },
  { value: 'tape_straight', label: 'Долевая кромка', badge: 'bg-violet-100 text-violet-800', dot: 'bg-violet-500', defaultTitle: 'Долевая клеевая кромка', textile: true },
  { value: 'notion', label: 'Фурнитура', badge: 'bg-rose-100 text-rose-800', dot: 'bg-rose-500', defaultTitle: 'Молния / пуговицы', textile: false },
  { value: 'thread', label: 'Нитки', badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-500', defaultTitle: 'Нитки швейные', textile: false },
  { value: 'other', label: 'Другое', badge: 'bg-slate-200 text-slate-700', dot: 'bg-slate-500', defaultTitle: 'Прочее', textile: true },
];

export const MATERIALS_FIELD_CANDIDATES = ['materials', 'material', 'bom', 'materials_spec', 'spec'];
export const SIZE_FIELD_CANDIDATES = ['size_grid', 'sizes_grid', 'size_list'];

const MAT_CACHE = 'sc_materials_field';

export const getCachedMaterialsField = (): string | null => {
  try { return localStorage.getItem(MAT_CACHE); } catch { return null; }
};

export const cacheMaterialsField = (field: string) => {
  try { localStorage.setItem(MAT_CACHE, field); } catch { /* ignore */ }
};

export const roleMeta = (role: string) => ROLES.find(r => r.value === role) || ROLES[ROLES.length - 1];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const newLine = (role: MaterialRole): MaterialLine => {
  const meta = roleMeta(role);
  return {
    id: uid(),
    role,
    title: meta.defaultTitle,
    fabric_id: null,
    width_cm: role === 'main' || role === 'lining' ? 140 : role === 'interfacing' ? 150 : null,
    weight_gsm: role === 'interfacing' ? 39 : null,
    unit: meta.textile ? 'м' : 'шт',
    qty: '',
    qty_by_size: {},
    note: '',
  };
};

const numOrNull = (v: any): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isNaN(n) ? null : n;
};

export const parseMax = (v: any): number => {
  if (v === null || v === undefined) return 0;
  const s = String(v).replace(/\s/g, '').replace(/,/g, '.');
  if (!s) return 0;
  const parts = s.split(/[-–—]/).map(p => parseFloat(p)).filter(n => !isNaN(n));
  return parts.length ? Math.max(...parts) : 0;
};

export const fmtM = (n: number): string => {
  if (!n || n <= 0) return '—';
  let s = n.toFixed(2);
  s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('.', ',');
};

export const parseSizeGrid = (raw: any, fallbackText: string): string[] => {
  if (Array.isArray(raw) && raw.length) return raw.map(String);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const p = JSON.parse(raw);
      if (Array.isArray(p) && p.length) return p.map(String);
    } catch { /* ignore */ }
  }
  const t = (fallbackText || '').trim();
  const range = t.match(/^(\d{1,3})\s*[-–—]\s*(\d{1,3})$/);
  if (range) {
    const a = parseInt(range[1], 10);
    const b = parseInt(range[2], 10);
    if (b >= a) {
      const step = (b - a) % 2 === 0 ? 2 : 1;
      const out: string[] = [];
      for (let s = a; s <= b; s += step) out.push(String(s));
      return out;
    }
  }
  return t.split(/[,;\s]+/).filter(x => /^\d{1,3}$/.test(x));
};

export const parseLines = (raw: any): MaterialLine[] => {
  let arr = raw;
  if (typeof raw === 'string') {
    try { arr = JSON.parse(raw); } catch { arr = []; }
  }
  if (!Array.isArray(arr)) return [];
  return arr.map((l: any) => ({
    id: String(l?.id || uid()),
    role: (ROLES.some(r => r.value === l?.role) ? l.role : 'other') as MaterialRole,
    title: String(l?.title || ''),
    fabric_id: l?.fabric_id ? String(l.fabric_id) : null,
    width_cm: numOrNull(l?.width_cm),
    weight_gsm: numOrNull(l?.weight_gsm),
    unit: UNITS.includes(l?.unit) ? l.unit : 'м',
    qty: l?.qty === null || l?.qty === undefined ? '' : String(l.qty),
    qty_by_size: Object.fromEntries(
      Object.entries(l?.qty_by_size || {}).map(([k, v]) => [String(k), v === null || v === undefined ? '' : String(v)])
    ),
    note: String(l?.note || ''),
  }));
};

const looksLikeLine = (o: any): boolean =>
  !!o && typeof o === 'object' && !Array.isArray(o) &&
  ('role' in o || 'title' in o || 'qty_by_size' in o);

const asArray = (v: any): any[] | null => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : null; } catch { return null; }
  }
  return null;
};

export const findMaterialsField = (record: any): string | null => {
  if (!record) return null;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'expand' || key === 'photos') continue;
    const arr = asArray(value);
    if (arr && arr.length && arr.every(looksLikeLine)) return key;
  }
  const cached = getCachedMaterialsField();
  if (cached && record[cached] !== undefined) return cached;
  for (const c of MATERIALS_FIELD_CANDIDATES) {
    if (record[c] !== undefined) return c;
  }
  return null;
};

export const readLines = (record: any): MaterialLine[] => {
  const field = findMaterialsField(record);
  return field ? parseLines(record[field]) : [];
};

export const readSizes = (record: any): string[] => {
  for (const key of SIZE_FIELD_CANDIDATES) {
    const parsed = parseSizeGrid(record?.[key], '');
    if (parsed.length) return parsed;
  }
  return parseSizeGrid(null, record?.sizes || '');
};

export const totalsBySize = (lines: MaterialLine[], sizes: string[]): number[] =>
  sizes.map(s =>
    lines
      .filter(l => l.unit === 'м')
      .reduce((acc, l) => acc + (parseMax(l.qty_by_size?.[s]) || parseMax(l.qty)), 0)
  );

export const guessRole = (title: string): MaterialRole => {
  const t = title.toLowerCase();
  if (/подклад/.test(t)) return 'lining';
  if (/дублерин|проклад/.test(t)) return 'interfacing';
  if (/косая|косой/.test(t)) return 'tape_bias';
  if (/долевая|долевой/.test(t)) return 'tape_straight';
  if (/молния|пуговиц|кнопк|крючк|фурнитур|резинк|люверс/.test(t)) return 'notion';
  if (/нитк/.test(t)) return 'thread';
  if (/кромк|тесьм|лент/.test(t)) return 'tape_bias';
  return 'main';
};

export const parseTsv = (text: string, currentSizes: string[]): { sizes: string[]; lines: MaterialLine[] } => {
  const rows = text.trim().split(/\r?\n/).map(r => r.split('\t').map(c => c.trim()));
  if (!rows.length) return { sizes: currentSizes, lines: [] };
  let sizes = currentSizes;
  let dataRows = rows;
  const first = rows[0];
  if (first.length > 1 && (/размер|size/i.test(first[0]) || first[0] === '')) {
    const header = first.slice(1).filter(Boolean);
    if (header.length) { sizes = header; dataRows = rows.slice(1); }
  }
  const lines: MaterialLine[] = [];
  for (const row of dataRows) {
    if (!row[0]) continue;
    const title = row[0];
    const values = row.slice(1);
    while (values.length && values[values.length - 1] === '') values.pop();
    if (!values.length) continue;
    const role = guessRole(title);
    const line = newLine(role);
    line.title = title.replace(/\s*при ширине\s*\d+\s*см\.?/i, '').trim() || title;
    const w = title.match(/ширин\w*\s*(\d{1,3})/i);
    if (w) line.width_cm = parseInt(w[1], 10);
    const g = title.match(/(\d{1,3})\s*г\/м/i);
    if (g) line.weight_gsm = parseInt(g[1], 10);
    if (role === 'notion' || role === 'thread') {
      line.unit = 'шт';
      line.qty = values[0];
    } else if (values.length === 1 && sizes.length === 0) {
      line.qty = values[0];
    } else {
      const map: Record<string, string> = {};
      values.forEach((v, i) => {
        const key = sizes[i] || String(i + 1);
        if (v) map[key] = v;
      });
      if (Object.keys(map).length === 1 && values.length === 1) line.qty = values[0];
      else line.qty_by_size = map;
    }
    lines.push(line);
  }
  return { sizes, lines };
};
