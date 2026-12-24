import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import pb from '../lib/pocketbase';
import PatternCard from '../components/PatternCard';
import type { Pattern } from '../types/pattern';

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPatterns();
  }, [search, difficultyFilter]);

  const loadPatterns = async () => {
    setLoading(true);
    try {
      const filters: string[] = [];
      if (search) {
        filters.push(`(name ~ "${search}" || tags ~ "${search}")`);
      }
      if (difficultyFilter) {
        filters.push(`difficulty = "${difficultyFilter}"`);
      }
      const result = await pb.collection('patterns').getList<Pattern>(1, 50, {
        filter: filters.join(' && '),
        sort: '-created',
        expand: 'projects',
      });
      setPatterns(result.items);
    } catch (err) {
      console.error('Error loading patterns:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Выкройки</h1>
        <Link
          to="/patterns/create"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
        >
          <Plus size={16} />
          Добавить выкройку
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по названию, тегам..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={difficultyFilter}
          onChange={e => setDifficultyFilter(e.target.value)}
          className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Все уровни</option>
          <option value="easy">Легко</option>
          <option value="medium">Средне</option>
          <option value="hard">Сложно</option>
          <option value="expert">Эксперт</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <p className="text-gray-500">Загрузка...</p>
        </div>
      ) : patterns.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Выкройки не найдены</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {patterns.map(pattern => (
            <PatternCard key={pattern.id} pattern={pattern} />
          ))}
        </div>
      )}
    </div>
  );
}
