import { Link } from 'react-router-dom';
import { Scissors } from 'lucide-react';
import { getFileURL } from '../lib/pocketbase';
import type { Fabric } from '../types/fabric';

interface FabricCardProps {
  fabric: Fabric;
}

export default function FabricCard({ fabric }: FabricCardProps) {
  const thumbnail = fabric.photos?.[0];

  return (
    <Link
      to={`/fabrics/${fabric.id}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
    >
      {/* Photo */}
      <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
        {thumbnail ? (
          <img
            src={getFileURL(fabric, thumbnail, '400x300')}
            alt={fabric.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <Scissors size={48} />
          </div>
        )}
        {/* Knit badge */}
        {fabric.is_knit && (
          <span className="absolute top-2 left-2 px-2 py-0.5 bg-orange-500 text-white text-xs rounded-full font-medium">
            Трикотаж
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
          {fabric.name}
        </h3>
        <p className="text-sm text-gray-500 mt-1">{fabric.composition}</p>
        <div className="flex flex-wrap gap-1 mt-2">
          {fabric.tags?.slice(0, 3).map(tag => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
        {fabric.needle_recommendation && (
          <p className="text-xs text-indigo-600 mt-2">
            🪡 {fabric.needle_recommendation}
          </p>
        )}
      </div>
    </Link>
  );
}
