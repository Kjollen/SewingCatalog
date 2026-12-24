import { useState } from 'react';
import { ZoomIn, X } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { getFileURL } from '../lib/pocketbase';

interface PhotoGalleryProps {
  record: any;
  photos: string[];
}

export default function PhotoGallery({ record, photos }: PhotoGalleryProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  if (!photos || photos.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-100 rounded-lg">
        <p className="text-gray-500">Нет фотографий</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {photos.map((photo, index) => (
          <div
            key={index}
            className="relative group aspect-square rounded-lg overflow-hidden bg-gray-100 cursor-pointer"
            onClick={() => setSelectedPhoto(photo)}
          >
            <img
              src={getFileURL(record, photo, '200x200')}
              alt={`Фото ${index + 1}`}
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
              <ZoomIn className="text-white opacity-0 group-hover:opacity-100 transition-opacity" size={24} />
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            onClick={() => setSelectedPhoto(null)}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-50"
          >
            <X size={32} />
          </button>
          <div onClick={e => e.stopPropagation()} className="max-w-full max-h-full">
            <TransformWrapper
              initialScale={1}
              minScale={0.5}
              maxScale={5}
            >
              {({ resetTransform }) => (
                <>
                  <div className="absolute top-4 left-4 z-50 flex gap-2">
                    <button
                      onClick={() => resetTransform()}
                      className="px-3 py-1 bg-white/20 text-white rounded hover:bg-white/30 text-sm"
                    >
                      Сбросить
                    </button>
                  </div>
                  <TransformComponent>
                    <img
                      src={getFileURL(record, selectedPhoto)}
                      alt="Увеличенное фото"
                      className="max-w-full max-h-[90vh] object-contain"
                    />
                  </TransformComponent>
                </>
              )}
            </TransformWrapper>
          </div>
        </div>
      )}
    </>
  );
}
