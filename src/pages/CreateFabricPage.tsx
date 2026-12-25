import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import pb from '../lib/pocketbase';
import TagInput from '../components/TagInput';
import RichTextEditor from '../components/RichTextEditor';
import type { FabricFormData } from '../types/fabric';

export default function CreateFabricPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [pasteHint, setPasteHint] = useState(false);
  const [form, setForm] = useState<FabricFormData>({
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
    purchase_date: '',
    source: '',
  });

  // Обработчик вставки из буфера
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
        setPhotos(prev => [...prev, ...files]);
        files.forEach(file => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            setPhotoPreviews(prev => [...prev, ev.target?.result as string]);
          };
          reader.readAsDataURL(file);
        });
        setPasteHint(true);
        setTimeout(() => setPasteHint(false), 2000);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotos(prev => [...prev, ...files]);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPhotoPreviews(prev => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key === 'tags') {
          formData.append(key, JSON.stringify(value));
        } else if (value !== '' && value !== false) {
          formData.append(key, String(value));
        }
      });
      formData.append('is_knit', String(form.is_knit));
      photos.forEach(photo => {
        formData.append('photos', photo);
      });
      await pb.collection('fabrics').create(formData);
      navigate('/fabrics');
    } catch (err) {
      console.error('Error creating fabric:', err);
      alert('Ошибка при создании ткани');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Новая ткань</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Photos */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Фотографии</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {photoPreviews.map((preview, index) => (
              <div key={index} className="relative aspect-square rounded-lg overflow-hidden">
                <img src={preview} alt={`Фото ${index + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            <label className={`aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors ${
              pasteHint ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50'
            }`}>
              <Upload size={24} className="text-gray-400" />
              <span className="text-xs text-gray-500 mt-1">Загрузить</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          </div>
          <p className="text-xs text-gray-500 mt-2">💡 Или скопируй изображение и нажми Ctrl+V</p>
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Основная информация</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Тип ткани</label>
              <select
                value={form.fabric_type}
                onChange={e => setForm({ ...form, fabric_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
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
              <input
                type="text"
                value={form.composition}
                onChange={e => setForm({ ...form, composition: e.target.value })}
                placeholder="Например: 100% шёлк"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Плотность</label>
              <input
                type="text"
                value={form.weight}
                onChange={e => setForm({ ...form, weight: e.target.value })}
                placeholder="Например: 150 г/м²"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ширина</label>
              <input
                type="text"
                value={form.width}
                onChange={e => setForm({ ...form, width: e.target.value })}
                placeholder="Например: 140 см"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Цвет</label>
              <input
                type="text"
                value={form.color}
                onChange={e => setForm({ ...form, color: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Текстура</label>
              <input
                type="text"
                value={form.texture}
                onChange={e => setForm({ ...form, texture: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Количество</label>
              <input
                type="text"
                value={form.quantity}
                onChange={e => setForm({ ...form, quantity: e.target.value })}
                placeholder="Например: 2 м"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Knit-specific */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_knit"
              checked={form.is_knit}
              onChange={e => setForm({ ...form, is_knit: e.target.checked })}
              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            />
            <label htmlFor="is_knit" className="text-sm font-medium text-gray-700">
              🧶 Это трикотаж
            </label>
          </div>
          {form.is_knit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-7">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Игла для трикотажа (stretch)</label>
                <input
                  type="text"
                  value={form.stretch_needle}
                  onChange={e => setForm({ ...form, stretch_needle: e.target.value })}
                  placeholder="Например: Stretch 75"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Коверлок Merrylock 011</label>
                <input
                  type="text"
                  value={form.overlock_settings}
                  onChange={e => setForm({ ...form, overlock_settings: e.target.value })}
                  placeholder="Настройки 3-ниточного шва"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Рекомендации</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🪡 Рекомендация по игле</label>
            <input
              type="text"
              value={form.needle_recommendation}
              onChange={e => setForm({ ...form, needle_recommendation: e.target.value })}
              placeholder="Например: тонкая игла 60-70"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🧵 Рекомендация по шву</label>
            <input
              type="text"
              value={form.stitch_recommendation}
              onChange={e => setForm({ ...form, stitch_recommendation: e.target.value })}
              placeholder="Например: рекомендуется закрытый шов"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Description */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Описание</h2>
          <RichTextEditor
            value={form.description}
            onChange={html => setForm({ ...form, description: html })}
            placeholder="Опишите ткань..."
          />
        </div>

        {/* Tags */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Теги</h2>
          <TagInput tags={form.tags} onChange={tags => setForm({ ...form, tags })} />
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Создание...' : 'Создать ткань'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
