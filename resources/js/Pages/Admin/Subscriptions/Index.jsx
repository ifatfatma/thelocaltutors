import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import Pagination from '../../../Components/Pagination';

const STATUS_BADGES = {
    pending: 'bg-warning-subtle text-warning-emphasis border border-warning',
    active: 'bg-success-subtle text-success border border-success',
    expired: 'bg-secondary-subtle text-secondary border',
    rejected: 'bg-danger-subtle text-danger border border-danger',
};

export default function Index({
    subscriptions,
    counts = { all: 0, pending: 0, active: 0, expired: 0, rejected: 0 },
    currentStatus = 'all',
}) {
    const rows = subscriptions?.data || [];
    const [screenshotModal, setScreenshotModal] = useState(null);
    const [rejectModal, setRejectModal] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [busyId, setBusyId] = useState(null);

    const handleApprove = (sub) => {
        if (!window.confirm(`Approve Premium subscription for ${sub.user?.name || 'this teacher'} (UTR: ${sub.utr_number})?`)) {
            return;
        }
        setBusyId(sub.id);
        router.post(
            `/admin/subscriptions/${sub.id}/approve`,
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
            `/admin/subscriptions/${rejectModal.id}/reject`,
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
        { key: 'active', label: 'Active', count: counts.active },
        { key: 'expired', label: 'Expired', count: counts.expired },
        { key: 'rejected', label: 'Rejected', count: counts.rejected },
    ];

    return (
        <AdminLayout title="Teacher Subscriptions (UPI Approval)">
            <Head title="Teacher Subscriptions - Admin Panel" />

            {/* Status Filter Tabs */}
            <div className="d-flex flex-wrap gap-2 mb-4">
                {tabs.map((tab) => {
                    const isActive = currentStatus === tab.key;
                    return (
                        <Link
                            key={tab.key}
                            href={tab.key === 'all' ? '/admin/subscriptions' : `/admin/subscriptions?status=${tab.key}`}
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

            {/* Subscriptions Table */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr className="small text-uppercase text-muted">
                                <th className="ps-4">Teacher</th>
                                <th>Plan &amp; Amount</th>
                                <th>UPI / UTR Details</th>
                                <th>Screenshot</th>
                                <th>Status</th>
                                <th>Validity</th>
                                <th className="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="text-center py-5 text-muted">
                                        <i className="bi bi-inbox fs-2 d-block mb-2 opacity-50"></i>
                                        No teacher subscription requests found.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((sub) => (
                                    <tr key={sub.id}>
                                        <td className="ps-4">
                                            <div className="fw-semibold text-dark">{sub.user?.name || `User #${sub.user_id}`}</div>
                                            <div className="small text-muted">{sub.user?.email}</div>
                                            {sub.user?.mobile && <div className="small text-muted">{sub.user.mobile}</div>}
                                        </td>
                                        <td>
                                            <div className="fw-semibold text-dark">{sub.plan?.name || 'Premium'}</div>
                                            <div className="small text-success fw-bold">
                                                ₹{Number(sub.amount_paid || 0).toFixed(0)} ({sub.plan?.duration_days || 30}d)
                                            </div>
                                        </td>
                                        <td>
                                            <div className="small">
                                                <span className="text-muted">UTR:</span>{' '}
                                                <code className="fw-bold text-dark">{sub.utr_number || '—'}</code>
                                            </div>
                                            {sub.payer_upi_or_mobile && (
                                                <div className="small text-muted">Payer: {sub.payer_upi_or_mobile}</div>
                                            )}
                                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                Submitted: {sub.created_at ? new Date(sub.created_at).toLocaleString() : '—'}
                                            </div>
                                        </td>
                                        <td>
                                            {sub.payment_screenshot ? (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                                    onClick={() =>
                                                        setScreenshotModal({
                                                            url: `/admin/subscriptions/${sub.id}/screenshot`,
                                                            teacher: sub.user?.name || 'Teacher',
                                                            utr: sub.utr_number,
                                                        })
                                                    }
                                                >
                                                    <i className="bi bi-image me-1"></i>View
                                                </button>
                                            ) : (
                                                <span className="text-muted small">None</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className={`badge rounded-pill px-3 py-1 text-capitalize ${STATUS_BADGES[sub.status] || 'bg-light text-dark'}`}>
                                                {sub.status}
                                            </span>
                                            {sub.status === 'rejected' && sub.rejection_reason && (
                                                <div className="small text-danger mt-1" style={{ maxWidth: '200px' }}>
                                                    {sub.rejection_reason}
                                                </div>
                                            )}
                                        </td>
                                        <td className="small text-muted">
                                            {sub.starts_at && sub.ends_at ? (
                                                <>
                                                    <div>{new Date(sub.starts_at).toLocaleDateString()}</div>
                                                    <div>to {new Date(sub.ends_at).toLocaleDateString()}</div>
                                                </>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className="text-end pe-4">
                                            <div className="d-inline-flex gap-2">
                                                {sub.status !== 'active' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-success rounded-pill px-3 fw-semibold"
                                                        onClick={() => handleApprove(sub)}
                                                        disabled={busyId === sub.id}
                                                    >
                                                        <i className="bi bi-check2-circle me-1"></i>Approve
                                                    </button>
                                                )}
                                                {sub.status === 'pending' && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-semibold"
                                                        onClick={() => {
                                                            setRejectModal(sub);
                                                            setRejectReason('');
                                                        }}
                                                        disabled={busyId === sub.id}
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

                {subscriptions?.links && subscriptions.links.length > 3 && (
                    <div className="p-3 border-top">
                        <Pagination links={subscriptions.links} />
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
                                    Payment Screenshot — {screenshotModal.teacher} (UTR: {screenshotModal.utr})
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
                    style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1060 }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <form onSubmit={handleRejectSubmit}>
                                <div className="modal-header">
                                    <h6 className="modal-title fw-bold text-danger">
                                        Reject Subscription — {rejectModal.user?.name}
                                    </h6>
                                    <button type="button" className="btn-close" onClick={() => setRejectModal(null)} />
                                </div>
                                <div className="modal-body">
                                    <label className="form-label small fw-semibold">
                                        Rejection Reason <span className="text-muted fw-normal">(optional)</span>
                                    </label>
                                    <textarea
                                        className="form-control"
                                        rows="3"
                                        placeholder="e.g. UTR number not found in bank statement, or screenshot unclear."
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                    />
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-light border"
                                        onClick={() => setRejectModal(null)}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-danger fw-semibold"
                                        disabled={busyId === rejectModal.id}
                                    >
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
