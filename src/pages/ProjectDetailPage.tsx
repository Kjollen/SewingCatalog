import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, ExternalLink } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import PhotoGallery from '../components/PhotoGallery';
import StatusBadge from '../components/StatusBadge';
import type { Project } from '../types/project';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadProject();
    }
  }, [id]);

  const loadProject = async () => {
    try {
      const result = await pb.collection('projects').getOne<Project>(id!, {
        expand: 'fabrics,pattern',
      });
      setProject(result);
    } catch (err) {
      console.error('Error loading project:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Загрузка...</div>;
  }

  if (!project) {
    return <div className="text-center py-12">Проект не найден</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link to="/projects" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft size={20} />
          Назад к проектам
        </Link>
        <Link
          to={`/projects/${id}/edit`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
        >
          <Edit size={16} />
          Редактировать
        </Link>
      </div>

      {/* Title & Status */}
      <div className="flex items-start gap-4">
        <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
        <StatusBadge status={project.status} />
      </div>

      {/* Photos */}
      <PhotoGallery record={project} photos={project.photos} />

      {/* Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Информация</h2>
          <dl className="space-y-2 text-sm">
            {project.start_date && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Дата начала:</dt>
                <dd className="text-gray-900">{project.start_date}</dd>
              </div>
            )}
            {project.end_date && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Дата завершения:</dt>
                <dd className="text-gray-900">{project.end_date}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">⚙️ Настройки NECCHI 1300</h2>
          <dl className="space-y-2 text-sm">
            {project.machine_settings && (
              <div>
                <dt className="text-gray-500">Пресет:</dt>
                <dd className="text-gray-900">{project.machine_settings}</dd>
              </div>
            )}
            {project.stitch_length && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Длина стежка:</dt>
                <dd className="text-gray-900">{project.stitch_length}</dd>
              </div>
            )}
            {project.presser_foot_pressure && (
              <div className="flex">
                <dt className="w-36 text-gray-500">Давление лапки:</dt>
                <dd className="text-gray-900">{project.presser_foot_pressure}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Описание</h2>
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: project.description }}
          />
        </div>
      )}

      {/* Notes */}
      {project.notes && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Заметки</h2>
          <div
            className="prose prose-sm max-w-none text-gray-700"
            dangerouslySetInnerHTML={{ __html: project.notes }}
          />
        </div>
      )}

      {/* Tags */}
      {project.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {project.tags.map(tag => (
            <span
              key={tag}
              className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Related Pattern */}
      {project.expand?.pattern && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">📐 Выкройка</h2>
          <Link
            to={`/patterns/${project.expand.pattern.id}`}
            className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50"
          >
            {project.expand.pattern.photos?.[0] && (
              <img
                src={getFileURL(project.expand.pattern, project.expand.pattern.photos[0], '80x80')}
                alt={project.expand.pattern.name}
                className="w-16 h-16 rounded-lg object-cover"
              />
            )}
            <div>
              <p className="font-medium text-gray-900">{project.expand.pattern.name}</p>
              <p className="text-sm text-gray-500">{project.expand.pattern.difficulty}</p>
            </div>
          </Link>
        </div>
      )}

      {/* Related Fabrics */}
      {project.expand?.fabrics && project.expand.fabrics.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🧵 Ткани</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {project.expand.fabrics.map(fabric => (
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
    </div>
  );
}
