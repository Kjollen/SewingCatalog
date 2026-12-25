import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, ExternalLink, FileText, Download } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import { collectPdfs } from '../lib/pdf';
import { parseLines, parseSizeGrid } from '../lib/materials';
import MaterialsTable from '../components/MaterialsTable';
import PhotoGallery from '../components/PhotoGallery';
import type { Pattern } from '../types/pattern';

const difficultyLabels: Record<string, string> = {
  easy: 'Легко',
  medium: 'Средне',
  hard: 'Сложно',
  expert: 'Эксперт',
};

export default function PatternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pattern, setPattern] = useState<Pattern | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [activePdf, setActivePdf] = useState<string | null>(null);

  const pdfs = collectPdfs(pattern);
  const lines = parseLines((pattern as any)?.materials);
  const sizes = parseSizeGrid((pattern as any)?.size_grid, pattern?.sizes || '');
  const fabricsById: Record<string, any> = {};
  (pattern?.expand?.suitable_fabrics || []).forEach((f: any) => { fabricsById[f.id] = f; });

  useEffect(() => { if (id) loadPattern(); }, [id]);

  useEffect(() => {
    if (pdfs.length > 0) setActivePdf(prev => (prev && pdfs.includes(prev) ? prev : pdfs[0]));
    else setActivePdf(null);
  }, [pattern]);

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

  const handleDelete = async () => {
    if (!confirm('Удалить эту выкройку? Действие необратимо.')) return;
    setDeleting(true);
    try {
      await pb.collection('patterns').delete(id!);
      navigate('/patterns');
    } catch (err) {
      console.error('Error deleting pattern:', err);
      alert('Ошибка при удалении');
      setDeleting(false);
    }
  };

  if (loading) return <div className="text-center py-12">Загрузка...</div>;
  if (!pattern) return <div className="text-center py-12">Выкройка не найдена</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/patterns" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
          <ArrowLeft size={20} /> Назад к выкройкам
        </Link>
        <div className="flex gap-2">
          <Link to={`/patterns/${id}/edit`} className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
            <Edit size={16} /> Редактировать
          </Link>
          <button onClick={handleDelete} disabled={deleting} className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm disabled:opacity-50">
            <Trash2 size={16} /> {deleting ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-3xl font-bold text-gray-900">{pattern.name}</h1>
        <div className="flex items-center gap-3 mt-2">
          <span className="px-3 py-1 bg-purple-100 text-purple-700 text-sm rounded-full">
            {difficultyLabels[pattern.difficulty] || pattern.difficulty}
          </span>
          {pattern.source_url && (
            <a href={pattern.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 text-sm">
              <ExternalLink size={14} /> Источник
            </a>
          )}
        </div>
      </div>

      <PhotoGallery record={pattern} photos={pattern.photos} />

      <MaterialsTable lines={lines} sizes={sizes} fabricsById={fabricsById} />

      {pdfs.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">📄 PDF файлы</h2>
            <span className="text-xs text-gray-500">{pdfs.length} шт.</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {pdfs.map(name => (
              <button
                key={name}
                type="button"
                onClick={() => setActivePdf(name)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-colors ${
                  activePdf === name
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:border-indigo-300'
                }`}
              >
                <FileText size={16} className="text-red-500" />
                <span className="max-w-[220px] truncate">{name}</span>
              </button>
            ))}
          </div>

          {activePdf && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <a
                  href={getFileURL(pattern, activePdf)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                >
                  <ExternalLink size={16} /> Открыть в новой вкладке
                </a>
                <a
                  href={getFileURL(pattern, activePdf)}
                  download={activePdf}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
                >
                  <Download size={16} /> Скачать
                </a>
              </div>
              <iframe
                src={getFileURL(pattern, activePdf)}
                title={activePdf}
                className="w-full rounded-lg border border-gray-200 bg-gray-50"
                style={{ height: '70vh', minHeight: 480 }}
              />
              <p className="text-xs text-gray-500">
                Если браузер не показывает PDF внутри страницы — используй «Открыть в новой вкладке» или «Скачать».
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Параметры</h2>
          <dl className="space-y-2 text-sm">
            {pattern.sizes && (
              <div className="flex"><dt className="w-36 text-gray-500">Размеры:</dt><dd className="text-gray-900">{pattern.sizes}</dd></div>
            )}
            {pattern.fabric_consumption && (
              <div className="flex"><dt className="w-36 text-gray-500">Расход ткани:</dt><dd className="text-gray-900">{pattern.fabric_consumption}</dd></div>
            )}
          </dl>
        </div>
      </div>

      {pattern.description && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Описание</h2>
          <div className="prose prose-sm max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: pattern.description }} />
        </div>
      )}

      {pattern.notes && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Заметки</h2>
          <div className="prose prose-sm max-w-none text-gray-700" dangerouslySetInnerHTML={{ __html: pattern.notes }} />
        </div>
      )}

      {pattern.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pattern.tags.map(tag => (
            <span key={tag} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">{tag}</span>
          ))}
        </div>
      )}

      {pattern.expand?.suitable_fabrics && pattern.expand.suitable_fabrics.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🧵 Подходящие ткани</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {pattern.expand.suitable_fabrics.map(fabric => (
              <Link key={fabric.id} to={`/fabrics/${fabric.id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-gray-100">
                {fabric.photos?.[0] && (
                  <img src={getFileURL(fabric, fabric.photos[0], '50x50')} alt={fabric.name} className="w-10 h-10 rounded object-cover" />
                )}
                <p className="text-sm font-medium text-gray-900 truncate">{fabric.name}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {pattern.expand?.projects && pattern.expand.projects.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">✂️ Сшито по этой выкройке</h2>
          <div className="space-y-2">
            {pattern.expand.projects.map(project => (
              <Link key={project.id} to={`/projects/${project.id}`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50">
                {project.photos?.[0] && (
                  <img src={getFileURL(project, project.photos[0], '50x50')} alt={project.name} className="w-12 h-12 rounded-lg object-cover" />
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
