import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import StudentProfileSummaryCard from '../../../Components/StudentProfileSummaryCard';

export default function Show({ user }) {
    const roles = user?.roles ? user.roles.map((r) => r.name || r) : [];
    const isStudent = (user?.type || '').toLowerCase() === 'student' || Boolean(user?.student_profile);
    const fullAddress = [user?.address, user?.area, user?.city, user?.state, user?.pincode]
        .filter((v) => v && String(v).trim() !== '' && String(v).trim() !== '0')
        .join(', ');

    return (
        <AdminLayout title={`User Details: ${user?.name}`}>
            <Head title={`User: ${user?.name}`} />

            <div className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4">
                <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                    <h5 className="mb-0 fw-bold">User Account Details</h5>
                    <div className="d-flex gap-2">
                        <Link href={`/admin/users/${user?.id}/edit`} className="btn btn-sm btn-outline-primary">
                            <i className="bi bi-pencil-square me-1"></i>Edit User
                        </Link>
                        <Link href="/admin/users" className="btn btn-sm btn-secondary">
                            &larr; Back
                        </Link>
                    </div>
                </div>

                <div className="card-body p-4">
                    <div className="row g-4 align-items-center mb-4">
                        <div className="col-auto">
                            <img
                                src={user?.image ? `/user/${user.image}` : '/front/img/noprofileimage.png'}
                                onError={(e) => { e.target.src = '/front/img/noprofileimage.png'; }}
                                alt={user?.name}
                                className="rounded-circle shadow-sm border"
                                style={{ width: '96px', height: '96px', objectFit: 'cover' }}
                            />
                        </div>
                        <div className="col">
                            <h4 className="fw-bold text-dark mb-1">{user?.name}</h4>
                            <p className="text-muted mb-2">
                                {user?.email || '--'} &bull; {user?.mobile || '--'}
                            </p>
                            <div className="d-flex flex-wrap gap-2">
                                {user?.type && (
                                    <span className="badge bg-primary-subtle text-primary text-uppercase">
                                        {user.type}
                                    </span>
                                )}
                                {roles.map((r, idx) => (
                                    <span key={idx} className="badge bg-secondary-subtle text-secondary">
                                        {r}
                                    </span>
                                ))}
                                <span className={`badge ${user?.is_active == 1 ? 'bg-success' : 'bg-secondary'}`}>
                                    {user?.is_active == 1 ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-bordered mb-0">
                            <tbody>
                                <tr>
                                    <th className="table-light" style={{ width: '220px' }}>Username</th>
                                    <td>{user?.username || '--'}</td>
                                </tr>
                                <tr>
                                    <th className="table-light">Residential Address</th>
                                    <td>{fullAddress || '--'}</td>
                                </tr>
                                <tr>
                                    <th className="table-light">Registered On</th>
                                    <td>
                                        {user?.created_at
                                            ? new Date(user.created_at).toLocaleDateString('en-IN', {
                                                  day: '2-digit',
                                                  month: 'short',
                                                  year: 'numeric',
                                              })
                                            : '--'}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {isStudent && (
                <StudentProfileSummaryCard
                    student={user}
                    profile={user?.student_profile}
                    title="Student Academic Background & Tuition Preferences"
                />
            )}
        </AdminLayout>
    );
}
