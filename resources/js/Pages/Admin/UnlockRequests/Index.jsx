import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import Pagination from '../../../Components/Pagination';

const STATUS_BADGES = {
    pending: 'bg-warning-subtle text-warning-emphasis border border-warning',
    approved: 'bg-success-subtle text-success border border-success',
    rejected: 'bg-danger-subtle text-danger border border-danger',
};

export default function Index({
    unlocks,
    counts = { all: 0, pending: 0, approved: 0, rejected: 0 },
    currentStatus = 'all',
}) {
    const rows = unlocks?.data || [];
    const [screenshotModal, setScreenshotModal] = useState(null);
    const [rejectModal, setRejectModal] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [busyId, setBusyId] = useState(null);

    const handleApprove = (item) => {
        const studentName = item.student?.name || `Student #${item.student_user_id}`;
        const teacherName = item.teacher?.user?.name || item.teacher?.name || `Teacher #${item.teacher_id}`;
        if (!window.confirm(`Approve ₹9 contact unlock for ${studentName} → ${teacherName} (UTR: ${item.transaction_id})?`)) {
            return;
        }
        setBusyId(item.id);
        router.post(
            `/admin/unlock-requests/${item.id}/approve`,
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
        setBusyId(rejectModal.id);
        router.post(
            `/admin/unlock-requests/${rejectModal.id}/reject`,
            { rejection_reason: rejectReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectModal(null);
                    setRejectReason('');
                },
                onFinish: () => setBusyId(null),
            }
        );
    };

    const tabs = [
        { key: 'all', label: 'All', count: counts.all },
        { key: 'pending', label: 'Pending', count: counts.pending },
        { key: 'approved', label: 'Approved', count: counts.approved },
        { key: 'rejected', label: 'Rejected', count: counts.rejected },
    ];

    return (
        <AdminLayout title="Student Unlock Requests (₹9 UPI Approval)">
            <Head title="Unlock Requests (₹9) - Admin Panel" />

            {/* Status Filter Tabs */}
            <div className="d-flex flex-wrap gap-2 mb-4">
                {tabs.map((tab) => {
                    const isActive = currentStatus === tab.key;
                    return (
                        <Link
                            key={tab.key}
                            href={tab.key === 'all' ? '/admin/unlock-requests' : `/admin/unlock-requests?status=${tab.key}`}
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

            {/* Unlock Requests Table */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr className="small text-uppercase text-muted">
                                <th className="ps-4">Student</th>
                                <th>Target Tutor</th>
                                <th>Amount &amp; UTR Details</th>
                                <th>Screenshot</th>
                                <th>Status</th>
                                <th className="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-5 text-muted">
                                        <i className="bi bi-inbox fs-2 d-block mb-2 opacity-50"></i>
                                        No student ₹9 contact unlock requests found.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((item) => {
                                    const teacherName = item.teacher?.user?.name || item.teacher?.name || `Teacher #${item.teacher_id}`;
                                    return (
                                        <tr key={item.id}>
                                            <td className="ps-4">
                                                <div className="fw-semibold text-dark">
                                                    {item.student?.name || `User #${item.student_user_id}`}
                                                </div>
                                                <div className="small text-muted">{item.student?.email}</div>
                                                {item.student?.mobile && (
                                                    <div className="small text-muted">{item.student.mobile}</div>
                                                )}
                                            </td>
                                            <td>
                                                <div className="fw-semibold text-dark">{teacherName}</div>
                                                {item.teacher?.user?.mobile && (
                                                    <div className="small text-muted">{item.teacher.user.mobile}</div>
                                                )}
                                            </td>
                                            <td>
                                                <div className="small text-success fw-bold">
                                                    ₹{Number(item.amount || 9).toFixed(0)} (QR / UPI)
                                                </div>
                                                <div className="small">
                                                    <span className="text-muted">UTR:</span>{' '}
                                                    <code className="fw-bold text-dark">{item.transaction_id || '—'}</code>
                                                </div>
                                                {item.payer_upi_or_mobile && (
                                                    <div className="small text-muted">Payer: {item.payer_upi_or_mobile}</div>
                                                )}
                                                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                    Submitted: {item.created_at ? new Date(item.created_at).toLocaleString() : '—'}
                                                </div>
                                            </td>
                                            <td>
                                                {item.payment_screenshot ? (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                                        onClick={() =>
                                                            setScreenshotModal({
                                                                url: `/admin/unlock-requests/${item.id}/screenshot`,
                                                                student: item.student?.name || 'Student',
                                                                utr: item.transaction_id,
                                                            })
                                                        }
                                                    >
                                                        <i className="bi bi-image me-1"></i>View
                                                    </button>
                                                ) : (
                                                    <span className="text-muted small">Optional / None</span>
                                                )}
                                            </td>
                                            <td>
                                                <span className={`badge rounded-pill px-3 py-1 text-capitalize ${STATUS_BADGES[item.status] || 'bg-light text-dark'}`}>
                                                    {item.status}
                                                </span>
                                                {item.approved_at && item.status === 'approved' && (
                                                    <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                                        Approved: {new Date(item.approved_at).toLocaleDateString()}
                                                    </div>
                                                )}
                                                {item.status === 'rejected' && item.rejection_reason && (
                                                    <div className="small text-danger mt-1" style={{ maxWidth: '200px' }}>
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
                                                    {item.status === 'pending' && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-semibold"
                                                            onClick={() => {
                                                                setRejectModal(item);
                                                                setRejectReason('');
                                                            }}
                                                            disabled={busyId === item.id}
                                                        >
                                                            <i className="bi bi-x-circle me-1"></i>Reject
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {unlocks?.links && unlocks.links.length > 3 && (
                    <div className="p-3 border-top">
                        <Pagination links={unlocks.links} />
                    </div>
                )}
            </div>

            {/* Screenshot Lightbox Modal */}
            {screenshotModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    role="dialog"
                    style={{ backgroundColor: 'rgba(15, 23, 42, 0.7)', zIndex: 1060 }}
                    onClick={() => setScreenshotModal(null)}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content border-0 rounded-4 overflow-hidden">
                            <div className="modal-header">
                                <h6 className="modal-title fw-bold">
                                    Payment Screenshot — {screenshotModal.student} (UTR: {screenshotModal.utr})
                                </h6>
                                <button type="button" className="btn-close" onClick={() => setScreenshotModal(null)} />
                            </div>
                            <div className="modal-body text-center bg-light p-3">
                                <img
                                    src={screenshotModal.url}
                                    alt="UPI Payment Screenshot"
                                    className="img-fluid rounded shadow-sm"
                                    style={{ maxHeight: '70vh', objectFit: 'contain' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Reject Reason Modal */}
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
                                    Reject ₹9 Unlock Request — {rejectModal.student?.name || 'Student'}
                                </h6>
                                <button type="button" className="btn-close" onClick={() => setRejectModal(null)} />
                            </div>
                            <form onSubmit={handleRejectSubmit}>
                                <div className="modal-body">
                                    <label className="form-label small fw-semibold">Reason for Rejection (Optional)</label>
                                    <textarea
                                        className="form-control"
                                        rows="3"
                                        placeholder="e.g. UTR not found in bank statement, amount mismatch..."
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                    />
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
