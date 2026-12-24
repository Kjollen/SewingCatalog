import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { getFileURL } from '../lib/pocketbase';

interface PatternViewerProps {
  record: any;
  pdfFiles: string[];
}

export default function PatternViewer({ record, pdfFiles }: PatternViewerProps) {
  const [activeFile, setActiveFile] = useState(0);

  if (!pdfFiles || pdfFiles.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 bg-gray-100 rounded-lg">
        <p className="text-gray-500">Нет PDF файлов</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* File tabs */}
      {pdfFiles.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {pdfFiles.map((file, index) => (
            <button
              key={index}
              onClick={() => setActiveFile(index)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                activeFile === index
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FileText size={14} />
              {file}
            </button>
          ))}
        </div>
      )}

      {/* PDF Viewer */}
      <div className="border border-gray-300 rounded-lg overflow-hidden bg-gray-50">
        <iframe
          src={getFileURL(record, pdfFiles[activeFile])}
          className="w-full h-[600px]"
          title={`PDF: ${pdfFiles[activeFile]}`}
        />
      </div>

      {/* Download button */}
      <a
        href={getFileURL(record, pdfFiles[activeFile])}
        download={pdfFiles[activeFile]}
        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
      >
        <Download size={16} />
        Скачать PDF
      </a>
    </div>
  );
}
