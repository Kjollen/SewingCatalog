import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, ExternalLink } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import PhotoGallery from '../components/PhotoGallery';
import PatternViewer from '../components/PatternViewer';
import type { Pattern } from '../types/pattern';

const difficultyLabels = {
  easy: 'Легко',
  medium: 'Средне',
  hard: 'Сложно',
  expert: 'Эксперт',
};

export default function PatternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [pattern, setPattern] = useState<Pattern | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadPattern();
    }
  }, [id]);

  const loadPattern = async () => {
    try {
      const result = await pb.collection('patterns').getOne<Pattern>(id!, {
        expand: 'suitable_fabrics,projects',
      });
      setPattern(result);
    } catch (err) {
      console.error('Error loading pattern:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  if (!pattern) {
    return <div className="text-center py-12">Выкройка не найдена</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link to="/patterns" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft size={20} />
          Назад к выкройкам
        </Link>
        <Link
          to={`/patterns/${id}/edit`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
        >
          <Edit size={16} />
          Редактировать
        </Link>
      </div>

      {/* Title & Difficulty */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{pattern.name}</h1>
        <div className="flex items-center gap-3 mt-2">
          <span className="px-3 py-1 bg-purple-100 text-purple-700 text-sm rounded-full">
            {difficultyLabels[pattern.difficulty]}
          </span>
          {pattern.source_url && (
            <a
              href={pattern.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm"
            >
              <ExternalLink size={14} />
              Источник
            </a>
          )}
        </div>
      </div>

      {/* Photos */}
      <PhotoGallery record={pattern} photos={pattern.photos} />

      {/* PDF Files */}
      {pattern.pdf_files?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">📄 PDF файлы</h2>
          <PatternViewer record={pattern} pdfFiles={pattern.pdf_files} />
        </div>
      )}

      {/* Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Параметры</h2>
          <dl className="space-y-2 text-sm">
            {pattern.sizes && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Размеры:</dt>
                <dd className="text-gray-900">{pattern.sizes}</dd>
              </div>
            )}
            {pattern.fabric_consumption && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Расход ткани:</dt>
                <dd className="text-gray-900">{pattern.fabric_consumption}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Description */}
      {pattern.description && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Описание</h2>
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: pattern.description }}
          />
        </div>
      )}

      {/* Notes */}
      {pattern.notes && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Заметки</h2>
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: pattern.notes }}
          />
        </div>
      )}

      {/* Tags */}
      {pattern.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pattern.tags.map(tag => (
            <span
              key={tag}
              className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Suitable Fabrics */}
      {pattern.expand?.suitable_fabrics && pattern.expand.suitable_fabrics.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🧵 Подходящие ткани</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {pattern.expand.suitable_fabrics.map(fabric => (
              <Link
                key={fabric.id}
                to={`/fabrics/${fabric.id}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-gray-100"
              >
                {fabric.photos?.[0] && (
                  <img
                    src={getFileURL(fabric, fabric.photos[0], '50x50')}
                    alt={fabric.name}
                    className="w-10 h-10 rounded object-cover"
                  />
                )}
                <p className="text-sm font-medium text-gray-900 truncate">{fabric.name}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Projects made from this pattern */}
      {pattern.expand?.projects && pattern.expand.projects.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">✂️ Сшито по этой выкройке</h2>
          <div className="space-y-2">
            {pattern.expand.projects.map(project => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50"
              >
                {project.photos?.[0] && (
                  <img
                    src={getFileURL(project, project.photos[0], '50x50')}
                    alt={project.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="font-medium text-gray-900">{project.name}</p>
                  <p className="text-sm text-gray-500">{project.status}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
