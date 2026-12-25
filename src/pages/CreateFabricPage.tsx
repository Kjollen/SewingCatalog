import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import TagInput from '../components/TagInput';
import RichTextEditor from '../components/RichTextEditor';
import type { FabricFormData, Fabric } from '../types/fabric';

const parseArr = (v: any): string[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

const emptyForm = (): FabricFormData => ({
  name: '',
  description: '',
  composition: '',
  weight: '',
  width: '',
  color: '',
  texture: '',
  tags: [],
  fabric_type: '',
  needle_recommendation: '',
  stitch_recommendation: '',
  is_knit: false,
  stretch_needle: '',
  overlock_settings: '',
  quantity: '',
  price_per_meter: '',
  purchase_date: '',
  source: '',
});

export default function CreateFabricPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [record, setRecord] = useState<Fabric | null>(null);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [pasteHint, setPasteHint] = useState(false);
  const [form, setForm] = useState<FabricFormData>(emptyForm());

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

  const loadRecord = async () => {
    setLoadingRecord(true);
    try {
      const r = await pb.collection('fabrics').getOne<Fabric>(id!);
      setRecord(r);
      setExistingPhotos(r.photos || []);
      setForm({
        name: r.name || '',
        description: r.description || '',
        composition: r.composition || '',
        weight: r.weight != null && r.weight !== '' ? String(r.weight) : '',
        width: r.width != null && r.width !== '' ? String(r.width) : '',
        color: r.color || '',
        texture: r.texture || '',
        tags: parseArr(r.tags),
        fabric_type: r.fabric_type || '',
        needle_recommendation: r.needle_recommendation || '',
        stitch_recommendation: r.stitch_recommendation || '',
        is_knit: Boolean(r.is_knit),
        stretch_needle: r.stretch_needle || '',
        overlock_settings: r.overlock_settings || '',
        quantity: r.quantity != null && r.quantity !== '' ? String(r.quantity) : '',
        price_per_meter: (r as any).price_per_meter != null && (r as any).price_per_meter !== '' ? String((r as any).price_per_meter) : '',
        purchase_date: r.purchase_date ? String(r.purchase_date).slice(0, 10) : '',
        source: r.source || '',
      });
    } catch (err) {
      console.error('Error loading fabric:', err);
      alert('Не удалось загрузить ткань');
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

  const total = (parseFloat(form.price_per_meter) || 0) * (parseFloat(form.quantity) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key === 'tags') {
          formData.append(key, JSON.stringify(value ?? []));
        } else if (typeof value === 'boolean') {
          formData.append(key, String(value));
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
        await pb.collection('fabrics').update(id!, formData);
        navigate(`/fabrics/${id}`);
      } else {
        await pb.collection('fabrics').create(formData);
        navigate('/fabrics');
      }
    } catch (err) {
      console.error('Error saving fabric:', err);
      alert(isEdit ? 'Ошибка при сохранении ткани' : 'Ошибка при создании ткани');
    } finally {
      setLoading(false);
    }
  };

  if (loadingRecord) return <div className="text-center py-12">Загрузка...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={20} /></button>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Редактировать ткань' : 'Новая ткань'}</h1>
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Тип ткани</label>
              <select value={form.fabric_type} onChange={e => setForm({ ...form, fabric_type: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="">Выберите тип</option>
                <option value="silk">Шёлк</option>
                <option value="cotton">Хлопок</option>
                <option value="linen">Лён</option>
                <option value="wool">Шерсть</option>
                <option value="synthetic">Синтетика</option>
                <option value="knit">Трикотаж</option>
                <option value="denim">Деним</option>
                <option value="other">Другое</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Состав</label>
              <input type="text" value={form.composition} onChange={e => setForm({ ...form, composition: e.target.value })} placeholder="Например: 100% шёлк" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Плотность, г/м²</label>
              <input type="number" step="1" value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} placeholder="150" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ширина, см</label>
              <input type="number" step="0.1" value={form.width} onChange={e => setForm({ ...form, width: e.target.value })} placeholder="140" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Цвет</label>
              <input type="text" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Текстура</label>
              <input type="text" value={form.texture} onChange={e => setForm({ ...form, texture: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Количество, м</label>
              <input type="number" step="0.1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} placeholder="2" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">💰 Стоимость</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Цена за метр, ₽</label>
              <input type="number" step="0.01" value={form.price_per_meter} onChange={e => setForm({ ...form, price_per_meter: e.target.value })} placeholder="Например: 850" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Итого за отрез</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 font-medium">
                {total > 0 ? `${total.toFixed(2)} ₽` : '—'}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Дата покупки</label>
              <input type="date" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Источник / магазин</label>
              <input type="text" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} placeholder="Например: Missoni" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <input type="checkbox" id="is_knit" checked={form.is_knit} onChange={e => setForm({ ...form, is_knit: e.target.checked })} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500" />
            <label htmlFor="is_knit" className="text-sm font-medium text-gray-700">🧶 Это трикотаж</label>
          </div>
          {form.is_knit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-7">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Игла для трикотажа (stretch)</label>
                <input type="text" value={form.stretch_needle} onChange={e => setForm({ ...form, stretch_needle: e.target.value })} placeholder="Например: Stretch 75" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Коверлок Merrylock 011</label>
                <input type="text" value={form.overlock_settings} onChange={e => setForm({ ...form, overlock_settings: e.target.value })} placeholder="Настройки 3-ниточного шва" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Рекомендации</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🪡 Рекомендация по игле</label>
            <input type="text" value={form.needle_recommendation} onChange={e => setForm({ ...form, needle_recommendation: e.target.value })} placeholder="Например: тонкая игла 60-70" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🧵 Рекомендация по шву</label>
            <input type="text" value={form.stitch_recommendation} onChange={e => setForm({ ...form, stitch_recommendation: e.target.value })} placeholder="Например: рекомендуется закрытый шов" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Описание</h2>
          <RichTextEditor value={form.description} onChange={html => setForm({ ...form, description: html })} placeholder="Опишите ткань..." />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Теги</h2>
          <TagInput tags={form.tags} onChange={tags => setForm({ ...form, tags })} />
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Сохранение...' : isEdit ? 'Сохранить изменения' : 'Создать ткань'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Отмена</button>
        </div>
      </form>
    </div>
  );
}
