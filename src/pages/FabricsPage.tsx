import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Scissors, X } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import type { Fabric } from '../types/fabric';

const typeLabels: Record<string, string> = {
  silk: 'Шёлк',
  cotton: 'Хлопок',
  linen: 'Лён',
  wool: 'Шерсть',
  synthetic: 'Синтетика',
  knit: 'Трикотаж',
  denim: 'Деним',
  other: 'Другое',
};

const escapeFilter = (s: string) => s.replace(/"/g, '\\"');

function FabricCardView({ fabric }: { fabric: Fabric }) {
  const price = Number((fabric as any).price_per_meter) || 0;
  const qty = Number(fabric.quantity) || 0;
  const total = price * qty;

  return (
    <Link
      to={`/fabrics/${fabric.id}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-indigo-300 transition-all"
    >
      <div className="aspect-[4/3] bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center overflow-hidden">
        {fabric.photos?.[0] ? (
          <img
            src={getFileURL(fabric, fabric.photos[0], '400x300')}
            alt={fabric.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <Scissors size={40} className="text-indigo-200" />
        )}
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 truncate">{fabric.name}</h3>
          {fabric.is_knit && (
            <span className="shrink-0 text-xs px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full">🧶</span>
          )}
        </div>
        {fabric.composition && (
          <p className="text-sm text-gray-500 truncate">{fabric.composition}</p>
        )}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {fabric.fabric_type && (
            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full">
              {typeLabels[fabric.fabric_type] || fabric.fabric_type}
            </span>
          )}
          {Number(fabric.width) > 0 && (
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{fabric.width} см</span>
          )}
          {Number(fabric.weight) > 0 && (
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{fabric.weight} г/м²</span>
          )}
          {qty > 0 && (
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">{fabric.quantity} м</span>
          )}
        </div>
        {(price > 0 || total > 0) && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-sm">
            {price > 0 ? <span className="text-gray-500">{price} ₽/м</span> : <span />}
            {total > 0 && (
              <span className="font-semibold text-gray-900">
                {total.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}

export default function FabricsPage() {
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sort, setSort] = useState('-created');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(loadFabrics, 300);
    return () => clearTimeout(t);
  }, [search, typeFilter, sort]);

  const loadFabrics = async () => {
    setLoading(true);
    try {
      const parts: string[] = [];
      const q = search.trim();
      if (q) {
        const e = escapeFilter(q);
        parts.push(`(name ~ "${e}" || composition ~ "${e}" || tags ~ "${e}")`);
      }
      if (typeFilter) parts.push(`fabric_type = "${typeFilter}"`);
      const result = await pb.collection('fabrics').getList<Fabric>(1, 100, {
        filter: parts.join(' && '),
        sort,
      });
      setFabrics(result.items);
    } catch (err) {
      console.error('Error loading fabrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const hasFilters = search.trim() !== '' || typeFilter !== '';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ткани</h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? 'Загрузка...' : `Найдено: ${fabrics.length}`}
          </p>
        </div>
        <Link to="/fabrics/create" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm">
          <Plus size={16} /> Добавить ткань
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по названию, составу, тегам..."
            className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          )}
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
        >
          <option value="-created">Сначала новые</option>
          <option value="created">Сначала старые</option>
          <option value="name">По названию А-Я</option>
          <option value="-name">По названию Я-А</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTypeFilter('')}
          className={`px-3 py-1.5 rounded-full text-sm transition-colors ${typeFilter === '' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-300'}`}
        >
          Все
        </button>
        {Object.entries(typeLabels).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTypeFilter(typeFilter === value ? '' : value)}
            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${typeFilter === value ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-300'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <p className="text-gray-500">Загрузка...</p>
        </div>
      ) : fabrics.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <p className="text-gray-500">Ткани не найдены</p>
          {hasFilters && (
            <button
              onClick={() => { setSearch(''); setTypeFilter(''); }}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {fabrics.map(fabric => (
            <FabricCardView key={fabric.id} fabric={fabric} />
          ))}
        </div>
      )}
    </div>
  );
}
