export interface Product {
  timestamp: string;
  producto: string;
  categoria: string;
  cantidad: number;
  unidad: string;
  caducidad: string;
  precio: number;
  barcode: string;
  notas: string;
  foto: string;
}

export interface InventoryFormData {
  producto: string;
  categoria: string;
  cantidad: number;
  unidad: string;
  caducidad: string;
  precio: number;
  barcode: string;
  notas: string;
  foto?: string;
}
