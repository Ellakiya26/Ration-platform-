import { useState, useEffect, useRef } from 'react';
import { inventoryAPI } from '../../services/api';
import api from '../../services/api';
import { formatMonth, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './OfficerComplaintPage.css';

const REASONS = [
  'Flood damage',
  'Fire damage',
  'Pest infestation',
  'Natural disaster',
  'Storage facility damage',
  'Transportation accident',
  'Spoilage due to weather',
  'Water damage',
  'Earthquake damage',
  'Cyclone/Storm damage',
  'Other',
];

const STATUS_META = {
  'Pending':        { bg:'var(--amber-light)',  color:'var(--amber)',   icon:'⏳', label:'Pending'        },
  'Under Analysis': { bg:'var(--sky-light)',    color:'var(--sky)',     icon:'🔍', label:'Under Analysis' },
  'Approved':       { bg:'var(--emerald-light)',color:'var(--emerald)', icon:'✅', label:'Approved'       },
  'Rejected':       { bg:'var(--rose-light)',   color:'var(--rose)',    icon:'❌', label:'Rejected'       },
};

// ── Single complaint card ────────────────────────────────────────────────────
function ComplaintCard({ complaint }) {
  const [open, setOpen] = useState(false);
  const [imgZoom, setImgZoom] = useState(null);
  const s    = STATUS_META[complaint.status] || STATUS_META['Pending'];
  const pct  = complaint.originalQuantity > 0
    ? Math.round((complaint.lossQuantity / complaint.originalQuantity) * 100) : 0;
  const date = new Date(complaint.incidentDate).toLocaleDateString('en-IN',
    { day:'numeric', month:'long', year:'numeric' });

  return (
    <>
      <div className="cp-card card fade-in">
        {/* Header — always visible */}
        <div className="cp-card-head" onClick={() => setOpen(o => !o)}>
          <div className="cp-card-left">
            <div className="cp-card-icon">⚠</div>
            <div>
              <div className="cp-card-title">{complaint.productName}</div>
              <div className="cp-card-sub">
                {date} · {complaint.incidentTime} &nbsp;·&nbsp;
                Loss: <span style={{ color:'var(--rose)', fontWeight:700 }}>
                  {complaint.lossQuantity} units ({pct}%)
                </span>
              </div>
            </div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span className="cp-status-badge" style={{ background:s.bg, color:s.color }}>
              {s.icon} {s.label}
            </span>
            <span style={{ color:'var(--text-muted)', fontSize:18 }}>{open ? '▲' : '▼'}</span>
          </div>
        </div>

        {/* Expanded body */}
        {open && (
          <div className="cp-card-body fade-in">
            {/* Problem statement */}
            <div className="cp-section">
              <div className="cp-section-label">📝 Problem Statement</div>
              <div className="cp-problem-box">{complaint.problemStatement}</div>
            </div>

            {/* Details grid */}
            <div className="cp-detail-grid">
              <div className="cp-detail-box">
                <div className="cp-detail-label">Product</div>
                <div className="cp-detail-value">{complaint.productName}</div>
              </div>
              <div className="cp-detail-box">
                <div className="cp-detail-label">Reason</div>
                <div className="cp-detail-value">{complaint.reasonForLoss}</div>
              </div>
              <div className="cp-detail-box">
                <div className="cp-detail-label">Original Qty</div>
                <div className="cp-detail-value">{complaint.originalQuantity} units</div>
              </div>
              <div className="cp-detail-box cp-loss-box">
                <div className="cp-detail-label">Loss Qty</div>
                <div className="cp-detail-value" style={{ color:'var(--rose)' }}>
                  -{complaint.lossQuantity} units
                </div>
              </div>
              <div className="cp-detail-box">
                <div className="cp-detail-label">Incident Date</div>
                <div className="cp-detail-value">{date}</div>
              </div>
              <div className="cp-detail-box">
                <div className="cp-detail-label">Incident Time</div>
                <div className="cp-detail-value">{complaint.incidentTime}</div>
              </div>
            </div>

            {/* Proof files */}
            {complaint.proofFiles?.length > 0 && (
              <div className="cp-section">
                <div className="cp-section-label">
                  📎 Proof Files ({complaint.proofFiles.length})
                </div>
                <div className="cp-proof-grid">
                  {complaint.proofFiles.map((f, i) => (
                    <div key={i} className="cp-proof-item"
                      onClick={() => f.fileType === 'image' && setImgZoom(f)}>
                      {f.fileType === 'video' ? (
                        <div className="cp-proof-video">
                          <span>🎥</span><span>{f.filename}</span>
                        </div>
                      ) : (
                        <>
                          <img src={`data:${f.mimetype};base64,${f.data}`} alt={f.filename} />
                          <div className="cp-proof-zoom">🔍</div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin response */}
            {complaint.adminNote && (
              <div className={`cp-admin-note cp-admin-${complaint.status === 'Approved' ? 'approved' : complaint.status === 'Rejected' ? 'rejected' : 'analysis'}`}>
                <div className="cp-admin-note-title">
                  {s.icon} Admin Response
                  {complaint.reviewedBy && (
                    <span style={{ fontWeight:400, fontSize:12, marginLeft:8 }}>
                      — {complaint.reviewedBy.name}
                    </span>
                  )}
                </div>
                <div>{complaint.adminNote}</div>
                {complaint.reviewedAt && (
                  <div style={{ fontSize:12, marginTop:4, opacity:0.7 }}>
                    Reviewed: {new Date(complaint.reviewedAt).toLocaleDateString('en-IN', {
                      day:'numeric', month:'short', year:'numeric',
                      hour:'2-digit', minute:'2-digit'
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Approved notice */}
            {complaint.status === 'Approved' && (
              <div className="cp-approved-notice">
                ✅ This complaint was approved. Inventory has been automatically adjusted.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image zoom */}
      {imgZoom && (
        <div className="modal-overlay" style={{ zIndex:1100 }} onClick={() => setImgZoom(null)}>
          <div style={{ position:'relative' }} onClick={e => e.stopPropagation()}>
            <img
              src={`data:${imgZoom.mimetype};base64,${imgZoom.data}`}
              alt={imgZoom.filename}
              style={{ maxWidth:'90vw', maxHeight:'85vh', borderRadius:12, display:'block' }}
            />
            <button onClick={() => setImgZoom(null)} className="cp-close-zoom">✕</button>
          </div>
        </div>
      )}
    </>
  );
}

// ── Complaint Form Modal ─────────────────────────────────────────────────────
function ComplaintForm({ inventory, onClose, onSubmitted }) {
  const fileRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [proofFiles, setProofFiles] = useState([]);

  const today = new Date().toISOString().split('T')[0];
  const now   = new Date().toTimeString().slice(0, 5);

  const [form, setForm] = useState({
    inventoryId:      '',
    productName:      '',
    originalQuantity: '',
    lossQuantity:     '',
    reasonForLoss:    '',
    problemStatement: '',
    incidentDate:     today,
    incidentTime:     now,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (name === 'inventoryId') {
      const inv = inventory.find(i => i._id === value);
      if (inv) setForm(f => ({
        ...f, inventoryId: value,
        productName:      inv.itemName,
        originalQuantity: String(inv.totalQuantity),
      }));
    }
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files);
    if (proofFiles.length + files.length > 5) {
      toast.error('Maximum 5 files allowed.'); return;
    }
    const processed = await Promise.all(files.map(file =>
      new Promise(resolve => {
        if (file.size > 15 * 1024 * 1024) {
          toast.error(`${file.name} exceeds 15MB limit.`);
          resolve(null); return;
        }
        const reader = new FileReader();
        reader.onload = ev => resolve({
          filename: file.name,
          mimetype: file.type,
          data:     ev.target.result.split(',')[1],
          size:     file.size,
          fileType: file.type.startsWith('video/') ? 'video' : 'image',
        });
        reader.readAsDataURL(file);
      })
    ));
    setProofFiles(prev => [...prev, ...processed.filter(Boolean)]);
    e.target.value = '';
  };

  const removeFile = (idx) => setProofFiles(prev => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.productName.trim())      { toast.error('Product name is required.');       return; }
    if (!form.lossQuantity)            { toast.error('Loss quantity is required.');       return; }
    if (!form.reasonForLoss)           { toast.error('Please select a reason.');          return; }
    if (!form.problemStatement.trim()) { toast.error('Problem statement is required.');   return; }
    if (proofFiles.length === 0)       { toast.error('Upload at least one proof file.');  return; }
    if (Number(form.lossQuantity) > Number(form.originalQuantity))
      { toast.error('Loss quantity cannot exceed original quantity.'); return; }

    setSubmitting(true);
    try {
      const { data } = await api.post('/complaints', { ...form, proofFiles });
      toast.success('Complaint filed successfully!');
      onSubmitted(data.data.complaint);
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const lostPct = form.originalQuantity && form.lossQuantity
    ? Math.round((Number(form.lossQuantity) / Number(form.originalQuantity)) * 100) : 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal cp-form-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>⚠ File Loss Complaint</h2>
            <p style={{ fontSize:13, color:'var(--text-muted)', marginTop:4 }}>
              All fields marked * are mandatory
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body cp-form-body">

            {/* Product selection */}
            <div className="cp-form-section">
              <div className="cp-form-section-title">📦 Product Details</div>
              <div className="form-group">
                <label className="form-label">Select from Inventory (optional)</label>
                <select className="form-input" name="inventoryId"
                  value={form.inventoryId} onChange={handleChange}>
                  <option value="">— Select product to auto-fill —</option>
                  {inventory.map(inv => (
                    <option key={inv._id} value={inv._id}>
                      {inv.itemName} · {formatMonth(inv.month, inv.year)} ({inv.totalQuantity} {inv.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input className="form-input" name="productName"
                  value={form.productName} onChange={handleChange}
                  placeholder="e.g. Rice, Wheat, Sugar" required />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Original Quantity *</label>
                  <input className="form-input" type="number" name="originalQuantity"
                    value={form.originalQuantity} onChange={handleChange}
                    min={1} required placeholder="Total before loss" />
                </div>
                <div className="form-group">
                  <label className="form-label">Loss Quantity *</label>
                  <input className="form-input" type="number" name="lossQuantity"
                    value={form.lossQuantity} onChange={handleChange}
                    min={1} required placeholder="How much was lost?" />
                  {lostPct > 0 && (
                    <span className="cp-loss-pct" style={{
                      color: lostPct > 50 ? 'var(--rose)' : lostPct > 25 ? 'var(--amber)' : 'var(--emerald)'
                    }}>
                      {lostPct}% of total stock lost
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Incident details */}
            <div className="cp-form-section">
              <div className="cp-form-section-title">📅 Incident Details</div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Incident Date *</label>
                  <input className="form-input" type="date" name="incidentDate"
                    value={form.incidentDate} onChange={handleChange}
                    max={today} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Incident Time *</label>
                  <input className="form-input" type="time" name="incidentTime"
                    value={form.incidentTime} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Loss *</label>
                <select className="form-input" name="reasonForLoss"
                  value={form.reasonForLoss} onChange={handleChange} required>
                  <option value="">— Select reason —</option>
                  {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            {/* Problem statement */}
            <div className="cp-form-section">
              <div className="cp-form-section-title">📝 Problem Statement *</div>
              <div className="form-group">
                <textarea
                  className="form-input"
                  name="problemStatement"
                  value={form.problemStatement}
                  onChange={handleChange}
                  rows={4}
                  required
                  placeholder="Describe the problem in detail. Include what happened, when it was discovered, what steps were taken, and how the loss occurred…"
                  style={{ resize:'vertical', minHeight:100 }}
                />
                <span style={{ fontSize:12, color:'var(--text-muted)' }}>
                  {form.problemStatement.length} characters
                  {form.problemStatement.length < 30 && form.problemStatement.length > 0 &&
                    ' — please provide more detail'}
                </span>
              </div>
            </div>

            {/* Proof upload */}
            <div className="cp-form-section">
              <div className="cp-form-section-title">📎 Upload Proof *</div>
              <div className="form-group">
                <div className="cp-upload-zone" onClick={() => fileRef.current?.click()}>
                  <input ref={fileRef} type="file" multiple
                    accept="image/*,video/*" onChange={handleFiles}
                    style={{ display:'none' }} />
                  <div style={{ fontSize:36, marginBottom:8 }}>📸</div>
                  <div className="cp-upload-title">Click to upload images or videos</div>
                  <div className="cp-upload-hint">JPG, PNG, MP4, MOV · Max 15MB each · Up to 5 files</div>
                </div>

                {proofFiles.length > 0 && (
                  <div className="cp-files-wrap">
                    {proofFiles.map((f, i) => (
                      <div key={i} className="cp-file-chip">
                        <span>{f.fileType === 'video' ? '🎥' : '🖼'}</span>
                        <span className="cp-file-chip-name">{f.filename}</span>
                        <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                          ({(f.size / 1024).toFixed(0)}KB)
                        </span>
                        <button type="button" className="cp-file-chip-remove"
                          onClick={() => removeFile(i)}>✕</button>
                      </div>
                    ))}
                  </div>
                )}

                {proofFiles.length === 0 && (
                  <div className="cp-upload-required">
                    ⚠ At least one proof image or video is mandatory
                  </div>
                )}
              </div>
            </div>

            {/* Live preview summary */}
            {form.productName && form.lossQuantity && form.reasonForLoss && (
              <div className="cp-summary-preview">
                <div className="cp-summary-title">📋 Complaint Preview</div>
                <div className="cp-summary-row">
                  <span>Product</span><strong>{form.productName}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Loss</span>
                  <strong style={{ color:'var(--rose)' }}>
                    {form.lossQuantity} units ({lostPct}%)
                  </strong>
                </div>
                <div className="cp-summary-row">
                  <span>Date & Time</span>
                  <strong>{form.incidentDate} at {form.incidentTime}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Reason</span><strong>{form.reasonForLoss}</strong>
                </div>
                <div className="cp-summary-row">
                  <span>Proof</span>
                  <strong style={{ color: proofFiles.length > 0 ? 'var(--emerald)' : 'var(--rose)' }}>
                    {proofFiles.length} file{proofFiles.length !== 1 ? 's' : ''} attached
                  </strong>
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? <><span className="spinner" /> Submitting…</>
                : '📋 Submit Complaint to Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function OfficerComplaintPage() {
  const [inventory,  setInventory]  = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [filterStatus, setFilter]   = useState('all');

  useEffect(() => {
    Promise.all([
      inventoryAPI.getAll(),
      api.get('/complaints/mine'),
    ])
      .then(([invRes, cmpRes]) => {
        setInventory(invRes.data.data.items);
        setComplaints(cmpRes.data.data.complaints);
      })
      .catch(() => toast.error('Failed to load data.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitted = (c) => setComplaints(prev => [c, ...prev]);

  const counts = complaints.reduce((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1; return acc;
  }, {});

  const filtered = filterStatus === 'all'
    ? complaints
    : complaints.filter(c => c.status === filterStatus);

  const FILTERS = [
    { key:'all',           label:'All',           count: complaints.length },
    { key:'Pending',       label:'Pending',       count: counts['Pending']        || 0 },
    { key:'Under Analysis',label:'Under Analysis',count: counts['Under Analysis'] || 0 },
    { key:'Approved',      label:'Approved',      count: counts['Approved']       || 0 },
    { key:'Rejected',      label:'Rejected',      count: counts['Rejected']       || 0 },
  ];

  return (
    <div className="page fade-in">
      <div className="page-header" style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between' }}>
        <div>
          <h1>Loss Complaints</h1>
          <p>Report inventory loss due to natural disaster or damage</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          + File New Complaint
        </button>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        <div className="stat-card">
          <div className="stat-card-label">Total Filed</div>
          <div className="stat-card-value">{complaints.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Pending</div>
          <div className="stat-card-value" style={{ color:'var(--amber)' }}>
            {counts['Pending'] || 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Approved</div>
          <div className="stat-card-value" style={{ color:'var(--emerald)' }}>
            {counts['Approved'] || 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Rejected</div>
          <div className="stat-card-value" style={{ color:'var(--rose)' }}>
            {counts['Rejected'] || 0}
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="orders-filters" style={{ marginBottom:16 }}>
        {FILTERS.map(f => (
          <button key={f.key}
            className={`orders-filter-btn ${filterStatus === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}>
            {f.label}
            {f.count > 0 && <span className="orders-filter-count">{f.count}</span>}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:80 }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠</div>
          <h3>No complaints yet</h3>
          <p>File a complaint when inventory is damaged or lost.</p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + File Complaint
          </button>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {filtered.map(c => <ComplaintCard key={c._id} complaint={c} />)}
        </div>
      )}

      {showForm && (
        <ComplaintForm
          inventory={inventory}
          onClose={() => setShowForm(false)}
          onSubmitted={handleSubmitted}
        />
      )}
    </div>
  );
}
