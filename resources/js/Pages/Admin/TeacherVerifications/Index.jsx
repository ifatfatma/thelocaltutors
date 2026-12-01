import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import Pagination from '../../../Components/Pagination';

const STATUS_BADGES = {
    not_submitted: 'bg-secondary-subtle text-secondary border',
    pending: 'bg-warning-subtle text-warning-emphasis border border-warning',
    approved: 'bg-success-subtle text-success border border-success',
    rejected: 'bg-danger-subtle text-danger border border-danger',
};

export default function Index({
    verifications,
    counts = { all: 0, pending: 0, approved: 0, rejected: 0 },
    currentStatus = 'all',
}) {
    const rows = verifications?.data || [];
    const [rejectModal, setRejectModal] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [rejectError, setRejectError] = useState('');
    const [busyId, setBusyId] = useState(null);

    const handleApprove = (item) => {
        const name = item.user?.name || `Teacher #${item.teacher_id}`;
        if (!window.confirm(`Approve document verification for ${name}? Their public profile will display the Document-Verified Educator badge.`)) {
            return;
        }
        setBusyId(item.id);
        router.post(
            `/admin/teacher-verifications/${item.id}/approve`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            }
        );
    };

    const handleRejectSubmit = (e) => {
        e.preventDefault();
        if (!rejectModal) return;
        if (!rejectReason.trim() || rejectReason.trim().length < 5) {
            setRejectError('Please provide a clear rejection reason (at least 5 characters).');
            return;
        }
        setRejectError('');
        setBusyId(rejectModal.id);
        router.post(
            `/admin/teacher-verifications/${rejectModal.id}/reject`,
            { rejection_reason: rejectReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectModal(null);
                    setRejectReason('');
                },
                onError: (errs) => {
                    setRejectError(errs.rejection_reason || 'Unable to reject verification.');
                },
                onFinish: () => setBusyId(null),
            }
        );
    };

    const tabs = [
        { key: 'all', label: 'All', count: counts.all },
        { key: 'pending', label: 'Pending Review', count: counts.pending },
        { key: 'approved', label: 'Verified', count: counts.approved },
        { key: 'rejected', label: 'Rejected', count: counts.rejected },
    ];

    return (
        <AdminLayout title="Teacher Document Verifications (Encrypted)">
            <Head title="Teacher Verifications - Admin Panel" />

            <div className="alert alert-light border rounded-4 py-2 px-3 small text-secondary mb-4 d-flex align-items-center gap-2">
                <i className="bi bi-shield-lock-fill text-primary fs-5"></i>
                <span>
                    All ID proofs and qualification certificates are stored encrypted (AES-256) in private storage. Every document view is decrypted in memory and recorded in the audit log.
                </span>
            </div>

            {/* Status Filter Tabs */}
            <div className="d-flex flex-wrap gap-2 mb-4">
                {tabs.map((tab) => {
                    const isActive = currentStatus === tab.key;
                    return (
                        <Link
                            key={tab.key}
                            href={tab.key === 'all' ? '/admin/teacher-verifications' : `/admin/teacher-verifications?status=${tab.key}`}
                            className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2 ${
                                isActive ? 'btn-primary text-white shadow-xs' : 'btn-white bg-white border text-dark'
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span className={`badge rounded-pill ${isActive ? 'bg-white text-primary' : 'bg-light text-secondary'}`}>
                                {tab.count}
                            </span>
                        </Link>
                    );
                })}
            </div>

            {/* Verifications Table */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr className="small text-uppercase text-muted">
                                <th className="ps-4">Teacher</th>
                                <th>Qualification Profile</th>
                                <th>Encrypted Documents</th>
                                <th>Status &amp; Audit</th>
                                <th className="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-5 text-muted">
                                        <i className="bi bi-shield-check fs-2 d-block mb-2 opacity-50"></i>
                                        No teacher verification submissions found.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((item) => (
                                    <tr key={item.id}>
                                        <td className="ps-4">
                                            <div className="fw-semibold text-dark">{item.user?.name || `User #${item.user_id}`}</div>
                                            <div className="small text-muted">{item.user?.email}</div>
                                            {item.user?.mobile && <div className="small text-muted">{item.user.mobile}</div>}
                                        </td>
                                        <td className="small">
                                            <div className="fw-semibold text-dark">
                                                {item.teacher?.qualification_name || item.teacher?.qualification || '—'}
                                            </div>
                                            {item.teacher?.specialization && (
                                                <div className="text-secondary">Major: {item.teacher.specialization}</div>
                                            )}
                                            {item.teacher?.teaching_credentials && (
                                                <div className="text-primary">{item.teacher.teaching_credentials}</div>
                                            )}
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap gap-2">
                                                {item.has_id_doc && item.id_doc_url ? (
                                                    <a
                                                        href={item.id_doc_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                                    >
                                                        <i className="bi bi-file-earmark-lock2 me-1"></i>
                                                        ID ({item.id_doc_type || 'ID'})
                                                    </a>
                                                ) : (
                                                    <span className="badge bg-light text-muted border">No ID Doc</span>
                                                )}

                                                {item.has_qual_doc && item.qual_doc_url ? (
                                                    <a
                                                        href={item.qual_doc_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-sm btn-outline-info rounded-pill px-3"
                                                    >
                                                        <i className="bi bi-mortarboard me-1"></i>
                                                        Qualification
                                                    </a>
                                                ) : (
                                                    <span className="badge bg-light text-muted border">No Qual Doc</span>
                                                )}
                                            </div>
                                            <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                                Submitted: {item.submitted_at ? new Date(item.submitted_at).toLocaleString() : '—'}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge rounded-pill px-3 py-1 text-capitalize ${STATUS_BADGES[item.status] || 'bg-light text-dark'}`}>
                                                {item.status === 'approved' ? 'Verified' : item.status?.replace('_', ' ')}
                                            </span>
                                            <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                                <i className="bi bi-eye me-1"></i>
                                                Audit views: {item.access_logs_count || 0}
                                            </div>
                                            {item.status === 'rejected' && item.rejection_reason && (
                                                <div className="small text-danger mt-1" style={{ maxWidth: '220px' }}>
                                                    {item.rejection_reason}
                                                </div>
                                            )}
                                        </td>
                                        <td className="text-end pe-4">
                                            <div className="d-inline-flex gap-2">
                                                {item.status !== 'approved' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-success rounded-pill px-3 fw-semibold"
                                                        onClick={() => handleApprove(item)}
                                                        disabled={busyId === item.id}
                                                    >
                                                        <i className="bi bi-check2-circle me-1"></i>Approve
                                                    </button>
                                                )}
                                                {item.status !== 'rejected' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-semibold"
                                                        onClick={() => {
                                                            setRejectModal(item);
                                                            setRejectReason('');
                                                            setRejectError('');
                                                        }}
                                                        disabled={busyId === item.id}
                                                    >
                                                        <i className="bi bi-x-circle me-1"></i>Reject
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {verifications?.links && verifications.links.length > 3 && (
                    <div className="p-3 border-top">
                        <Pagination links={verifications.links} />
                    </div>
                )}
            </div>

            {/* Reject Reason Modal (Mandatory Reason) */}
            {rejectModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    role="dialog"
                    style={{ backgroundColor: 'rgba(15, 23, 42, 0.7)', zIndex: 1060 }}
                    onClick={() => setRejectModal(null)}
                >
                    <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content border-0 rounded-4 overflow-hidden">
                            <div className="modal-header">
                                <h6 className="modal-title fw-bold">
                                    Reject Verification — {rejectModal.user?.name || 'Teacher'}
                                </h6>
                                <button type="button" className="btn-close" onClick={() => setRejectModal(null)} />
                            </div>
                            <form onSubmit={handleRejectSubmit}>
                                <div className="modal-body">
                                    <label className="form-label small fw-semibold">
                                        Mandatory Rejection Reason <span className="text-danger">*</span>
                                    </label>
                                    <textarea
                                        className={`form-control ${rejectError ? 'is-invalid' : ''}`}
                                        rows="3"
                                        placeholder="Explain clearly why the documents were rejected (e.g. blurry ID scan, name mismatch, missing degree certificate)..."
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        required
                                    />
                                    {rejectError && <div className="invalid-feedback d-block">{rejectError}</div>}
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => setRejectModal(null)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn btn-sm btn-danger rounded-pill px-4 fw-semibold" disabled={busyId === rejectModal.id}>
                                        Confirm Reject
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
