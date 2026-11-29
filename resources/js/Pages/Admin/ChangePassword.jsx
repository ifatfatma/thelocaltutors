import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';

export default function ChangePassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/change-password', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AdminLayout title="Change Password">
            <Head title="Change Password - Admin Panel" />

            <div className="row justify-content-center">
                <div className="col-12 col-md-8 col-lg-6">
                    <div className="card border-0 shadow-sm rounded-4">
                        <div className="card-header bg-white border-bottom py-3 px-4 rounded-top-4">
                            <div className="d-flex align-items-center gap-2">
                                <span
                                    className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary"
                                    style={{ width: '38px', height: '38px' }}
                                >
                                    <i className="bi bi-shield-lock-fill fs-5"></i>
                                </span>
                                <div>
                                    <h5 className="mb-0 fw-bold text-dark">Update Admin Password</h5>
                                    <small className="text-muted">Keep your Super Admin account secure with a strong password.</small>
                                </div>
                            </div>
                        </div>

                        <div className="card-body p-4">
                            <form onSubmit={handleSubmit} noValidate>
                                {/* Current Password */}
                                <div className="mb-3">
                                    <label htmlFor="current_password" className="form-label fw-semibold small text-dark">
                                        Current Password <span className="text-danger">*</span>
                                    </label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light">
                                            <i className="bi bi-lock text-muted"></i>
                                        </span>
                                        <input
                                            id="current_password"
                                            type={showCurrent ? 'text' : 'password'}
                                            className={`form-control ${errors.current_password ? 'is-invalid' : ''}`}
                                            value={data.current_password}
                                            onChange={(e) => setData('current_password', e.target.value)}
                                            placeholder="Enter current password"
                                            autoComplete="current-password"
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={() => setShowCurrent(!showCurrent)}
                                            tabIndex={-1}
                                            aria-label="Toggle current password visibility"
                                        >
                                            <i className={`bi ${showCurrent ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                        </button>
                                        {errors.current_password && (
                                            <div className="invalid-feedback">{errors.current_password}</div>
                                        )}
                                    </div>
                                </div>

                                {/* New Password */}
                                <div className="mb-3">
                                    <label htmlFor="password" className="form-label fw-semibold small text-dark">
                                        New Password <span className="text-danger">*</span>
                                    </label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light">
                                            <i className="bi bi-key text-muted"></i>
                                        </span>
                                        <input
                                            id="password"
                                            type={showNew ? 'text' : 'password'}
                                            className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="Enter new password (min 8 characters)"
                                            autoComplete="new-password"
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={() => setShowNew(!showNew)}
                                            tabIndex={-1}
                                            aria-label="Toggle new password visibility"
                                        >
                                            <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                        </button>
                                        {errors.password && (
                                            <div className="invalid-feedback">{errors.password}</div>
                                        )}
                                    </div>
                                    <div className="form-text">Use at least 8 characters with letters, numbers, and symbols.</div>
                                </div>

                                {/* Confirm New Password */}
                                <div className="mb-4">
                                    <label htmlFor="password_confirmation" className="form-label fw-semibold small text-dark">
                                        Confirm New Password <span className="text-danger">*</span>
                                    </label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light">
                                            <i className="bi bi-check2-circle text-muted"></i>
                                        </span>
                                        <input
                                            id="password_confirmation"
                                            type={showConfirm ? 'text' : 'password'}
                                            className={`form-control ${errors.password_confirmation ? 'is-invalid' : ''}`}
                                            value={data.password_confirmation}
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                            placeholder="Re-enter new password"
                                            autoComplete="new-password"
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary"
                                            onClick={() => setShowConfirm(!showConfirm)}
                                            tabIndex={-1}
                                            aria-label="Toggle confirm password visibility"
                                        >
                                            <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                        </button>
                                        {errors.password_confirmation && (
                                            <div className="invalid-feedback">{errors.password_confirmation}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="d-flex justify-content-end gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-light border px-4"
                                        onClick={() => reset()}
                                        disabled={processing}
                                    >
                                        Reset
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary px-4 fw-semibold d-inline-flex align-items-center gap-2"
                                        disabled={processing}
                                    >
                                        {processing && (
                                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                        )}
                                        <span>{processing ? 'Updating...' : 'Update Password'}</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
