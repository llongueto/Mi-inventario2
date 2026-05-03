import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, 
  PlusCircle, 
  Search, 
  RefreshCcw, 
  AlertTriangle, 
  Camera, 
  ChevronRight, 
  Filter, 
  DollarSign, 
  Calendar,
  X,
  Loader2,
  Barcode,
  Pencil,
  Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, InventoryFormData } from './types';
import { BarcodeScanner } from './components/BarcodeScanner';

// ====== URL DE GOOGLE APPS SCRIPT ======
const API_URL = "https://script.google.com/macros/s/AKfycbwsQ3RtdMGUN14TgVS5Ua2JBL4MOpLWzabz4PnI4AOk9QTAvP_lx5xt250xoZqc64q2uA/exec";
// =======================================

const CATEGORIES = [
  "Fruites i Verdures",
  "Lactis i Ous",
  "Conserves i Pots",
  "Cereals, Llavors i Llegums",
  "Cafès, Tes i Infusions",
  "Galetes i Esmorzars",
  "Farines i Llevats",
  "Pastes i Arrossos",
  "Cremes, Mels i Untables",
  "Olis, Vinagres i Condiments",
  "Begudes",
  "Neteja i Cosmètica",
  "Altres"
];

const UNITS = [
  "kg", "g", "l", "ml", "unitats", "dotzenes", "caixes", "ampolles", "llaunes"
];

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; title: string } | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<(Product & { originalTimestamp: string; originalProducto: string }) | null>(null);

  // Form State
  const [form, setForm] = useState<InventoryFormData>({
    producto: '',
    categoria: '',
    cantidad: 0,
    unidad: '',
    caducidad: '',
    precio: 0,
    barcode: '',
    notas: ''
  });

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}?action=getInventory`);
      const data = await response.json();
      
      const mappedProducts: Product[] = data.map((row: any[]) => {
        const isOldFormat = row.length <= 8;
        let precio = 0;
        let barcode = '';
        let notas = '';
        let foto = '';

        if (isOldFormat) {
          notas = row[6] || '';
          foto = row[7] || '';
        } else {
          notas = row[6] || '';
          foto = row[7] || '';
          precio = parseFloat(row[8]) || 0;
          barcode = row[9] || '';
          
          if (typeof barcode === 'string' && (barcode.includes('http') || barcode === 'Sin foto')) {
             foto = barcode;
             barcode = row[7] || '';
             precio = parseFloat(row[6]) || 0;
             notas = row[8] || '';
          }
        }

        return {
          timestamp: row[0],
          producto: row[1],
          categoria: row[2],
          cantidad: row[3],
          unidad: row[4],
          caducidad: row[5],
          precio: precio,
          barcode: barcode,
          notas: notas,
          foto: foto
        };
      });
      
      setProducts(mappedProducts);
    } catch (error) {
      console.error('Error loading inventory:', error);
      setStatus({ type: 'error', message: 'No s\'ha pogut carregar l\'inventari.' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: name === 'cantidad' || name === 'precio' ? parseFloat(value) || 0 : value
    }));
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!editingProduct) return;
    const { name, value } = e.target;
    setEditingProduct(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        [name]: name === 'cantidad' || name === 'precio' ? parseFloat(value) || 0 : value
      };
    });
  };

  const handleBarcodeScan = (code: string) => {
    if (editingProduct) {
      setEditingProduct(prev => prev ? { ...prev, barcode: code } : prev);
    } else {
      setForm(prev => ({ ...prev, barcode: code }));
    }
    setStatus({ type: 'info', message: `Codi escanejat: ${code}` });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm(prev => ({ ...prev, foto: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditingProduct(prev => prev ? { ...prev, foto: reader.result as string } : prev);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);

    const payload = {
      action: 'add',
      ...form
    };

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const result = await response.text();

      if (result.includes("Éxito") || result.includes("OK")) {
        setStatus({ type: 'success', message: `"${form.producto}" ha sigut registrat correctament.` });
        setForm({
          producto: '',
          categoria: '',
          cantidad: 0,
          unidad: '',
          caducidad: '',
          precio: 0,
          barcode: '',
          notas: ''
        });
        fetchInventory();
      } else {
        setStatus({ type: 'error', message: `Error del servidor: ${result}` });
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Error de connexió.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    
    setSubmitting(true);
    setStatus(null);

    const payload = {
      action: 'update',
      originalTimestamp: editingProduct.originalTimestamp,
      originalProducto: editingProduct.originalProducto,
      producto: editingProduct.producto,
      categoria: editingProduct.categoria,
      cantidad: editingProduct.cantidad,
      unidad: editingProduct.unidad,
      caducidad: editingProduct.caducidad,
      precio: editingProduct.precio,
      barcode: editingProduct.barcode,
      notas: editingProduct.notas,
      foto: editingProduct.foto
    };

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const result = await response.text();

      if (result.includes("Éxito") || result.includes("OK")) {
        setStatus({ type: 'success', message: `El producte "${editingProduct.producto}" s'ha actualitzat correctament.` });
        setEditingProduct(null);
        fetchInventory();
      } else {
        setStatus({ type: 'error', message: `Error en actualitzar: ${result}` });
      }
    } catch (error) {
      setStatus({ type: 'error', message: 'Error de connexió en actualitzar.' });
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (product: Product) => {
    let caducidadRaw = product.caducidad;
    if (caducidadRaw && caducidadRaw.includes('/')) {
        const parts = caducidadRaw.split('/');
        if(parts.length === 3) {
            caducidadRaw = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
    } else if (caducidadRaw === 'N/A') {
        caducidadRaw = '';
    }

    setEditingProduct({
      ...product,
      caducidad: caducidadRaw,
      originalTimestamp: product.timestamp,
      originalProducto: product.producto
    });
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = 
        p.producto.toLowerCase().includes(search.toLowerCase()) || 
        p.barcode.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !filterCategory || p.categoria === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, filterCategory]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return {
      total: products.length,
      expiring: products.filter(p => {
        if (!p.caducidad || p.caducidad === 'N/A') return false;
        let expiryDate;
        if (p.caducidad.includes('/')) {
          const [d, m, y] = p.caducidad.split('/');
          expiryDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        } else {
          expiryDate = new Date(p.caducidad);
        }
        const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays >= 0 && diffDays <= 7;
      }).length,
      totalValue: products.reduce((acc, p) => acc + ((p.precio || 0) * (p.cantidad || 0)), 0)
    };
  }, [products]);

  const getThumbnailUrl = (photoUrl: string) => {
    if (!photoUrl || photoUrl === 'Sin foto' || photoUrl === '') return null;
    let fileId = '';
    const matches = [
      photoUrl.match(/id=([a-zA-Z0-9_-]+)/),
      photoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/),
      photoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
    ];
    
    for (const match of matches) {
      if (match && match[1]) {
        fileId = match[1];
        break;
      }
    }
    
    return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w200` : photoUrl;
  };

  const getFullSizeUrl = (photoUrl: string) => {
    if (!photoUrl || photoUrl === 'Sin foto' || photoUrl === '') return null;
    let fileId = '';
    const matches = [
      photoUrl.match(/id=([a-zA-Z0-9_-]+)/),
      photoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/),
      photoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
    ];
    
    for (const match of matches) {
      if (match && match[1]) {
        fileId = match[1];
        break;
      }
    }
    return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w800` : photoUrl;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-3 md:p-8 font-sans text-slate-900 pb-20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        
        {/* Left Column: Form */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-6 md:p-8 border border-slate-100">
            <header className="mb-6 md:mb-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-indigo-600 rounded-xl text-white">
                  <Package className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight">Inventory Pro</h1>
              </div>
              <p className="text-slate-500 text-sm">Gestiona el teu estoc de forma eficient.</p>
            </header>

            <AnimatePresence>
              {status && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`p-4 rounded-xl mb-6 text-sm flex items-start gap-3 ${
                    status.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 
                    status.type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {status.type === 'success' ? <PlusCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  </div>
                  <div className="flex-1">{status.message}</div>
                  <button onClick={() => setStatus(null)} className="opacity-50 hover:opacity-100 p-0.5">
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Nom del Producte</label>
                <input
                  required
                  name="producto"
                  value={form.producto}
                  onChange={handleInputChange}
                  placeholder="ex: Pomes Fuji"
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Categoria</label>
                <select
                  required
                  name="categoria"
                  value={form.categoria}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer"
                >
                  <option value="">Selecciona...</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Codi de Barres</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      name="barcode"
                      value={form.barcode}
                      onChange={handleInputChange}
                      placeholder="Escanegi o escrigui..."
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-all active:scale-95 shrink-0"
                  >
                    <div className="relative">
                      <Camera className="w-5 h-5" />
                      <div className="absolute -top-1 -right-1 w-2 h-2 bg-indigo-600 rounded-full border-2 border-indigo-50" />
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Quantitat</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    name="cantidad"
                    value={form.cantidad || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Unitat</label>
                  <select
                    required
                    name="unidad"
                    value={form.unidad}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Unitat...</option>
                    {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Preu (€)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      required
                      type="number"
                      step="0.01"
                      name="precio"
                      value={form.precio || ''}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Caducitat</label>
                  <input
                    type="date"
                    name="caducidad"
                    value={form.caducidad}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Notes</label>
                <textarea
                  name="notas"
                  value={form.notas}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all resize-none text-sm"
                  placeholder="Informació addicional..."
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center justify-center gap-2 w-full px-4 py-4 bg-indigo-50 text-indigo-600 rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100 transition-all cursor-pointer">
                  <Camera className="w-5 h-5" />
                  <span className="font-semibold shrink-0">{form.foto ? 'Foto a punt! 📷' : 'Puja la foto'}</span>
                  <input type="file" onChange={handleFileChange} className="hidden" accept="image/*" capture="environment" />
                </label>
              </div>

              <button
                disabled={submitting}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2 px-4"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <ChevronRight className="w-5 h-5" />}
                <span className="shrink-0">{submitting ? 'Registrant...' : 'Registrar Producte'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Inventory */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Total Productes</p>
              <p className="text-3xl font-black text-slate-900">{stats.total}</p>
            </div>
            <div className="bg-rose-50 p-6 rounded-3xl border border-rose-100 border-opacity-50 shadow-sm">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3" />
                A punt de caducar
              </p>
              <p className="text-3xl font-black text-rose-600">{stats.expiring}</p>
            </div>
            <div className="bg-indigo-600 p-6 rounded-3xl shadow-lg shadow-indigo-200">
              <p className="text-xs font-semibold text-indigo-100 uppercase tracking-wider mb-1">Valor Total Estoc</p>
              <p className="text-3xl font-black text-white">{stats.totalValue.toLocaleString('ca-ES', { style: 'currency', currency: 'EUR' })}</p>
            </div>
          </div>

          {/* Main List Container */}
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-50 bg-slate-50/50 flex flex-col xl:flex-row gap-4 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Cerca per nom o codi..."
                  className="w-full pl-11 pr-4 py-3 bg-white border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>
              <div className="flex gap-2 w-full xl:w-auto">
                <div className="relative flex-1 xl:w-64">
                  <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <select
                    value={filterCategory}
                    onChange={e => setFilterCategory(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-white border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                  >
                    <option value="">Totes les categories</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <button
                  onClick={fetchInventory}
                  disabled={loading}
                  className="p-3 bg-white rounded-2xl hover:bg-slate-100 transition-all text-slate-600 disabled:opacity-50 shadow-sm border border-slate-200"
                >
                  <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-50">
                    <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Producte</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Quantitat</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Preu/Total</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Caducitat</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Accions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center gap-3 text-slate-400">
                          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                          <span className="font-medium">Carregant inventari...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center text-slate-400 font-medium">
                        No s'han trobat productes.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p, i) => (
                      <motion.tr
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        key={i}
                        className="hover:bg-indigo-50/30 transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <p className="font-bold text-slate-900 transition-colors">{p.producto}</p>
                            <div className="flex flex-wrap gap-2 mt-1">
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                                {p.categoria}
                              </span>
                              {p.barcode && (
                                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                  <Barcode className="w-2.5 h-2.5" />
                                  {p.barcode}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-indigo-600 text-lg leading-none">{p.cantidad}</span>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold mt-1">{p.unidad}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <p className="text-sm font-semibold text-slate-900">{(p.precio || 0).toLocaleString('ca-ES', { style: 'currency', currency: 'EUR' })}/u</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Total: {((p.precio || 0) * (p.cantidad || 0)).toLocaleString('ca-ES', { style: 'currency', currency: 'EUR' })}</p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {p.caducidad && p.caducidad !== 'N/A' ? (
                            <div className="flex flex-col items-center">
                              <div className="flex items-center gap-1 text-slate-300 mb-0.5">
                                <Calendar className="w-2.5 h-2.5" />
                                <span className="text-[10px] font-bold uppercase">Caducitat</span>
                              </div>
                              <span className="text-xs font-bold text-slate-600">{p.caducidad}</span>
                            </div>
                          ) : (
                            <span className="text-slate-300 text-sm">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {p.foto && p.foto !== 'Sin foto' ? (
                              <button
                                onClick={() => setSelectedPhoto({ url: p.foto, title: p.producto })}
                                className="relative inline-block hover:scale-110 transition-transform overflow-hidden rounded-xl shadow-sm w-10 h-10 border border-slate-200 shrink-0 bg-slate-100"
                                title="Veure foto"
                              >
                                <img
                                  src={getThumbnailUrl(p.foto) || p.foto}
                                  alt={p.producto}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="w-10 h-10 bg-slate-50 flex items-center justify-center rounded-xl border border-slate-100 border-dashed shrink-0" title="Sense foto">
                                <Camera className="w-4 h-4 text-slate-300" />
                              </div>
                            )}
                            <button
                              onClick={() => startEdit(p)}
                              className="w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center rounded-xl transition-colors shrink-0"
                              title="Editar"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Editing Modal */}
      <AnimatePresence>
        {editingProduct && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingProduct(null)}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="p-4 md:p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-md z-10">
                <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-indigo-600" />
                  Editar Producte
                </h3>
                <button
                  onClick={() => setEditingProduct(null)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-4 md:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Nom del Producte</label>
                  <input
                    required
                    name="producto"
                    value={editingProduct.producto}
                    onChange={handleEditInputChange}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Quantitat</label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      name="cantidad"
                      value={editingProduct.cantidad}
                      onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Unitat</label>
                    <select
                      required
                      name="unidad"
                      value={editingProduct.unidad}
                      onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                    >
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Preu (€/u)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        required
                        type="number"
                        step="0.01"
                        name="precio"
                        value={editingProduct.precio || 0}
                        onChange={handleEditInputChange}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Categoria</label>
                    <select
                      required
                      name="categoria"
                      value={editingProduct.categoria}
                      onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm appearance-none cursor-pointer"
                    >
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Codi Barres</label>
                    <div className="flex gap-2">
                       <input
                        name="barcode"
                        value={editingProduct.barcode || ''}
                        onChange={handleEditInputChange}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-mono"
                      />
                       <button
                        type="button"
                        onClick={() => setIsScannerOpen(true)}
                        className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 border border-indigo-100 transition-all shrink-0"
                       >
                         <Camera className="w-5 h-5" />
                       </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Caducitat</label>
                    <input
                      type="date"
                      name="caducidad"
                      value={editingProduct.caducidad}
                      onChange={handleEditInputChange}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Notes</label>
                  <textarea
                    name="notas"
                    value={editingProduct.notas || ''}
                    onChange={handleEditInputChange}
                    rows={2}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all resize-none text-sm"
                  />
                </div>

                <div className="pt-2">
                  <label className="flex flex-col items-center justify-center gap-2 w-full px-4 py-6 bg-slate-50 text-slate-600 rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all cursor-pointer">
                    <Camera className="w-6 h-6" />
                    <span className="font-semibold text-sm">Actualitzar Foto (Opcional)</span>
                    <input type="file" onChange={handleEditFileChange} className="hidden" accept="image/*" capture="environment" />
                  </label>
                  {editingProduct.foto && editingProduct.foto !== 'Sin foto' && !editingProduct.foto.startsWith('data:image') && (
                     <p className="text-xs text-center text-slate-400 mt-2">S'utilitzarà la foto actual si no en puges una nova.</p>
                  )}
                  {editingProduct.foto && editingProduct.foto.startsWith('data:image') && (
                     <p className="text-xs text-center text-emerald-600 font-medium mt-2">Nova foto seleccionada ✓</p>
                  )}
                </div>

                <div className="pt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Cancel·lar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Guardar Canvis
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPhoto(null)}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full"
            >
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white/90 backdrop-blur-md sticky top-0 z-10 font-sans">
                <h3 className="font-bold text-slate-900">{selectedPhoto.title}</h3>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="p-1 px-3 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 bg-white flex justify-center">
                <img
                  src={getFullSizeUrl(selectedPhoto.url) || selectedPhoto.url}
                  alt={selectedPhoto.title}
                  className="max-w-full h-auto rounded-xl shadow-inner min-h-[300px] object-contain bg-slate-50"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (target.src !== selectedPhoto.url) target.src = selectedPhoto.url;
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Barcode Scanner Modal */}
      <AnimatePresence>
        {isScannerOpen && (
          <BarcodeScanner 
            onScan={handleBarcodeScan}
            onClose={() => setIsScannerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
