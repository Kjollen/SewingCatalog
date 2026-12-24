import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import pb from '../lib/pocketbase';
import FabricCard from '../components/FabricCard';
import type { Fabric } from '../types/fabric';

export default function FabricsPage() {
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFabrics();
  }, [search]);

  const loadFabrics = async () => {
    setLoading(true);
    try {
      const filter = search
        ? `name ~ "${search}" || composition ~ "${search}" || tags ~ "${search}"`
        : '';
      const result = await pb.collection('fabrics').getList<Fabric>(1, 50, {
        filter,
        sort: '-created',
      });
      setFabrics(result.items);
    } catch (err) {
      console.error('Error loading fabrics:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Ткани</h1>
        <Link
          to="/fabrics/create"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
        >
          <Plus size={16} />
          Добавить ткань
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Поиск по названию, составу, тегам..."
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <p className="text-gray-500">Загрузка...</p>
        </div>
      ) : fabrics.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Ткани не найдены</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {fabrics.map(fabric => (
            <FabricCard key={fabric.id} fabric={fabric} />
          ))}
        </div>
      )}
    </div>
  );
}
