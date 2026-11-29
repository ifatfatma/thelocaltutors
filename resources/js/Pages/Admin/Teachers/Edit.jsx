import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import PreferredAreasInput from '../../../Components/PreferredAreasInput';

export default function Edit({ teacher }) {
    const more = teacher?.teachermore || {};
    const [form, setForm] = useState({
        name: teacher?.name || '',
        email: teacher?.email || '',
        mobile: teacher?.mobile || '',
        username: teacher?.username || '',
        password: '',
        is_active: teacher?.is_active !== undefined ? String(teacher.is_active) : '1',
        hourly_rate: more?.hourly_rate !== null && more?.hourly_rate !== undefined && more?.hourly_rate !== ''
            ? String(Number(more.hourly_rate))
            : '',
        is_flying_tutor: Boolean(more?.is_flying_tutor),
        preferred_areas: more?.preferred_areas || '',
    });
    const [image, setImage] = useState(null);
    const [errors, setErrors] = useState({});

    const handleSubmit = (e) => {
        e.preventDefault();
        const data = new FormData();
        data.append('_method', 'PUT');
        Object.keys(form).forEach((k) => {
            if (k === 'password' && !form[k]) return;
            if (typeof form[k] === 'boolean') {
                data.append(k, form[k] ? '1' : '0');
            } else {
                data.append(k, form[k] ?? '');
            }
        });
        if (image) data.append('image', image);

        router.post(`/admin/teacher/${teacher.id}`, data, {
            onError: (errs) => setErrors(errs),
        });
    };

    return (
        <AdminLayout title={`Edit Teacher: ${teacher?.name}`}>
            <Head title={`Edit Teacher: ${teacher?.name}`} />

            <div className="card border-0 shadow-sm rounded-4 p-4">
                <form onSubmit={handleSubmit}>
                    <div className="row g-3 mb-4">
                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Name *</label>
                            <input
                                type="text"
                                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                required
                            />
                            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Email *</label>
                            <input
                                type="email"
                                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                required
                            />
                            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Mobile *</label>
                            <input
                                type="text"
                                className={`form-control ${errors.mobile ? 'is-invalid' : ''}`}
                                value={form.mobile}
                                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                                required
                            />
                            {errors.mobile && <div className="invalid-feedback">{errors.mobile}</div>}
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Username *</label>
                            <input
                                type="text"
                                className={`form-control ${errors.username ? 'is-invalid' : ''}`}
                                value={form.username}
                                onChange={(e) => setForm({ ...form, username: e.target.value })}
                                required
                            />
                            {errors.username && <div className="invalid-feedback">{errors.username}</div>}
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">New Password (leave blank to keep current)</label>
                            <input
                                type="password"
                                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                            />
                            {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Status *</label>
                            <select
                                className="form-select"
                                value={form.is_active}
                                onChange={(e) => setForm({ ...form, is_active: e.target.value })}
                            >
                                <option value="1">Active</option>
                                <option value="0">Inactive</option>
                            </select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label fw-semibold">Change Profile Photo</label>
                            <input
                                type="file"
                                accept="image/*"
                                className="form-control"
                                onChange={(e) => setImage(e.target.files[0])}
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label fw-semibold">Hourly Tuition Fee (₹ / hour)</label>
                            <div className="input-group">
                                <span className="input-group-text">₹</span>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    className={`form-control ${errors.hourly_rate ? 'is-invalid' : ''}`}
                                    placeholder="e.g. 300"
                                    value={form.hourly_rate}
                                    onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                                />
                                <span className="input-group-text">/ hr</span>
                            </div>
                            {errors.hourly_rate && <div className="invalid-feedback d-block">{errors.hourly_rate}</div>}
                        </div>

                        <div className="col-12">
                            <div className="p-3 bg-light rounded-3 border">
                                <div className="form-check form-switch mb-2">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        role="switch"
                                        id="adminEditFlyingTutor"
                                        checked={Boolean(form.is_flying_tutor)}
                                        onChange={(e) => setForm({ ...form, is_flying_tutor: e.target.checked })}
                                    />
                                    <label className="form-check-label fw-semibold" htmlFor="adminEditFlyingTutor">
                                        Available as Flying / Home-Visit Tutor
                                    </label>
                                </div>
                                <label className="form-label small fw-semibold text-secondary mb-1">
                                    Preferred Teaching Areas / Localities
                                </label>
                                <PreferredAreasInput
                                    id="admin-edit-preferred-areas"
                                    value={form.preferred_areas}
                                    onChange={(val) => setForm({ ...form, preferred_areas: val })}
                                    error={errors.preferred_areas}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-primary px-4">
                            Update Teacher
                        </button>
                        <Link href="/admin/teacher" className="btn btn-outline-secondary">
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
