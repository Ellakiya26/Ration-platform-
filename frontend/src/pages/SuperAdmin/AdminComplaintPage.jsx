import { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatMonth, apiError } from '../../utils/helpers';
import toast from 'react-hot-toast';
import './AdminComplaintPage.css';

const STATUS_META = {
  'Pending':        { bg:'var(--amber-light)',  color:'var(--amber)',   icon:'⏳' },
  'Under Analysis': { bg:'var(--sky-light)',    color:'var(--sky)',     icon:'🔍' },
  'Approved':       { bg:'var(--emerald-light)',color:'var(--emerald)', icon:'✅' },
  'Rejected':       { bg:'var(--rose-light)',   color:'var(--rose)',    icon:'❌' },
};

// ── Review modal ─────────────────────────────────────────────────────────────
function ReviewModal({ complaint, onClose, onReviewed }) {
  const [status,    setStatus]    = useState(complaint.status === 'Pending' ? 'Under Analysis' : complaint.status);
  const [adminNote, setAdminNote] = useState(complaint.adminNote || '');
  const [loading,   setLoading]   = useState(false);
  const [imgZoom,   setImgZoom]   = useState(null);

  const isReadOnly = complaint.status === 'Approved' || complaint.status === 'Rejected';

  const pct  = complaint.originalQuantity > 0
    ? Math.round((complaint.lossQuantity / complaint.originalQuantity) * 100) : 0;

  const incidentDate = new Date(complaint.incidentDate).toLocaleDateString('en-IN', {
    day:'numeric', month:'long', year:'numeric'
  });

  const filedDate = new Date(complaint.createdAt).toLocaleDateString('en-IN', {
    day:'numeric', month:'short', year:'numeric',
    hour:'2-digit', minute:'2-digit'
  });

  const handleSubmit = async () => {
    if (!adminNote.trim()) {
      toast.error('Please add a review note before submitting.'); return;
    }
    setLoading(true);
    try {
      const { data } = await api.patch(`/api/complaints/${complaint._id}/review`, { status, adminNote });
      toast.success(`Complaint marked as "${status}"!`);
      if (status === 'Approved') toast.success('Inventory has been automatically adjusted.', { duration:4000 });
      onReviewed(data.data.complaint);
      onClose();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal ac-modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div>
              <h2>{isReadOnly ? 'View Complaint' : 'Review Complaint'}</h2>
              <p style={{ fontSize:13, color:'var(--text-muted)', marginTop:4 }}>
                Filed by {complaint.officerId?.name} · {filedDate}
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
          </div>

          <div className="ac-modal-body">

            {/* Officer info */}
            <div className="ac-officer-banner">
              <div className="ac-officer-avatar">
                {complaint.officerId?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <div className="ac-officer-name">{complaint.officerId?.name}</div>
                <div className="ac-officer-meta">
                  {complaint.officerId?.rationCardNumber} · {complaint.officerId?.email}
                </div>
              </div>
              <div className="ac-filed-badge">
                <span>Filed on</span>
                <strong>{filedDate}</strong>
              </div>
            </div>

            {/* Product loss banner */}
            <div className={`ac-loss-banner ${pct > 50 ? 'high' : pct > 25 ? 'medium' : 'low'}`}>
              <div className="ac-loss-banner-left">
                <div className="ac-loss-banner-icon">📦</div>
                <div>
                  <div className="ac-loss-product">{complaint.productName}</div>
                  <div className="ac-loss-meta">
                    {formatMonth(complaint.month, complaint.year)} · {complaint.inventoryId?.unit}
                  </div>
                </div>
              </div>
              <div className="ac-loss-numbers">
                <div className="ac-loss-num">
                  <span>Original</span>
                  <strong>{complaint.originalQuantity}</strong>
                </div>
                <div className="ac-loss-arrow">→</div>
                <div className="ac-loss-num ac-loss-red">
                  <span>Lost</span>
                  <strong>-{complaint.lossQuantity}</strong>
                </div>
                <div className="ac-loss-arrow">→</div>
                <div className="ac-loss-num ac-loss-blue">
                  <span>Remaining</span>
                  <strong>{complaint.originalQuantity - complaint.lossQuantity}</strong>
                </div>
                <div className="ac-loss-pct-badge">
                  {pct}% LOSS
                </div>
              </div>
            </div>

            {/* Incident details */}
            <div className="ac-details-grid">
              <div className="ac-detail-box">
                <div className="ac-detail-label">📅 Incident Date</div>
                <div className="ac-detail-value">{incidentDate}</div>
              </div>
              <div className="ac-detail-box">
                <div className="ac-detail-label">🕐 Incident Time</div>
                <div className="ac-detail-value">{complaint.incidentTime}</div>
              </div>
              <div className="ac-detail-box" style={{ gridColumn:'1 / -1' }}>
                <div className="ac-detail-label">⚡ Reason for Loss</div>
                <div className="ac-detail-value">{complaint.reasonForLoss}</div>
              </div>
            </div>

            {/* Problem statement */}
            <div className="ac-section">
              <div className="ac-section-label">📝 Problem Statement</div>
              <div className="ac-problem-box">{complaint.problemStatement}</div>
            </div>

            {/* Proof files */}
            {complaint.proofFiles?.length > 0 && (
              <div className="ac-section">
                <div className="ac-section-label">
                  📎 Proof Files ({complaint.proofFiles.length} attached)
                </div>
                <div className="ac-proof-grid">
                  {complaint.proofFiles.map((f, i) => (
                    <div key={i} className="ac-proof-item"
                      onClick={() => f.fileType === 'image' && setImgZoom(f)}>
                      {f.fileType === 'video' ? (
                        <div className="ac-proof-video">
                          <span>🎥</span><span>{f.filename}</span>
                          <span style={{ fontSize:10 }}>{(f.size/1024).toFixed(0)}KB</span>
                        </div>
                      ) : (
                        <>
                          <img src={`data:${f.mimetype};base64,${f.data}`} alt={f.filename} />
                          <div className="ac-proof-overlay">🔍 Click to zoom</div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Admin decision */}
            {!isReadOnly ? (
              <div className="ac-section ac-decision-section">
                <div className="ac-section-label">⚖ Your Decision *</div>

                {/* Status buttons */}
                <div className="ac-decision-btns">
                  {[
                    { key:'Under Analysis', icon:'🔍', desc:'Need more time to verify' },
                    { key:'Approved',       icon:'✅', desc:'Valid — adjust inventory' },
                    { key:'Rejected',       icon:'❌', desc:'Invalid or insufficient proof' },
                  ].map(opt => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`ac-decision-btn ${status === opt.key ? 'selected' : ''}`}
                      style={{
                        '--d-color': STATUS_META[opt.key].color,
                        '--d-bg':    STATUS_META[opt.key].bg,
                      }}
                      onClick={() => setStatus(opt.key)}
                    >
                      <span className="ac-decision-icon">{opt.icon}</span>
                      <span className="ac-decision-label">{opt.key}</span>
                      <span className="ac-decision-desc">{opt.desc}</span>
                    </button>
                  ))}
                </div>

                {/* Approve warning */}
                {status === 'Approved' && (
                  <div className="ac-approve-warning">
                    ⚠ <strong>Approving will automatically reduce "{complaint.productName}" inventory
                    by {complaint.lossQuantity} units.</strong> This cannot be undone.
                  </div>
                )}

                {/* Admin note */}
                <div className="form-group">
                  <label className="form-label">
                    Review Note *
                    <span style={{ fontSize:11, color:'var(--text-muted)', marginLeft:8 }}>
                      Required before submitting
                    </span>
                  </label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={adminNote}
                    onChange={e => setAdminNote(e.target.value)}
                    placeholder={
                      status === 'Approved'  ? 'e.g. Verified with district collector report. Loss confirmed due to flood on the mentioned date.' :
                      status === 'Rejected'  ? 'e.g. Proof images are insufficient. Please resubmit with official damage report.' :
                      'e.g. Complaint received. Currently verifying with district records…'
                    }
                    style={{ resize:'vertical', minHeight:80 }}
                  />
                </div>
              </div>
            ) : (
              /* Read-only review result */
              complaint.adminNote && (
                <div className="ac-section">
                  <div className="ac-section-label">⚖ Admin Decision</div>
                  <div className={`ac-result-box ac-result-${complaint.status === 'Approved' ? 'approved' : 'rejected'}`}>
                    <div className="ac-result-status">
                      {STATUS_META[complaint.status].icon} {complaint.status}
                    </div>
                    <div className="ac-result-note">{complaint.adminNote}</div>
                    {complaint.reviewedBy && (
                      <div className="ac-result-meta">
                        Reviewed by {complaint.reviewedBy.name} ·{' '}
                        {new Date(complaint.reviewedAt).toLocaleDateString('en-IN', {
                          day:'numeric', month:'short', year:'numeric',
                          hour:'2-digit', minute:'2-digit'
                        })}
                      </div>
                    )}
                    {complaint.status === 'Approved' && (
                      <div style={{ marginTop:8, fontSize:12, color:'var(--emerald)', fontWeight:600 }}>
                        ✅ Inventory was automatically reduced by {complaint.lossQuantity} units.
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-outline" onClick={onClose}>
              {isReadOnly ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnly && (
              <button
                className={`btn ${
                  status === 'Approved'  ? 'btn-gold' :
                  status === 'Rejected'  ? 'btn-danger' :
                  'btn-primary'
                }`}
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading
                  ? <><span className="spinner" /> Processing…</>
                  : status === 'Approved'  ? '✅ Approve & Adjust Inventory'
                  : status === 'Rejected'  ? '❌ Reject Complaint'
                  : '🔍 Mark Under Analysis'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Image zoom overlay */}
      {imgZoom && (
        <div className="modal-overlay" style={{ zIndex:1100 }} onClick={() => setImgZoom(null)}>
          <div style={{ position:'relative' }} onClick={e => e.stopPropagation()}>
            <img
              src={`data:${imgZoom.mimetype};base64,${imgZoom.data}`}
              alt={imgZoom.filename}
              style={{ maxWidth:'90vw', maxHeight:'85vh', borderRadius:12, display:'block' }}
            />
            <button
              onClick={() => setImgZoom(null)}
              style={{
                position:'absolute', top:-12, right:-12,
                width:30, height:30, borderRadius:'50%',
                background:'var(--rose)', color:'#fff',
                border:'2px solid #fff', cursor:'pointer',
                fontSize:14, display:'flex',
                alignItems:'center', justifyContent:'center'
              }}
            >✕</button>
          </div>
        </div>
      )}
    </>
  );
}

// ── Main Admin Complaint Page ────────────────────────────────────────────────
export default function AdminComplaintPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState('all');
  const [selected,   setSelected]   = useState(null);
  const [search,     setSearch]     = useState('');

  useEffect(() => {
    api.get('/complaints')
      .then(({ data }) => setComplaints(data.data.complaints))
      .catch(() => toast.error('Failed to load complaints.'))
      .finally(() => setLoading(false));
  }, []);

  const handleReviewed = (updated) => {
    setComplaints(prev => prev.map(c => c._id === updated._id ? updated : c));
    setSelected(null);
  };

  const counts = complaints.reduce((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1; return acc;
  }, {});

  const totalLoss = complaints
    .filter(c => c.status === 'Approved')
    .reduce((s, c) => s + c.lossQuantity, 0);

  const pending = (counts['Pending'] || 0) + (counts['Under Analysis'] || 0);

  const filtered = complaints.filter(c => {
    const matchStatus = filter === 'all' || c.status === filter;
    const matchSearch = !search ||
      c.productName?.toLowerCase().includes(search.toLowerCase()) ||
      c.officerId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.reasonForLoss?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const FILTERS = [
    { key:'all',           label:'All',           count: complaints.length },
    { key:'Pending',       label:'Pending',       count: counts['Pending']        || 0 },
    { key:'Under Analysis',label:'Under Analysis',count: counts['Under Analysis'] || 0 },
    { key:'Approved',      label:'Approved',      count: counts['Approved']       || 0 },
    { key:'Rejected',      label:'Rejected',      count: counts['Rejected']       || 0 },
  ];

  return (
    <div className="page fade-in">
      <div className="page-header">
        <h1>Loss Complaints</h1>
        <p>Review and action inventory loss reports submitted by officers</p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        <div className="stat-card">
          <div className="stat-card-label">Total Complaints</div>
          <div className="stat-card-value">{complaints.length}</div>
          <div className="stat-card-sub">All time</div>
        </div>
        <div className="stat-card" style={{ borderLeft:'3px solid var(--amber)' }}>
          <div className="stat-card-label">Needs Attention</div>
          <div className="stat-card-value" style={{ color:'var(--amber)' }}>{pending}</div>
          <div className="stat-card-sub">Pending + Under Analysis</div>
        </div>
        <div className="stat-card" style={{ borderLeft:'3px solid var(--emerald)' }}>
          <div className="stat-card-label">Approved</div>
          <div className="stat-card-value" style={{ color:'var(--emerald)' }}>
            {counts['Approved'] || 0}
          </div>
          <div className="stat-card-sub">Inventory adjusted</div>
        </div>
        <div className="stat-card" style={{ borderLeft:'3px solid var(--rose)' }}>
          <div className="stat-card-label">Total Units Written Off</div>
          <div className="stat-card-value" style={{ color:'var(--rose)', fontSize:24 }}>
            {totalLoss}
          </div>
          <div className="stat-card-sub">From approved complaints</div>
        </div>
      </div>

      {/* Filters */}
      <div className="ac-toolbar">
        <input
          className="form-input"
          style={{ maxWidth:320 }}
          placeholder="Search by product, officer or reason…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="orders-filters" style={{ margin:0 }}>
          {FILTERS.map(f => (
            <button key={f.key}
              className={`orders-filter-btn ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}>
              {STATUS_META[f.key]?.icon} {f.label}
              {f.count > 0 && <span className="orders-filter-count">{f.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow:'hidden', marginTop:16 }}>
        <div className="ab-table-header">
          <span style={{ fontSize:13, color:'var(--text-muted)' }}>
            {loading ? 'Loading…' : `${filtered.length} complaint${filtered.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        {loading ? (
          <div style={{ padding:'24px 20px', display:'flex', flexDirection:'column', gap:12 }}>
            {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height:60 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">⚠</div>
            <h3>No complaints found</h3>
            <p>Officers will file complaints here when inventory is damaged.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Officer</th>
                  <th>Product</th>
                  <th>Date &amp; Time</th>
                  <th>Original</th>
                  <th>Loss</th>
                  <th>Loss %</th>
                  <th>Reason</th>
                  <th>Proof</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const pct = c.originalQuantity > 0
                    ? Math.round((c.lossQuantity / c.originalQuantity) * 100) : 0;
                  const s   = STATUS_META[c.status] || STATUS_META['Pending'];
                  const needsAction = c.status === 'Pending' || c.status === 'Under Analysis';
                  return (
                    <tr key={c._id} className={needsAction ? 'ac-row-urgent' : ''}>
                      <td>
                        <div style={{ fontWeight:500 }}>{c.officerId?.name}</div>
                        <div style={{ fontSize:11, color:'var(--text-muted)' }}>
                          {c.officerId?.rationCardNumber}
                        </div>
                      </td>
                      <td style={{ fontWeight:600 }}>{c.productName}</td>
                      <td style={{ fontSize:12, color:'var(--text-muted)' }}>
                        <div>{new Date(c.incidentDate).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</div>
                        <div>{c.incidentTime}</div>
                      </td>
                      <td>{c.originalQuantity}</td>
                      <td style={{ color:'var(--rose)', fontWeight:700 }}>-{c.lossQuantity}</td>
                      <td>
                        <span style={{
                          fontWeight:700,
                          color: pct > 50 ? 'var(--rose)' : pct > 25 ? 'var(--amber)' : 'var(--emerald)'
                        }}>
                          {pct}%
                        </span>
                      </td>
                      <td style={{ fontSize:12, maxWidth:120 }}>
                        <span title={c.reasonForLoss}>{c.reasonForLoss}</span>
                      </td>
                      <td style={{ textAlign:'center' }}>
                        <span style={{
                          fontSize:13,
                          color: c.proofFiles?.length > 0 ? 'var(--emerald)' : 'var(--rose)'
                        }}>
                          {c.proofFiles?.length > 0 ? `📎 ${c.proofFiles.length}` : '❌'}
                        </span>
                      </td>
                      <td>
                        <span style={{
                          display:'inline-flex', alignItems:'center', gap:5,
                          padding:'3px 10px', borderRadius:20,
                          fontSize:12, fontWeight:600,
                          background:s.bg, color:s.color,
                        }}>
                          {s.icon} {c.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${needsAction ? 'btn-primary' : 'btn-outline'}`}
                          onClick={() => setSelected(c)}
                        >
                          {needsAction ? 'Review →' : 'View'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <ReviewModal
          complaint={selected}
          onClose={() => setSelected(null)}
          onReviewed={handleReviewed}
        />
      )}
    </div>
  );
}
