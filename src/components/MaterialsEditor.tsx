import { useState } from 'react';
import { Plus, Trash2, Copy, Clipboard, X, Ruler } from 'lucide-react';
import {
  MaterialLine, MaterialRole, ROLES, UNITS, roleMeta, newLine,
  parseTsv, totalsBySize, fmtM,
} from '../lib/materials';
import type { Fabric } from '../types/fabric';

interface Props {
  sizes: string[];
  lines: MaterialLine[];
  fabrics: Fabric[];
  onSizes: (s: string[]) => void;
  onLines: (l: MaterialLine[]) => void;
}

export default function MaterialsEditor({ sizes, lines, fabrics, onSizes, onLines }: Props) {
  const [sizeInput, setSizeInput] = useState('');
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteInfo, setPasteInfo] = useState<string | null>(null);

  const patch = (id: string, data: Partial<MaterialLine>) =>
    onLines(lines.map(l => (l.id === id ? { ...l, ...data } : l)));

  const remove = (id: string) => onLines(lines.filter(l => l.id !== id));

  const duplicate = (id: string) => {
    const src = lines.find(l => l.id === id);
    if (!src) return;
    const idx = lines.findIndex(l => l.id === id);
    const clone = { ...src, id: Math.random().toString(36).slice(2, 10), qty_by_size: { ...src.qty_by_size } };
    const next = [...lines];
    next.splice(idx + 1, 0, clone);
    onLines(next);
  };

  const addSize = () => {
    const v = sizeInput.trim();
    if (!v || sizes.includes(v)) { setSizeInput(''); return; }
    onSizes([...sizes, v]);
    setSizeInput('');
  };

  const applyPreset = (preset: string[]) => onSizes(preset);

  const runPaste = () => {
    const parsed = parseTsv(pasteText, sizes);
    if (!parsed.lines.length) { setPasteInfo('Не распознала ни одной строки. Нужны колонки через Tab.'); return; }
    if (parsed.sizes.length) onSizes(parsed.sizes);
    onLines([...lines, ...parsed.lines]);
    setPasteInfo(`Добавлено строк: ${parsed.lines.length}`);
    setPasteText('');
  };

  const totals = totalsBySize(lines, sizes);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <style>{`
        .bom-scroll::-webkit-scrollbar{height:10px;width:10px}
        .bom-scroll::-webkit-scrollbar-track{background:#eef2ff;border-radius:8px}
        .bom-scroll::-webkit-scrollbar-thumb{background:#6366f1;border-radius:8px;border:2px solid #eef2ff}
        .bom-scroll::-webkit-scrollbar-thumb:hover{background:#4f46e5}
        .bom-scroll{scrollbar-color:#6366f1 #eef2ff;scrollbar-width:thin}
      `}</style>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-lg font-semibold text-gray-900">🧾 Материалы и фурнитура</h2>
        <button
          type="button"
          onClick={() => { setShowPaste(v => !v); setPasteInfo(null); }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-sm hover:bg-indigo-100"
        >
          <Clipboard size={15} /> Вставить таблицу из журнала
        </button>
      </div>

      {showPaste && (
        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 space-y-2">
          <p className="text-xs text-gray-600">
            Скопируй таблицу расхода из PDF/сайта журнала (колонки через Tab) и вставь сюда.
            Первая строка может быть шапкой с размерами. Роли и ширина определятся по названиям строк.
          </p>
          <textarea
            value={pasteText}
            onChange={e => setPasteText(e.target.value)}
            rows={5}
            placeholder={'Размер\t36\t38\t40\t42\nОсновной материал при ширине 140 см\t1,05-1,10\t1,10-1,25\t1,10-1,25\t1,15-1,30\nПодкладочный материал\t0,35\t0,35\t0,35\t0,35'}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={runPaste} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">
              Разобрать таблицу
            </button>
            {pasteInfo && <span className="text-xs text-indigo-700">{pasteInfo}</span>}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-gray-700 inline-flex items-center gap-1"><Ruler size={15} /> Размеры:</span>
          {sizes.map(s => (
            <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-sm">
              {s}
              <button type="button" onClick={() => onSizes(sizes.filter(x => x !== s))} className="text-gray-400 hover:text-rose-600"><X size={13} /></button>
            </span>
          ))}
          <input
            value={sizeInput}
            onChange={e => setSizeInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSize(); } }}
            placeholder="напр. 44"
            className="w-24 px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button type="button" onClick={addSize} className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /></button>
        </div>
        <div className="flex gap-2 flex-wrap text-xs">
          <button type="button" onClick={() => applyPreset(['34','36','38','40','42','44','46','48'])} className="px-2.5 py-1 rounded-full border border-gray-200 text-gray-600 hover:border-indigo-300">EU 34–48</button>
          <button type="button" onClick={() => applyPreset(['40','42','44','46','48','50','52'])} className="px-2.5 py-1 rounded-full border border-gray-200 text-gray-600 hover:border-indigo-300">RU 40–52</button>
          <button type="button" onClick={() => applyPreset(['Один размер'])} className="px-2.5 py-1 rounded-full border border-gray-200 text-gray-600 hover:border-indigo-300">Один размер</button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {ROLES.map(r => (
          <button
            key={r.value}
            type="button"
            onClick={() => onLines([...lines, newLine(r.value)])}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border border-transparent hover:border-gray-300 ${r.badge}`}
          >
            <span className={`w-2 h-2 rounded-full ${r.dot}`} /> + {r.label}
          </button>
        ))}
      </div>

      {lines.length === 0 ? (
        <p className="text-sm text-gray-500 py-4 text-center border border-dashed border-gray-300 rounded-lg">
          Пока пусто. Добавь строки кнопками выше или вставь таблицу расхода из журнала.
        </p>
      ) : (
        <div className="space-y-3">
          {lines.map(line => {
            const meta = roleMeta(line.role);
            return (
              <div key={line.id} className="rounded-lg border border-gray-200 p-4 space-y-3 bg-gray-50/40">
                <div className="flex items-start gap-2 flex-wrap">
                  <select
                    value={line.role}
                    onChange={e => {
                      const role = e.target.value as MaterialRole;
                      const old = roleMeta(line.role);
                      patch(line.id, {
                        role,
                        title: !line.title || line.title === old.defaultTitle ? roleMeta(role).defaultTitle : line.title,
                        unit: roleMeta(role).textile ? 'м' : 'шт',
                      });
                    }}
                    className={`px-2 py-1.5 rounded-lg text-sm border-0 focus:ring-2 focus:ring-indigo-500 ${meta.badge}`}
                  >
                    {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  <input
                    value={line.title}
                    onChange={e => patch(line.id, { title: e.target.value })}
                    placeholder="Название материала"
                    className="flex-1 min-w-[180px] px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                  {meta.textile && (
                    <select
                      value={line.fabric_id || ''}
                      onChange={e => {
                        const fid = e.target.value || null;
                        const f = fabrics.find(x => x.id === fid);
                        patch(line.id, { fabric_id: fid, title: !line.title && f ? f.name : line.title });
                      }}
                      className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 max-w-[200px]"
                    >
                      <option value="">— из каталога —</option>
                      {fabrics.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  )}
                  <select
                    value={line.unit}
                    onChange={e => patch(line.id, { unit: e.target.value })}
                    className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <input
                    value={line.qty}
                    onChange={e => patch(line.id, { qty: e.target.value })}
                    placeholder="пост."
                    title="Постоянное количество (одинаково для всех размеров)"
                    className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                  <div className="flex gap-1 ml-auto">
                    <button type="button" onClick={() => duplicate(line.id)} title="Дублировать" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200"><Copy size={15} /></button>
                    <button type="button" onClick={() => remove(line.id)} title="Удалить строку" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
                  </div>
                </div>

                <div className="flex gap-2 flex-wrap items-center">
                  {meta.textile && (
                    <>
                      <label className="inline-flex items-center gap-1 text-xs text-gray-600">
                        ширина, см
                        <input
                          type="number"
                          value={line.width_cm ?? ''}
                          onChange={e => patch(line.id, { width_cm: e.target.value === '' ? null : parseFloat(e.target.value) })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1 text-xs text-gray-600">
                        плотность, г/м²
                        <input
                          type="number"
                          value={line.weight_gsm ?? ''}
                          onChange={e => patch(line.id, { weight_gsm: e.target.value === '' ? null : parseFloat(e.target.value) })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </label>
                    </>
                  )}
                  <input
                    value={line.note}
                    onChange={e => patch(line.id, { note: e.target.value })}
                    placeholder="Примечание (усиленная прошивкой, потайная, 60 см…)"
                    className="flex-1 min-w-[180px] px-3 py-1 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {sizes.length > 0 && (
                  <div className="bom-scroll overflow-x-auto">
                    <div className="flex gap-2 min-w-max">
                      {sizes.map(s => (
                        <label key={s} className="flex flex-col items-center gap-1">
                          <span className="text-[11px] font-medium text-gray-500">{s}</span>
                          <input
                            value={line.qty_by_size[s] || ''}
                            onChange={e => patch(line.id, { qty_by_size: { ...line.qty_by_size, [s]: e.target.value } })}
                            placeholder="—"
                            className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm text-center bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {sizes.length > 0 && lines.some(l => l.unit === 'м') && (
        <div className="flex gap-2 flex-wrap items-center pt-2 border-t border-gray-100">
          <span className="text-xs font-medium text-gray-600">Итого ткани по размерам (м, по максимуму диапазона):</span>
          {sizes.map((s, i) => (
            <span key={s} className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-medium">
              {s}: {fmtM(totals[i])}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
