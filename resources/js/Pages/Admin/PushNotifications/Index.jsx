import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function PushNotificationsIndex({
    configStatus = {},
    stats = {},
    subscribedUsers = [],
    history = [],
}) {
    const { firebasePush } = usePage().props;
    const [browserPermission, setBrowserPermission] = useState(
        typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
    );
    const [sendingTest, setSendingTest] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        target_audience: 'all',
        target_user_id: '',
        title: '',
        body: '',
        click_url: '/',
    });

    useEffect(() => {
        const handleStatusChange = (e) => {
            if (e?.detail?.permission) {
                setBrowserPermission(e.detail.permission);
            } else if (typeof window !== 'undefined' && 'Notification' in window) {
                setBrowserPermission(Notification.permission);
            }
            router.reload({ only: ['stats', 'subscribedUsers'] });
        };
        window.addEventListener('tlt-push-status-changed', handleStatusChange);
        return () => window.removeEventListener('tlt-push-status-changed', handleStatusChange);
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/push-notifications/send', {
            preserveScroll: true,
            onSuccess: () => reset('title', 'body'),
        });
    };

    const handleSendTest = () => {
        setSendingTest(true);
        router.post(
            '/admin/push-notifications/test',
            {},
            {
                preserveScroll: true,
                onFinish: () => setSendingTest(false),
            }
        );
    };

    const handleRequestBrowserPermission = () => {
        window.dispatchEvent(new CustomEvent('tlt-request-push-permission'));
    };

    const audienceBadge = (aud) => {
        const map = {
            all: 'bg-primary',
            students: 'bg-info text-dark',
            teachers: 'bg-success',
            institutions: 'bg-warning text-dark',
            user: 'bg-secondary',
        };
        return map[aud] || 'bg-secondary';
    };

    const statusBadge = (status) => {
        if (status === 'sent') return 'bg-success';
        if (status === 'partial') return 'bg-warning text-dark';
        return 'bg-danger';
    };

    return (
        <AdminLayout title="Firebase Push Notifications">
            <Head title="Firebase Push Notifications" />

            {/* Configuration Status & Quick Actions */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted small fw-semibold">Web Push SDK (.env)</span>
                                <span className={`badge ${configStatus.web_configured ? 'bg-success' : 'bg-warning text-dark'}`}>
                                    {configStatus.web_configured ? 'Configured' : 'Keys Needed'}
                                </span>
                            </div>
                            <p className="small text-muted mb-2">
                                Project ID: <strong>{configStatus.project_id || 'Not set'}</strong>
                            </p>
                            {firebasePush?.enabled && browserPermission !== 'granted' && browserPermission !== 'unsupported' && (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary w-100 fw-semibold"
                                    onClick={handleRequestBrowserPermission}
                                >
                                    <i className="bi bi-bell-fill me-1"></i> Enable on This Browser
                                </button>
                            )}
                            {browserPermission === 'granted' && (
                                <span className="badge bg-success-subtle text-success border border-success-subtle">
                                    <i className="bi bi-check-circle-fill me-1"></i> This browser is subscribed
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="text-muted small fw-semibold">Server FCM HTTP v1</span>
                                <span className={`badge ${configStatus.server_configured ? 'bg-success' : 'bg-warning text-dark'}`}>
                                    {configStatus.server_configured ? 'Connected' : 'Service Account Needed'}
                                </span>
                            </div>
                            <p className="small text-muted mb-2">
                                Source: <strong>{configStatus.credentials_source === 'service_account_json' ? 'Service Account JSON' : configStatus.credentials_source === 'env_variables' ? '.env Variables' : 'Not configured'}</strong>
                            </p>
                            <button
                                type="button"
                                className="btn btn-sm btn-primary w-100 fw-semibold"
                                onClick={handleSendTest}
                                disabled={sendingTest || !configStatus.server_configured}
                            >
                                {sendingTest ? 'Sending Test...' : (
                                    <>
                                        <i className="bi bi-send-check me-1"></i> Send Test Push to Myself ({stats.my_devices || 0} device)
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm h-100 rounded-4">
                        <div className="card-body">
                            <div className="text-muted small fw-semibold mb-2">Active Subscribed Devices</div>
                            <div className="fs-3 fw-bold text-primary mb-2">{stats.total_active || 0}</div>
                            <div className="d-flex flex-wrap gap-2 small">
                                <span className="badge bg-light text-dark border">Students: {stats.students || 0}</span>
                                <span className="badge bg-light text-dark border">Teachers: {stats.teachers || 0}</span>
                                <span className="badge bg-light text-dark border">Institutions: {stats.institutions || 0}</span>
                                <span className="badge bg-light text-dark border">Guests: {stats.guests || 0}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {(!configStatus.web_configured || !configStatus.server_configured) && (
                <div className="alert alert-warning border-0 shadow-sm rounded-4 mb-4">
                    <h6 className="fw-bold mb-1">
                        <i className="bi bi-info-circle-fill me-2"></i>Complete Firebase Setup to Start Sending Push Notifications
                    </h6>
                    <p className="small mb-0">
                        Add your Firebase Web App keys (<code>FIREBASE_API_KEY</code>, <code>FIREBASE_PROJECT_ID</code>, <code>FIREBASE_MESSAGING_SENDER_ID</code>, <code>FIREBASE_APP_ID</code>, <code>FIREBASE_VAPID_KEY</code>) to <code>.env</code> and place your Firebase Service Account JSON file at <code>storage/app/firebase-credentials.json</code>, then run <code>php artisan config:clear</code>.
                    </p>
                </div>
            )}

            <div className="row g-4">
                {/* Compose Broadcast Form */}
                <div className="col-lg-5">
                    <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-header bg-white border-bottom py-3">
                            <h6 className="fw-bold mb-0">
                                <i className="bi bi-megaphone-fill text-primary me-2"></i>
                                Send Push Notification
                            </h6>
                        </div>
                        <div className="card-body">
                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Target Audience</label>
                                    <select
                                        className={`form-select ${errors.target_audience ? 'is-invalid' : ''}`}
                                        value={data.target_audience}
                                        onChange={(e) => setData('target_audience', e.target.value)}
                                    >
                                        <option value="all">All Subscribed Devices ({stats.total_active || 0})</option>
                                        <option value="students">Students Only ({stats.students || 0})</option>
                                        <option value="teachers">Teachers / Tutors Only ({stats.teachers || 0})</option>
                                        <option value="institutions">Institutions Only ({stats.institutions || 0})</option>
                                        <option value="user">Specific User</option>
                                    </select>
                                    {errors.target_audience && <div className="invalid-feedback">{errors.target_audience}</div>}
                                </div>

                                {data.target_audience === 'user' && (
                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold">Select Subscribed User</label>
                                        <select
                                            className={`form-select ${errors.target_user_id ? 'is-invalid' : ''}`}
                                            value={data.target_user_id}
                                            onChange={(e) => setData('target_user_id', e.target.value)}
                                            required
                                        >
                                            <option value="">-- Choose a user --</option>
                                            {subscribedUsers.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.name} ({u.email}) — {u.type}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.target_user_id && <div className="invalid-feedback">{errors.target_user_id}</div>}
                                    </div>
                                )}

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Notification Title *</label>
                                    <input
                                        type="text"
                                        className={`form-control ${errors.title ? 'is-invalid' : ''}`}
                                        placeholder="e.g., New Verified Tutors Near You!"
                                        maxLength={150}
                                        value={data.title}
                                        onChange={(e) => setData('title', e.target.value)}
                                        required
                                    />
                                    {errors.title && <div className="invalid-feedback">{errors.title}</div>}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Message Body *</label>
                                    <textarea
                                        className={`form-control ${errors.body ? 'is-invalid' : ''}`}
                                        rows={4}
                                        maxLength={500}
                                        placeholder="Write a concise, clear message..."
                                        value={data.body}
                                        onChange={(e) => setData('body', e.target.value)}
                                        required
                                    />
                                    {errors.body && <div className="invalid-feedback">{errors.body}</div>}
                                </div>

                                <div className="mb-4">
                                    <label className="form-label small fw-semibold">Click Destination URL (Optional)</label>
                                    <input
                                        type="text"
                                        className={`form-control ${errors.click_url ? 'is-invalid' : ''}`}
                                        placeholder="/search?lookingfor=tutor or https://..."
                                        value={data.click_url}
                                        onChange={(e) => setData('click_url', e.target.value)}
                                    />
                                    {errors.click_url && <div className="invalid-feedback">{errors.click_url}</div>}
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary w-100 py-2 fw-semibold"
                                    disabled={processing}
                                >
                                    {processing ? 'Sending Notification...' : (
                                        <>
                                            <i className="bi bi-send-fill me-2"></i>Send Push Notification
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* History Table */}
                <div className="col-lg-7">
                    <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
                            <h6 className="fw-bold mb-0">
                                <i className="bi bi-clock-history text-primary me-2"></i>
                                Recent Push Notification History
                            </h6>
                            <span className="badge bg-light text-dark border">{history.length} recent</span>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0 small">
                                <thead className="table-light">
                                    <tr>
                                        <th>Notification</th>
                                        <th>Audience</th>
                                        <th>Delivery</th>
                                        <th>Status</th>
                                        <th>Sent At</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="text-center text-muted py-4">
                                                No push notifications have been sent yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        history.map((item) => (
                                            <tr key={item.id}>
                                                <td>
                                                    <div className="fw-semibold text-dark">{item.title}</div>
                                                    <div className="text-muted text-truncate" style={{ maxWidth: '240px' }} title={item.body}>
                                                        {item.body}
                                                    </div>
                                                    {item.error_summary && (
                                                        <div className="text-danger mt-1" style={{ fontSize: '0.72rem' }}>
                                                            {item.error_summary}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className={`badge ${audienceBadge(item.target_audience)} text-capitalize`}>
                                                        {item.target_audience}
                                                    </span>
                                                    {item.target_user && (
                                                        <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                                                            {item.target_user}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="fw-semibold text-success">{item.sent_count}</span>
                                                    <span className="text-muted"> / {item.total_tokens}</span>
                                                </td>
                                                <td>
                                                    <span className={`badge ${statusBadge(item.status)} text-capitalize`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td className="text-muted text-nowrap">{item.created_at}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
