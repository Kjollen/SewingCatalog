export interface Fabric {
  id: string;
  name: string;
  description: string;
  composition: string;
  weight: string;
  width: string;
  color: string;
  texture: string;
  photos: string[];
  tags: string[];
  fabric_type: string; // silk, cotton, knit, synthetic, etc.
  needle_recommendation: string; // e.g., "60-70 тонкая игла"
  stitch_recommendation: string; // e.g., "рекомендуется закрытый шов"
  is_knit: boolean; // пометка для трикотажа
  stretch_needle: string; // для трикотажа: stretch игла
  overlock_settings: string; // настройки коверлока Merrylock 011
  quantity: string; // количество в наличии
  purchase_date: string;
  source: string;
  created: string;
  updated: string;
  price_per_meter: number;
}

export interface FabricFormData {
  name: string;
  description: string;
  composition: string;
  weight: string;
  width: string;
  color: string;
  texture: string;
  tags: string[];
  fabric_type: string;
  needle_recommendation: string;
  stitch_recommendation: string;
  is_knit: boolean;
  stretch_needle: string;
  overlock_settings: string;
  quantity: string;
  purchase_date: string;
  source: string;
  price_per_meter: string;
}
