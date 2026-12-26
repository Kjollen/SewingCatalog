import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, X, FileText } from 'lucide-react';
import pb, { getFileURL } from '../lib/pocketbase';
import {
  PDF_FIELD_CANDIDATES, cachePdfField, collectPdfs, findPdfField, getCachedPdfField,
} from '../lib/pdf';
import {
  MaterialLine, MATERIALS_FIELD_CANDIDATES, SIZE_FIELD_CANDIDATES,
  cacheMaterialsField, findMaterialsField, getCachedMaterialsField,
  parseLines, readLines, readSizes,
} from '../lib/materials';
import MaterialsEditor from '../components/MaterialsEditor';
import TagInput from '../components/TagInput';
import RichTextEditor from '../components/RichTextEditor';
import type { PatternFormData, Pattern } from '../types/pattern';
import type { Fabric } from '../types/fabric';

const parseArr = (v: any): string[] => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim()) {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

const emptyForm = (): PatternFormData => ({
  name: '',
  description: '',
  source_url: '',
  tags: [],
  difficulty: 'medium',
  fabric_consumption: '',
  sizes: '',
  suitable_fabrics: [],
  notes: '',
});

export default function CreatePatternPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [record, setRecord] = useState<Pattern | null>(null);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [existingPdfs, setExistingPdfs] = useState<string[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [pasteHint, setPasteHint] = useState(false);
  const [fabrics, setFabrics] = useState<Fabric[]>([]);
  const [pdfField, setPdfField] = useState<string | null>(getCachedPdfField());
  const [pdfWarning, setPdfWarning] = useState<string | null>(null);
  const [materialsWarning, setMaterialsWarning] = useState<string | null>(null);
  const [sizeGrid, setSizeGrid] = useState<string[]>([]);
  const [lines, setLines] = useState<MaterialLine[]>([]);
  const [form, setForm] = useState<PatternFormData>(emptyForm());

  useEffect(() => { loadFabrics(); }, []);

  useEffect(() => {
    setPdfWarning(null);
    setMaterialsWarning(null);
    if (id) {
      loadRecord();
    } else {
      setRecord(null);
      setExistingPhotos([]);
      setExistingPdfs([]);
      setPhotos([]);
      setPhotoPreviews([]);
      setPdfFiles([]);
      setPdfField(getCachedPdfField());
      setSizeGrid([]);
      setLines([]);
      setForm(emptyForm());
    }
  }, [id]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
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
      const r = await pb.collection('patterns').getOne<Pattern>(id!);
      setRecord(r);
      setExistingPhotos(r.photos || []);
      setExistingPdfs(collectPdfs(r));
      const pdfF = findPdfField(r);
      if (pdfF) { setPdfField(pdfF); cachePdfField(pdfF); }
      const matF = findMaterialsField(r);
      if (matF) cacheMaterialsField(matF);
      setLines(readLines(r));
      setSizeGrid(readSizes(r));
      setForm({
        name: r.name || '',
        description: r.description || '',
        source_url: r.source_url || '',
        tags: parseArr(r.tags),
        difficulty: (r.difficulty as any) || 'medium',
        fabric_consumption: r.fabric_consumption || '',
        sizes: r.sizes || '',
        suitable_fabrics: parseArr(r.suitable_fabrics),
        notes: r.notes || '',
      });
    } catch (err) {
      console.error('Error loading pattern:', err);
      alert('Не удалось загрузить выкройку');
    } finally {
      setLoadingRecord(false);
    }
  };

  const loadFabrics = async () => {
    try {
      const result = await pb.collection('fabrics').getList<Fabric>(1, 200, { sort: 'name' });
      setFabrics(result.items);
    } catch (err) {
      console.error('Error loading fabrics:', err);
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

  const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setPdfFiles(prev => [...prev, ...picked]);
    setPdfWarning(null);
    e.target.value = '';
  };

  const removeExistingPhoto = (name: string) => setExistingPhotos(prev => prev.filter(n => n !== name));
  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
  };
  const removeExistingPdf = (name: string) => setExistingPdfs(prev => prev.filter(n => n !== name));
  const removePdf = (index: number) => setPdfFiles(prev => prev.filter((_, i) => i !== index));

  const toggleFabric = (fabricId: string) => {
    setForm(prev => ({
      ...prev,
      suitable_fabrics: prev.suitable_fabrics.includes(fabricId)
        ? prev.suitable_fabrics.filter(i => i !== fabricId)
        : [...prev.suitable_fabrics, fabricId],
    }));
  };

  const buildFormData = (pdfFieldName: string | null, photoNames: string[] | null): FormData => {
    const fd = new FormData();
    const bomFabricIds = lines.map(l => l.fabric_id).filter(Boolean) as string[];
    const suitable = Array.from(new Set([...form.suitable_fabrics, ...bomFabricIds]));
    Object.entries(form).forEach(([key, value]) => {
      if (key === 'tags') {
        fd.append(key, JSON.stringify(value ?? []));
      } else if (key === 'suitable_fabrics') {
        fd.append(key, JSON.stringify(suitable));
      } else {
        const v = String(value ?? '');
        if (isEdit || v !== '') {
          fd.append(key, /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v} 00:00:00.000Z` : v);
        }
      }
    });
    const matJson = JSON.stringify(lines);
    const matFields = Array.from(new Set([getCachedMaterialsField() || 'materials', ...MATERIALS_FIELD_CANDIDATES]));
    matFields.forEach(f => fd.append(f, matJson));
    const sizeJson = JSON.stringify(sizeGrid);
    SIZE_FIELD_CANDIDATES.forEach(f => fd.append(f, sizeJson));
    if (photoNames) photoNames.forEach(n => fd.append('photos', n));
    else photos.forEach(p => fd.append('photos', p));
    if (pdfFieldName) {
      existingPdfs.forEach(n => fd.append(pdfFieldName, n));
      pdfFiles.forEach(f => fd.append(pdfFieldName, f));
    }
    return fd;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPdfWarning(null);
    setMaterialsWarning(null);

    const expectedPdfs = existingPdfs.length + pdfFiles.length;
    const order: string[] = [];
    [pdfField, getCachedPdfField(), ...PDF_FIELD_CANDIDATES].forEach(f => {
      if (f && !order.includes(f)) order.push(f);
    });
    if (!order.length) order.push('pdf_files');

    let recordId: string | null = isEdit ? id! : null;
    let photoNames: string[] | null = null;
    let saved: any = null;
    let landed = false;
    let saveError: any = null;

    for (const field of order) {
      const fd = buildFormData(field, photoNames);
      try {
        saved = recordId
          ? await pb.collection('patterns').update(recordId, fd)
          : await pb.collection('patterns').create(fd);
        recordId = saved.id;
        photoNames = Array.isArray(saved.photos) ? saved.photos : [];
      } catch (err: any) {
        saveError = err;
        break;
      }
      if (expectedPdfs === 0) { landed = true; cachePdfField(field); setPdfField(field); break; }
      const got = Array.isArray(saved[field]) ? saved[field].length : 0;
      if (got >= expectedPdfs) { landed = true; cachePdfField(field); setPdfField(field); break; }
    }

    if (saveError) {
      console.error('Error saving pattern:', saveError);
      alert('Ошибка при сохранении: ' + JSON.stringify(saveError?.data || saveError?.message || saveError));
      setLoading(false);
      return;
    }

    if (!landed && expectedPdfs > 0) {
      setPdfWarning('Текст и фото сохранены, но PDF не легли ни в одно файловое поле: в коллекции patterns нет файлового поля для PDF (PocketBase молча отбрасывает неизвестные поля).');
      setLoading(false);
      return;
    }

    if (lines.length > 0 && recordId) {
      try {
        const check = await pb.collection('patterns').getOne(recordId);
        const matF = findMaterialsField(check);
        if (matF && parseLines(check[matF]).length > 0) {
          cacheMaterialsField(matF);
        } else {
          setMaterialsWarning('Выкройка сохранена, но спецификация материалов не легла ни в одно поле: в коллекции patterns нет JSON-поля для неё (PocketBase молча отбрасывает неизвестные поля).');
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Materials verification failed:', err);
      }
    }

    setLoading(false);
    navigate(isEdit ? `/patterns/${recordId}` : '/patterns');
  };

  if (loadingRecord) return <div className="text-center py-12">Загрузка...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft size={20} /></button>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Редактировать выкройку' : 'Новая выкройка'}</h1>
      </div>

      {materialsWarning && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 text-sm space-y-2">
          <p className="font-semibold">⚠️ Спецификация материалов не сохранилась</p>
          <p>{materialsWarning}</p>
          <p className="text-xs leading-relaxed">
            Открой админку → Collections → <b>patterns</b> → Fields → <b>New field</b>: имя{' '}
            <code className="px-1 bg-amber-100 rounded">materials</code>, тип <b>JSON</b>, Required выкл → Save.
            Ещё <b>New field</b>: имя <code className="px-1 bg-amber-100 rounded">size_grid</code>, тип <b>JSON</b>, Required выкл → Save.
            Затем вернись сюда и нажми «Сохранить изменения» ещё раз — строки спецификации никуда не делись.
          </p>
        </div>
      )}

      {pdfWarning && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 text-sm space-y-2">
          <p className="font-semibold">⚠️ PDF не сохранились</p>
          <p>{pdfWarning}</p>
          <p className="text-xs leading-relaxed">
            Открой админку → Collections → <b>patterns</b> → Fields → <b>New field</b>: имя{' '}
            <code className="px-1 bg-amber-100 rounded">pdf_files</code>, тип <b>File</b>, включи <b>Multiple</b>,
            Max size <b>50 MB</b>, список MIME оставь пустым → Save. Затем нажми «Сохранить изменения» ещё раз.
          </p>
        </div>
      )}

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

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">📄 PDF файлы</h2>
            <span className="text-xs text-gray-500">{existingPdfs.length + pdfFiles.length} шт.</span>
          </div>
          <div className="space-y-2">
            {existingPdfs.map(name => (
              <div key={name} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <FileText size={20} className="text-red-500" />
                <span className="text-sm text-gray-700 flex-1 truncate">{name}</span>
                <span className="text-[10px] uppercase tracking-wide text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">сохранён</span>
                <button type="button" onClick={() => removeExistingPdf(name)} className="p-1 hover:bg-gray-200 rounded"><X size={16} /></button>
              </div>
            ))}
            {pdfFiles.map((file, index) => (
              <div key={`${file.name}-${index}`} className="flex items-center gap-3 p-3 bg-indigo-50/60 rounded-lg border border-indigo-100">
                <FileText size={20} className="text-red-500" />
                <span className="text-sm text-gray-700 flex-1 truncate">{file.name}</span>
                <span className="text-[10px] uppercase tracking-wide text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full">новый</span>
                <button type="button" onClick={() => removePdf(index)} className="p-1 hover:bg-gray-200 rounded"><X size={16} /></button>
              </div>
            ))}
            <label className="flex items-center gap-3 p-4 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors">
              <Upload size={20} className="text-gray-400" />
              <span className="text-sm text-gray-500">Загрузить PDF файлы</span>
              <input type="file" accept="application/pdf,.pdf" multiple onChange={handlePdfChange} className="hidden" />
            </label>
          </div>
          <p className="text-xs text-gray-500 mt-2">Максимальный размер файла: 50 MB. После сохранения PDF откроется прямо в карточке выкройки.</p>
        </div>

        <MaterialsEditor sizes={sizeGrid} lines={lines} fabrics={fabrics} onSizes={setSizeGrid} onLines={setLines} />

        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Основная информация</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Название *</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">🔗 Ссылка на источник</label>
              <input type="url" value={form.source_url} onChange={e => setForm({ ...form, source_url: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <p className="text-xs text-gray-500 mt-1">Кликабельная ссылка, откроется в новой вкладке</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Сложность</label>
              <select value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value as any })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="easy">Легко</option>
                <option value="medium">Средне</option>
                <option value="hard">Сложно</option>
                <option value="expert">Эксперт</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Размеры (текстом)</label>
              <input type="text" value={form.sizes} onChange={e => setForm({ ...form, sizes: e.target.value })} placeholder="Например: 36-48" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <p className="text-xs text-gray-500 mt-1">Сетка размеров для таблицы материалов задаётся в блоке «Материалы и фурнитура».</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Расход ткани (кратко)</label>
              <input type="text" value={form.fabric_consumption} onChange={e => setForm({ ...form, fabric_consumption: e.target.value })} placeholder="Например: 2.5 м при ширине 140 см" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">🧵 Дополнительные подходящие ткани</h2>
          <p className="text-xs text-gray-500 mb-4">Ткани из строк спецификации добавляются в этот список автоматически при сохранении.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {fabrics.map(fabric => (
              <label key={fabric.id} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${form.suitable_fabrics.includes(fabric.id) ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="checkbox" checked={form.suitable_fabrics.includes(fabric.id)} onChange={() => toggleFabric(fabric.id)} className="w-4 h-4 text-indigo-600 rounded" />
                <span className="text-sm text-gray-700 truncate">{fabric.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Описание</h2>
          <RichTextEditor value={form.description} onChange={html => setForm({ ...form, description: html })} placeholder="Опишите выкройку..." />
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
            {loading ? 'Сохранение...' : isEdit ? 'Сохранить изменения' : 'Создать выкройку'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Отмена</button>
        </div>
      </form>
    </div>
  );
}
