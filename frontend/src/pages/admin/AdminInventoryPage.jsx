import { useState, useEffect } from 'react';
import { inventoryAPI } from '../../services/api';
import { formatMonth, currentMonthYear, MONTHS, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './AdminInventory.css';

// ── Category definitions ─────────────────────────────────────────────────────
const CATEGORIES = [
  {
    key: 'essential',
    label: 'Essential Commodities',
    icon: '🌾',
    color: '#f59e0b',
    bg: '#fef3c7',
    border: '#f59e0b',
    desc: 'Core staple food items distributed every month',
    items: [
      { name: 'Rice',  icon: '🌾', unit: 'kg',      defaultPrice: 5  },
      { name: 'Wheat', icon: '🌿', unit: 'kg',      defaultPrice: 4  },
      { name: 'Salt',  icon: '🧂', unit: 'kg',      defaultPrice: 2  },
      { name: 'Sugar', icon: '🍬', unit: 'kg',      defaultPrice: 6  },
    ]
  },
  {
    key: 'additional',
    label: 'Additional Essential',
    icon: '🫘',
    color: '#8b5cf6',
    bg: '#f5f3ff',
    border: '#8b5cf6',
    desc: 'Supplementary food items for nutritional balance',
    items: [
      { name: 'Toor Dal',       icon: '🫘', unit: 'kg',     defaultPrice: 12 },
      { name: 'Urad Dal',       icon: '🫘', unit: 'kg',     defaultPrice: 10 },
      { name: 'Cooking Oil',    icon: '🫙', unit: 'litre',  defaultPrice: 15 },
      { name: 'Broken Peanuts', icon: '🥜', unit: 'kg',     defaultPrice: 8  },
      { name: 'Chickpeas',      icon: '🫘', unit: 'kg',     defaultPrice: 9  },
      { name: 'Black Peas',     icon: '🫘', unit: 'kg',     defaultPrice: 7  },
    ]
  },
  {
    key: 'nonfood',
    label: 'Non-Food Essential',
    icon: '🧴',
    color: '#0284c7',
    bg: '#e0f2fe',
    border: '#0284c7',
    desc: 'Essential non-food household items',
    items: [
      { name: 'Kerosene',        icon: '⚗',  unit: 'litre',  defaultPrice: 10 },
      { name: 'Soap',            icon: '🧼', unit: 'units',  defaultPrice: 5  },
      { name: 'Washing Powder',  icon: '🧴', unit: 'kg',     defaultPrice: 8  },
      { name: 'Toothpaste',      icon: '🪥', unit: 'units',  defaultPrice: 6  },
      { name: 'Matchbox',        icon: '🔥', unit: 'packets',defaultPrice: 2  },
      { name: 'Candles',         icon: '🕯',  unit: 'packets',defaultPrice: 3  },
    ]
  }
];

// ── Step 1: Category Picker ──────────────────────────────────────────────────
function CategoryPicker({ onSelect, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal inv-category-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Add Inventory</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              Select a category to see available items
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="inv-category-grid">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              className="inv-category-card"
              style={{ '--cat-color': cat.color, '--cat-bg': cat.bg, '--cat-border': cat.border }}
              onClick={() => onSelect(cat)}
            >
              <div className="inv-cat-icon" style={{ background: cat.bg }}>{cat.icon}</div>
              <div className="inv-cat-label">{cat.label}</div>
              <div className="inv-cat-desc">{cat.desc}</div>
              <div className="inv-cat-count">{cat.items.length} items →</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Step 2: Item Picker ──────────────────────────────────────────────────────
function ItemPicker({ category, onSelect, onBack, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal inv-item-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="btn btn-ghost btn-sm" onClick={onBack}>← Back</button>
            <div>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{category.icon}</span> {category.label}
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                {category.desc}
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="inv-item-grid">
          {category.items.map(item => (
            <button
              key={item.name}
              className="inv-item-card"
              style={{ '--cat-color': category.color, '--cat-bg': category.bg }}
              onClick={() => onSelect(item, category)}
            >
              <div className="inv-item-icon" style={{ background: category.bg }}>{item.icon}</div>
              <div className="inv-item-name">{item.name}</div>
              <div className="inv-item-meta">{item.unit} · ₹{item.defaultPrice} default</div>
              <div className="inv-item-add">+ Add →</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Step 3: Item Form ────────────────────────────────────────────────────────
function ItemForm({ item, category, existingItem, onClose, onSaved }) {
  const now = currentMonthYear();
  const [form, setForm] = useState(
    existingItem
      ? {
          itemName:      existingItem.itemName,
          totalQuantity: existingItem.totalQuantity,
          unit:          existingItem.unit,
          description:   existingItem.description || '',
          month:         existingItem.month,
          year:          existingItem.year,
          pricePerUnit:  existingItem.pricePerUnit || 0,
        }
      : {
          itemName:      item?.name || '',
          totalQuantity: '',
          unit:          item?.unit || 'kg',
          description:   '',
          month:         now.month,
          year:          now.year,
          pricePerUnit:  item?.defaultPrice || 0,
        }
  );
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({
      ...f,
      [name]: ['totalQuantity','month','year','pricePerUnit'].includes(name)
        ? Number(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.totalQuantity || form.totalQuantity < 1) {
      toast.error('Quantity must be at least 1.');
      return;
    }
    setLoading(true);
    try {
      const { data } = existingItem
        ? await inventoryAPI.update(existingItem._id, {
            totalQuantity: form.totalQuantity,
            itemName:      form.itemName,
            unit:          form.unit,
            description:   form.description,
            pricePerUnit:  form.pricePerUnit,
          })
        : await inventoryAPI.create(form);
      toast.success(existingItem ? 'Inventory updated.' : `${form.itemName} added to inventory!`);
      onSaved(data.data.item);
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  const catColor  = category?.color || 'var(--navy-500)';
  const catBg     = category?.bg    || 'var(--surface-2)';
  const itemIcon  = item?.icon      || '📦';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10,
              background: catBg, display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 22, flexShrink: 0,
              border: `2px solid ${catColor}33`
            }}>
              {itemIcon}
            </div>
            <div>
              <h2>{existingItem ? 'Edit inventory' : `Add ${form.itemName}`}</h2>
              {category && (
                <p style={{ fontSize: 12, color: catColor, fontWeight: 600, marginTop: 2 }}>
                  {category.icon} {category.label}
                </p>
              )}
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Item name</label>
              <input className="form-input" name="itemName" value={form.itemName}
                onChange={handleChange} required />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Total quantity</label>
                <input className="form-input" type="number" name="totalQuantity"
                  value={form.totalQuantity} onChange={handleChange} min={1} required
                  placeholder="e.g. 500" />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <select className="form-input" name="unit" value={form.unit} onChange={handleChange}>
                  {['kg','g','litre','ml','units','packets'].map(u =>
                    <option key={u} value={u}>{u}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Price per household (₹)
                <span style={{
                  fontSize: 11, color: 'var(--emerald)',
                  background: 'var(--emerald-light)',
                  border: '1px solid rgba(15,138,95,0.2)',
                  padding: '2px 8px', borderRadius: 10, marginLeft: 8
                }}>
                  Shown to beneficiary
                </span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 12, top: '50%',
                  transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 15
                }}>₹</span>
                <input className="form-input" type="number" name="pricePerUnit"
                  value={form.pricePerUnit} onChange={handleChange}
                  min={0} step="0.01" style={{ paddingLeft: 28 }} />
              </div>
            </div>

            {!existingItem && (
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Month</label>
                  <select className="form-input" name="month" value={form.month} onChange={handleChange}>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input className="form-input" type="number" name="year"
                    value={form.year} onChange={handleChange} min={2024} max={2030} />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Description (optional)</label>
              <input className="form-input" name="description" value={form.description}
                onChange={handleChange} placeholder="Extra notes about this stock…" />
            </div>

            {existingItem && existingItem.allocatedQuantity > 0 && (
              <div className="inv-warning">
                ⚠ {existingItem.allocatedQuantity} {existingItem.unit} already allocated.
                New quantity must be ≥ {existingItem.allocatedQuantity}.
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{ background: catColor, borderColor: catColor }}>
              {loading
                ? <><span className="spinner" />Saving…</>
                : existingItem ? 'Save changes' : `Add ${form.itemName}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function AdminInventoryPage() {
  const [items,     setItems]    = useState([]);
  const [loading,   setLoading]  = useState(true);
  const [deleting,  setDeleting] = useState(null);

  // modal flow: null | 'category' | 'items' | 'form'
  const [modalStep, setModalStep] = useState(null);
  const [selCategory, setSelCategory] = useState(null);
  const [selItem,     setSelItem]     = useState(null);
  const [editItem,    setEditItem]    = useState(null); // existing inventory item

  useEffect(() => {
    inventoryAPI.getAll()
      .then(({ data }) => setItems(data.data.items))
      .catch(() => toast.error('Failed to load inventory.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaved = (savedItem) => {
    setItems(prev => {
      const exists = prev.find(i => i._id === savedItem._id);
      return exists
        ? prev.map(i => i._id === savedItem._id ? savedItem : i)
        : [savedItem, ...prev];
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this inventory entry?')) return;
    setDeleting(id);
    try {
      await inventoryAPI.delete(id);
      setItems(prev => prev.filter(i => i._id !== id));
      toast.success('Inventory deleted.');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setDeleting(null);
    }
  };

  const openEdit = (item) => {
    // Find category for the item
    const cat = CATEGORIES.find(c =>
      c.items.some(ci => ci.name.toLowerCase() === item.itemName.toLowerCase())
    ) || CATEGORIES[0];
    const catItem = cat.items.find(ci =>
      ci.name.toLowerCase() === item.itemName.toLowerCase()
    ) || cat.items[0];
    setSelCategory(cat);
    setSelItem(catItem);
    setEditItem(item);
    setModalStep('form');
  };

  const closeAll = () => {
    setModalStep(null);
    setSelCategory(null);
    setSelItem(null);
    setEditItem(null);
  };

  // Group items by category for display
  const getCategoryForItem = (itemName) => {
    for (const cat of CATEGORIES) {
      if (cat.items.some(ci => ci.name.toLowerCase() === itemName.toLowerCase())) {
        return cat;
      }
    }
    return null;
  };

  return (
    <div className="page fade-in">
      <div className="page-header" style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
        <div>
          <h1>Inventory</h1>
          <p>Configure monthly ration stock and pricing</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalStep('category')}>
          + Add inventory
        </button>
      </div>

      {/* Category legend */}
      <div className="inv-legend">
        {CATEGORIES.map(cat => (
          <div key={cat.key} className="inv-legend-item"
            style={{ '--cat-color': cat.color, '--cat-bg': cat.bg }}>
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:120 }} />)}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <h3>No inventory configured</h3>
          <p>Click "+ Add inventory" to add stock for the current month.</p>
          <button className="btn btn-primary" onClick={() => setModalStep('category')}>
            + Add inventory
          </button>
        </div>
      ) : (
        <div className="inv-grid">
          {items.map(item => {
            const pct      = item.totalQuantity > 0
              ? (item.allocatedQuantity / item.totalQuantity) * 100 : 0;
            const barColor = pct > 90 ? 'var(--rose)' : pct > 70 ? 'var(--amber)' : 'var(--emerald)';
            const cat      = getCategoryForItem(item.itemName);
            const catItem  = cat?.items.find(ci =>
              ci.name.toLowerCase() === item.itemName.toLowerCase()
            );

            return (
              <div key={item._id} className="inv-card card fade-in">
                <div className="inv-card-head">
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    {cat && (
                      <div style={{
                        width:42, height:42, borderRadius:10,
                        background: cat.bg, display:'flex', alignItems:'center',
                        justifyContent:'center', fontSize:22, flexShrink:0,
                        border: `2px solid ${cat.color}33`
                      }}>
                        {catItem?.icon || cat.icon}
                      </div>
                    )}
                    <div>
                      <div className="inv-item-name">{item.itemName}</div>
                      <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:3 }}>
                        <div className="inv-item-period">{formatMonth(item.month, item.year)}</div>
                        {cat && (
                          <span style={{
                            fontSize:10, fontWeight:600, padding:'1px 7px',
                            borderRadius:10, background: cat.bg, color: cat.color,
                            border: `1px solid ${cat.color}33`
                          }}>
                            {cat.label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                    {item.pricePerUnit > 0 && (
                      <div className="inv-price-badge">₹{item.pricePerUnit} / {item.unit}</div>
                    )}
                    <div className="inv-actions">
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>
                        Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(item._id)}
                        disabled={deleting === item._id || item.allocatedQuantity > 0}
                        title={item.allocatedQuantity > 0 ? 'Cannot delete — has allocations' : ''}
                      >
                        {deleting === item._id ? <span className="spinner" /> : 'Delete'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="inv-stats">
                  <div className="inv-stat">
                    <span className="inv-stat-label">Total</span>
                    <span className="inv-stat-value">{item.totalQuantity} {item.unit}</span>
                  </div>
                  <div className="inv-stat">
                    <span className="inv-stat-label">Allocated</span>
                    <span className="inv-stat-value" style={{ color:'var(--amber)' }}>
                      {item.allocatedQuantity} {item.unit}
                    </span>
                  </div>
                  <div className="inv-stat">
                    <span className="inv-stat-label">Available</span>
                    <span className="inv-stat-value" style={{ color:'var(--emerald)' }}>
                      {item.availableQuantity} {item.unit}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="inv-bar-label">
                    <span>Allocation</span><span>{Math.round(pct)}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width:`${pct}%`, background: barColor }} />
                  </div>
                </div>

                {item.description && (
                  <div className="inv-description">{item.description}</div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Modal flow ── */}
      {modalStep === 'category' && (
        <CategoryPicker
          onSelect={(cat) => { setSelCategory(cat); setModalStep('items'); }}
          onClose={closeAll}
        />
      )}

      {modalStep === 'items' && selCategory && (
        <ItemPicker
          category={selCategory}
          onSelect={(item, cat) => { setSelItem(item); setSelCategory(cat); setModalStep('form'); }}
          onBack={() => setModalStep('category')}
          onClose={closeAll}
        />
      )}

      {modalStep === 'form' && (
        <ItemForm
          item={selItem}
          category={selCategory}
          existingItem={editItem}
          onClose={closeAll}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
