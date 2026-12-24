import { Link } from 'react-router-dom';
import { FileText, ExternalLink } from 'lucide-react';
import { getFileURL } from '../lib/pocketbase';
import type { Pattern } from '../types/pattern';

interface PatternCardProps {
  pattern: Pattern;
}

const difficultyConfig = {
  easy: { label: 'Легко', color: 'bg-green-100 text-green-800' },
  medium: { label: 'Средне', color: 'bg-yellow-100 text-yellow-800' },
  hard: { label: 'Сложно', color: 'bg-orange-100 text-orange-800' },
  expert: { label: 'Эксперт', color: 'bg-red-100 text-red-800' },
};

export default function PatternCard({ pattern }: PatternCardProps) {
  const thumbnail = pattern.photos?.[0];
  const difficulty = difficultyConfig[pattern.difficulty];

  return (
    <Link
      to={`/patterns/${pattern.id}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
    >
      {/* Photo */}
      <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
        {thumbnail ? (
          <img
            src={getFileURL(pattern, thumbnail, '400x300')}
            alt={pattern.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            <FileText size={48} />
          </div>
        )}
        <div className="absolute top-2 right-2">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${difficulty.color}`}>
            {difficulty.label}
          </span>
        </div>
        {pattern.pdf_files?.length > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 bg-black/60 text-white text-xs rounded-full">
            <FileText size={10} />
            {pattern.pdf_files.length} PDF
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
          {pattern.name}
        </h3>
        {pattern.source_url && (
          <div className="flex items-center gap-1 text-sm text-indigo-500 mt-1">
            <ExternalLink size={12} />
            <span className="truncate">Источник</span>
          </div>
        )}
        <div className="flex gap-3 mt-2 text-xs text-gray-500">
          {pattern.sizes && <span>📏 {pattern.sizes}</span>}
          {pattern.fabric_consumption && <span>🧵 {pattern.fabric_consumption}</span>}
        </div>
        <div className="flex flex-wrap gap-1 mt-2">
          {pattern.tags?.slice(0, 3).map(tag => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
        {pattern.expand?.projects && pattern.expand.projects.length > 0 && (
          <p className="text-xs text-gray-500 mt-2">
            Сшито: {pattern.expand.projects.length} проект(ов)
          </p>
        )}
      </div>
    </Link>
  );
}
