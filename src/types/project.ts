import type { Fabric } from './fabric';
import type { Pattern } from './pattern';

export interface Project {
  id: string;
  name: string;
  description: string;
  photos: string[];
  tags: string[];
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
  fabrics: string[]; // IDs связанных тканей
  pattern: string | null; // ID связанной выкройки
  machine_settings: string; // пресеты NECCHI 1300
  stitch_length: string;
  presser_foot_pressure: string;
  start_date: string;
  end_date: string;
  notes: string;
  created: string;
  updated: string;
  expand?: {
    fabrics?: Fabric[];
    pattern?: Pattern;
  };
}

export interface ProjectFormData {
  name: string;
  description: string;
  tags: string[];
  status: 'planned' | 'in_progress' | 'completed' | 'on_hold';
  fabrics: string[];
  pattern: string | null;
  machine_settings: string;
  stitch_length: string;
  presser_foot_pressure: string;
  start_date: string;
  end_date: string;
  notes: string;
}
