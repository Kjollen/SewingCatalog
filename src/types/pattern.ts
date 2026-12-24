import type { Fabric } from './fabric';
import type { Project } from './project';

export interface Pattern {
  id: string;
  name: string;
  description: string;
  source_url: string; // кликабельная ссылка на источник
  pdf_files: string[]; // multiple PDF файлы
  photos: string[]; // фото выкройки
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  fabric_consumption: string; // расход ткани
  sizes: string; // размеры (например, "36-48")
  suitable_fabrics: string[]; // IDs тканей, для которых подходит
  projects: string[]; // IDs проектов, сшитых по этой выкройке
  notes: string;
  created: string;
  updated: string;
  expand?: {
    suitable_fabrics?: Fabric[];
    projects?: Project[];
  };
}

export interface PatternFormData {
  name: string;
  description: string;
  source_url: string;
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  fabric_consumption: string;
  sizes: string;
  suitable_fabrics: string[];
  notes: string;
}
