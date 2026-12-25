import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import PhotoGallery from '../components/PhotoGallery';
import type { Fabric } from '../types/fabric';
import type { Project } from '../types/project';
import type { Pattern } from '../types/pattern';

export default function FabricDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [fabric, setFabric] = useState<Fabric | null>(null);
  const [relatedProjects, setRelatedProjects] = useState<Project[]>([]);
  const [relatedPatterns, setRelatedPatterns] = useState<Pattern[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadFabric();
      loadRelated();
    }
  }, [id]);

  const loadFabric = async () => {
    try {
      const result = await pb.collection('fabrics').getOne<Fabric>(id!);
      setFabric(result);
    } catch (err) {
      console.error('Error loading fabric:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadRelated = async () => {
    try {
      const [projects, patterns] = await Promise.all([
        pb.collection('projects').getList<Project>(1, 20, {
          filter: `fabrics ?~ "${id}"`,
        }),
        pb.collection('patterns').getList<Pattern>(1, 20, {
          filter: `suitable_fabrics ?~ "${id}"`,
        }),
      ]);
      setRelatedProjects(projects.items);
      setRelatedPatterns(patterns.items);
    } catch (err) {
      console.error('Error loading related:', err);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  if (!fabric) {
    return <div className="text-center py-12">Ткань не найдена</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link to="/fabrics" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft size={20} />
          Назад к тканям
        </Link>
        <Link
          to={`/fabrics/${id}/edit`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
        >
          <Edit size={16} />
          Редактировать
        </Link>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{fabric.name}</h1>
        {fabric.is_knit && (
          <span className="inline-block mt-2 px-3 py-1 bg-orange-100 text-orange-700 text-sm rounded-full">
            🧶 Трикотаж
          </span>
        )}
      </div>

      {/* Photos */}
      <PhotoGallery record={fabric} photos={fabric.photos} />

      {/* Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Характеристики</h2>
          <dl className="space-y-2 text-sm">
            {fabric.composition && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Состав:</dt>
                <dd className="text-gray-900">{fabric.composition}</dd>
              </div>
            )}
            {fabric.weight > 0 && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Плотность:</dt>
                <dd className="text-gray-900">{fabric.weight} г/м²</dd>
              </div>
            )}
            {fabric.width > 0 && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Ширина:</dt>
                <dd className="text-gray-900">{fabric.width} см</dd>
              </div>
            )}
            {fabric.color && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Цвет:</dt>
                <dd className="text-gray-900">{fabric.color}</dd>
              </div>
            )}
            {fabric.texture && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Текстура:</dt>
                <dd className="text-gray-900">{fabric.texture}</dd>
              </div>
            )}
            {fabric.quantity > 0 && (
              <div className="flex">
                <dt className="w-32 text-gray-500">Количество:</dt>
                <dd className="text-gray-900">{fabric.quantity} м</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Рекомендации</h2>
          <dl className="space-y-2 text-sm">
            {fabric.needle_recommendation && (
              <div>
                <dt className="text-gray-500">🪡 Игла:</dt>
                <dd className="text-gray-900">{fabric.needle_recommendation}</dd>
              </div>
            )}
            {fabric.stitch_recommendation && (
              <div>
                <dt className="text-gray-500">🧵 Шов:</dt>
                <dd className="text-gray-900">{fabric.stitch_recommendation}</dd>
              </div>
            )}
            {fabric.is_knit && fabric.stretch_needle && (
              <div>
                <dt className="text-gray-500">Игла для трикотажа:</dt>
                <dd className="text-gray-900">{fabric.stretch_needle}</dd>
              </div>
            )}
            {fabric.is_knit && fabric.overlock_settings && (
              <div>
                <dt className="text-gray-500">⚙️ Коверлок Merrylock 011:</dt>
                <dd className="text-gray-900">{fabric.overlock_settings}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Description */}
      {fabric.description && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Описание</h2>
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: fabric.description }}
          />
        </div>
      )}

      {/* Tags */}
      {fabric.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {fabric.tags.map(tag => (
            <span
              key={tag}
              className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Related Projects */}
      {relatedProjects.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Проекты с этой тканью</h2>
          <div className="space-y-2">
            {relatedProjects.map(project => (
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

      {/* Related Patterns */}
      {relatedPatterns.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Подходящие выкройки</h2>
          <div className="space-y-2">
            {relatedPatterns.map(pattern => (
              <Link
                key={pattern.id}
                to={`/patterns/${pattern.id}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50"
              >
                {pattern.photos?.[0] && (
                  <img
                    src={getFileURL(pattern, pattern.photos[0], '50x50')}
                    alt={pattern.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="font-medium text-gray-900">{pattern.name}</p>
                  <p className="text-sm text-gray-500">{pattern.difficulty}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
