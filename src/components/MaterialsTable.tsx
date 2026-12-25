import { Link } from 'react-router-dom';
import { MaterialLine, ROLES, roleMeta, parseMax, totalsBySize, fmtM } from '../lib/materials';

interface Props {
  lines: MaterialLine[];
  sizes: string[];
  fabricsById: Record<string, any>;
}

export default function MaterialsTable({ lines, sizes, fabricsById }: Props) {
  if (!lines.length) return null;
  const ordered = [...lines].sort(
    (a, b) => ROLES.findIndex(r => r.value === a.role) - ROLES.findIndex(r => r.value === b.role)
  );
  const totals = totalsBySize(lines, sizes);
  const hasLength = lines.some(l => l.unit === 'м');
  const cols = sizes.length ? sizes : ['Расход'];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <style>{`
        .bom-scroll::-webkit-scrollbar{height:10px}
        .bom-scroll::-webkit-scrollbar-track{background:#eef2ff;border-radius:8px}
        .bom-scroll::-webkit-scrollbar-thumb{background:#6366f1;border-radius:8px;border:2px solid #eef2ff}
        .bom-scroll::-webkit-scrollbar-thumb:hover{background:#4f46e5}
        .bom-scroll{scrollbar-color:#6366f1 #eef2ff;scrollbar-width:thin}
        .bom-sticky{position:sticky;left:0;background:#fff;box-shadow:1px 0 0 #e5e7eb;z-index:1}
        .bom-sticky-head{position:sticky;left:0;background:#eef2ff;box-shadow:1px 0 0 #e0e7ff;z-index:2}
      `}</style>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">🧾 Материалы и фурнитура</h2>
        <span className="text-xs text-gray-500">{lines.length} позиций</span>
      </div>

      <div className="bom-scroll overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className="bom-sticky-head text-left px-4 py-3 font-semibold text-gray-700 min-w-[240px]">Материал</th>
              {cols.map(s => (
                <th key={s} className="px-3 py-3 text-center font-semibold text-indigo-800 bg-indigo-50/70 min-w-[72px]">{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordered.map(line => {
              const meta = roleMeta(line.role);
              const fabric = line.fabric_id ? fabricsById[line.fabric_id] : null;
              const perSize = sizes.map(s => line.qty_by_size?.[s] || '');
              const hasPerSize = perSize.some(v => v !== '');
              const constant = !hasPerSize && line.qty !== '';
              const sub = [
                line.width_cm ? `ширина ${line.width_cm} см` : '',
                line.weight_gsm ? `${line.weight_gsm} г/м²` : '',
                line.note || '',
              ].filter(Boolean).join(' · ');
              return (
                <tr key={line.id} className="border-t border-gray-100 hover:bg-indigo-50/30">
                  <td className="bom-sticky px-4 py-3 align-top">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium mb-1 ${meta.badge}`}>{meta.label}</span>
                    <div className="text-gray-900 font-medium leading-snug">
                      {fabric ? (
                        <Link to={`/fabrics/${fabric.id}`} className="text-indigo-700 hover:text-indigo-900 hover:underline">
                          {fabric.name}
                        </Link>
                      ) : (
                        line.title || meta.defaultTitle
                      )}
                    </div>
                    {sub && <div className="text-xs text-gray-500 mt-0.5">{sub}</div>}
                  </td>
                  {constant ? (
                    <td colSpan={cols.length} className="px-3 py-3 text-center text-gray-900 bg-gray-50/60">
                      {line.qty} {line.unit}
                    </td>
                  ) : (
                    cols.map((s, i) => {
                      const v = sizes.length ? perSize[i] : line.qty;
                      return (
                        <td key={s} className="px-3 py-3 text-center text-gray-800 whitespace-nowrap">
                          {v ? `${v}${line.unit === 'м' || line.unit === 'см' ? '' : ' ' + line.unit}` : <span className="text-gray-300">—</span>}
                        </td>
                      );
                    })
                  )}
                </tr>
              );
            })}
          </tbody>
          {hasLength && sizes.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-indigo-100 bg-emerald-50/50">
                <td className="bom-sticky px-4 py-3 text-xs font-semibold text-emerald-900" style={{ background: '#ecfdf5' }}>
                  Итого ткани, м (по максимуму диапазона)
                </td>
                {sizes.map((s, i) => (
                  <td key={s} className="px-3 py-3 text-center font-semibold text-emerald-900">{fmtM(totals[i])}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="text-xs text-gray-500">
        Расход в метрах указан для ширины материала из строки. Диапазоны («1,05–1,10») сохранены как в журнале; итог считается по верхней границе.
      </p>
    </div>
  );
}
