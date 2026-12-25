import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import TagInput from '../components/TagInput';
import RichTextEditor from '../components/RichTextEditor';
import type { ProjectFormData, Project } from '../types/project';
import type { Fabric } from '../types/fabric';
import type { Pattern } from '../types/pattern';

const parseArr = (v: any): string[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

const emptyForm = (): ProjectFormData => ({
  name: '',
  description: '',
  tags: [],
  status: 'planned',
  fabrics: [],
  pattern: null,
  machine_settings: '',
  stitch_length: '',
  presser_foot_pressure: '',
  start_date: '',
  end_date: '',
  notes: '',
});

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [record, setRecord] = useState<Project | null>(null);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [pasteHint, setPasteHint] = useState(false);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [form, setForm] = useState<ProjectFormData>(emptyForm());

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    if (id) {
      loadRecord();
    } else {
      setRecord(null);
      setExistingPhotos([]);
      setPhotos([]);
      setPhotoPreviews([]);
      setForm(emptyForm());
    }
  }, [id]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) {
            const ext = f.type.split('/')[1] || 'png';
            files.push(new File([f], `paste-${Date.now()}.${ext}`, { type: f.type }));
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        addPhotos(files);
        setPasteHint(true);
        setTimeout(() => setPasteHint(false), 2000);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const loadOptions = async () => {
    try {
      const [fabricsRes, patternsRes] = await Promise.all([
        pb.collection('fabrics').getList<Fabric>(1, 100, { sort: 'name' }),
        pb.collection('patterns').getList<Pattern>(1, 100, { sort: 'name' }),
      ]);
      setFabrics(fabricsRes.items);
      setPatterns(patternsRes.items);
    } catch (err) {
      console.error('Error loading options:', err);
    }
  };

  const loadRecord = async () => {
    setLoadingRecord(true);
    try {
      const r = await pb.collection('projects').getOne<Project>(id!);
      setRecord(r);
      setExistingPhotos(r.photos || []);
      setForm({
        name: r.name || '',
        description: r.description || '',
        tags: parseArr(r.tags),
        status: (r.status as any) || 'planned',
        fabrics: parseArr(r.fabrics),
        pattern: r.pattern || null,
        machine_settings: r.machine_settings || '',
        stitch_length: r.stitch_length || '',
        presser_foot_pressure: r.presser_foot_pressure || '',
        start_date: r.start_date ? String(r.start_date).slice(0, 10) : '',
        end_date: r.end_date ? String(r.end_date).slice(0, 10) : '',
        notes: r.notes || '',
      });
    } catch (err) {
      console.error('Error loading project:', err);
      alert('Не удалось загрузить проект');
    } finally {
      setLoadingRecord(false);
    }
  };

  const addPhotos = (files: File[]) => {
    setPhotos(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => setPhotoPreviews(prev => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(file);
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    addPhotos(Array.from(e.target.files || []));
    e.target.value = '';
  };

  const removeExistingPhoto = (name: string) => setExistingPhotos(prev => prev.filter(n => n !== name));
  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const toggleFabric = (fabricId: string) => {
    setForm(prev => ({
      ...prev,
      fabrics: prev.fabrics.includes(fabricId)
        ? prev.fabrics.filter(i => i !== fabricId)
        : [...prev.fabrics, fabricId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key === 'tags' || key === 'fabrics') {
          formData.append(key, JSON.stringify(value ?? []));
        } else if (key === 'pattern') {
          if (value) formData.append(key, String(value));
          else if (isEdit) formData.append(key, '');
        } else {
          const v = String(value ?? '');
          if (isEdit || v !== '') {
            formData.append(key, /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v} 00:00:00.000Z` : v);
          }
        }
      });
      existingPhotos.forEach(name => formData.append('photos', name));
      photos.forEach(photo => formData.append('photos', photo));

      if (isEdit) {
        await pb.collection('projects').update(id!, formData);
        navigate(`/projects/${id}`);
      } else {
        await pb.collection('projects').create(formData);
        navigate('/projects');
      }
    } catch (err) {
      console.error('Error saving project:', err);
      alert(isEdit ? 'Ошибка при сохранении проекта' : 'Ошибка при создании проекта');
    } finally {
      setLoading(false);
    }
  };

  if (loadingRecord) return <div className="text-center py-12">Загрузка...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={20} /></button>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Редактировать проект' : 'Новый проект'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Фотографии</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {record && existingPhotos.map(name => (
              <div key={name} className="relative aspect-square rounded-lg overflow-hidden">
                <img src={getFileURL(record, name, '200x200')} alt={name} className="w-full h-full object-cover" />
                <button type="button" onClick={() => removeExistingPhoto(name)} className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full"><X size={14} /></button>
              </div>
            ))}
            {photoPreviews.map((preview, index) => (
              <div key={index} className="relative aspect-square rounded-lg overflow-hidden">
                <img src={preview} alt={`Фото ${index + 1}`} className="w-full h-full object-cover" />
                <button type="button" onClick={() => removePhoto(index)} className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full"><X size={14} /></button>
              </div>
            ))}
            <label className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors ${pasteHint ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'}`}>
              <Upload size={24} className="text-gray-400" />
              <span className="text-xs text-gray-500 mt-1">Загрузить</span>
              <input type="file" accept="image/*" multiple onChange={handlePhotoChange} className="hidden" />
            </label>
          </div>
          <p className="text-xs text-gray-500 mt-2">💡 Или скопируй изображение и нажми Ctrl+V</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Основная информация</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Статус</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="planned">Запланирован</option>
                <option value="in_progress">В процессе</option>
                <option value="completed">Завершён</option>
                <option value="on_hold">На паузе</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Выкройка</label>
              <select value={form.pattern || ''} onChange={e => setForm({ ...form, pattern: e.target.value || null })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Не выбрана</option>
                {patterns.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Дата начала</label>
              <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Дата завершения</label>
              <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">⚙️ Настройки NECCHI 1300</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Пресет настроек</label>
              <select value={form.machine_settings} onChange={e => setForm({ ...form, machine_settings: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Выберите пресет</option>
                <option value="universal">Универсальный</option>
                <option value="delicate">Деликатные ткани</option>
                <option value="heavy">Плотные ткани</option>
                <option value="knit">Трикотаж</option>
                <option value="silk">Шёлк</option>
                <option value="custom">Свой</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Длина стежка</label>
              <input type="text" value={form.stitch_length} onChange={e => setForm({ ...form, stitch_length: e.target.value })} placeholder="Например: 2.5 мм" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Давление лапки</label>
              <input type="text" value={form.presser_foot_pressure} onChange={e => setForm({ ...form, presser_foot_pressure: e.target.value })} placeholder="Например: среднее" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">🧵 Ткани</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {fabrics.map(fabric => (
              <label key={fabric.id} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${form.fabrics.includes(fabric.id) ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="checkbox" checked={form.fabrics.includes(fabric.id)} onChange={() => toggleFabric(fabric.id)} className="w-4 h-4 text-indigo-600 rounded" />
                <span className="text-sm text-gray-700 truncate">{fabric.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Описание</h2>
          <RichTextEditor value={form.description} onChange={html => setForm({ ...form, description: html })} placeholder="Опишите проект..." />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Заметки</h2>
          <RichTextEditor value={form.notes} onChange={html => setForm({ ...form, notes: html })} placeholder="Дополнительные заметки..." />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Теги</h2>
          <TagInput tags={form.tags} onChange={tags => setForm({ ...form, tags })} />
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Сохранение...' : isEdit ? 'Сохранить изменения' : 'Создать проект'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Отмена</button>
        </div>
      </form>
    </div>
  );
}
