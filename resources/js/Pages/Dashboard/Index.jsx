import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import FrontLayout from '../../Layouts/FrontLayout';
import TeacherSubscriptionCard from '../../Components/TeacherSubscriptionCard';
import TeacherVerificationCard from '../../Components/TeacherVerificationCard';

export default function Index({ stats = { enrolled: 0, favourites: 0, searches: 0 }, subscriptionSummary = null, teacherVerification = null, studentUnlocks = [] }) {
    const { auth } = usePage().props;
    const user = auth?.user || {};

    const isAdmin = Boolean(
        user.is_admin ||
        user.type === 'admin' ||
        user.roles?.includes('Super Admin') ||
        user.roles?.includes('Admin')
    );
    const isTeacher = Boolean(!isAdmin && (user.is_teacher || user.type === 'teacher'));
    const isInstitution = Boolean(
        !isAdmin && (
            user.is_institution ||
            ['institution', 'coaching_institute', 'school', 'college', 'university'].includes(user.type)
        )
    );
    const canManageTeaching = isTeacher || isAdmin;
    const isStudent = Boolean(!isAdmin && !isTeacher && !isInstitution);
    const unlocksList = Array.isArray(studentUnlocks) ? studentUnlocks : [];

    const institutionLinks = isInstitution
        ? [
              {
                  title: 'Institution Dashboard',
                  desc: 'Manage your institution profile, programs & fees, campus facilities, gallery photos, brochure PDF, map pin, and student admission inquiries.',
                  href: '/dashboard/institution',
                  icon: 'bi-building-gear',
                  color: 'primary',
                  badge: 'Institution Portal',
              },
          ]
        : [];

    const teacherLinks = canManageTeaching
        ? [
              {
                  title: 'My Offered Courses & Add Course',
                  desc: 'Create academic courses or batch programs, set your fees with transparent 5% platform commission, and manage enrollments.',
                  href: '/dashboard/courses',
                  icon: 'bi-journal-plus',
                  color: 'primary',
                  badge: 'Teacher Portal',
              },
              {
                  title: 'Recorded Demo Sessions',
                  desc: 'Submit and manage sample teaching video previews for interested students and parents.',
                  href: '/dashboard/demos',
                  icon: 'bi-camera-video-fill',
                  color: 'primary',
                  badge: 'Teacher Portal',
              },
          ]
        : [];

    const commonLinks = [
        {
            title: 'Edit Profile',
            desc: canManageTeaching
                ? 'Update your contact information, location, and teaching profile details.'
                : isInstitution
                ? 'Update your representative account details, designation, desk contact, and inquiry alerts.'
                : 'Update your personal details, email, mobile number, and profile photo.',
            href: '/editprofile',
            icon: 'bi-pencil-square',
            color: 'primary',
        },
        {
            title: 'Change Password',
            desc: 'Keep your account secure by periodically updating your password.',
            href: '/changepassword',
            icon: 'bi-key-fill',
            color: 'warning',
        },
        ...(!isInstitution
            ? [
                  {
                      title: 'Saved Courses',
                      desc: 'Access bookmarked courses that you are interested in.',
                      href: '/myfavouritecourses',
                      icon: 'bi-heart-fill',
                      color: 'danger',
                  },
                  {
                      title: 'My Enrolled Courses',
                      desc: 'View courses you have joined and check your enrollment status.',
                      href: '/mycourses',
                      icon: 'bi-mortarboard-fill',
                      color: 'success',
                  },
              ]
            : []),
        {
            title: 'Search History',
            desc: 'Review and re-run your previous teacher and tutor searches.',
            href: '/searchhistory',
            icon: 'bi-clock-history',
            color: 'info',
        },
    ];

    const quickLinks = [...institutionLinks, ...teacherLinks, ...commonLinks];

    return (
        <FrontLayout>
            <Head title="Account Dashboard" />

            <div className="bg-primary text-white py-5">
                <div className="container">
                    <div className="d-flex align-items-center gap-3">
                        <div className="btn btn-light rounded-circle p-3 text-primary fs-3">
                            <i className="bi bi-person-fill"></i>
                        </div>
                        <div>
                            <span className="badge bg-white text-primary mb-1 text-uppercase">
                                {user.type || 'Member'}
                            </span>
                            <h2 className="fw-bold mb-0">Welcome, {user.name}!</h2>
                            <p className="text-white-50 mb-0 small">{user.email || user.mobile}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container py-5">
                {/* Super Admin Access Banner */}
                {(user.type === 'admin' || user.roles?.includes('Super Admin') || user.roles?.includes('Admin')) && (
                    <div className="card border-0 bg-primary-subtle rounded-4 p-4 mb-4 border border-primary-subtle shadow-sm">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div className="d-flex align-items-center gap-3">
                                <div className="p-3 bg-primary text-white rounded-circle fs-3 d-flex align-items-center justify-content-center" style={{ width: '56px', height: '56px' }}>
                                    <i className="bi bi-shield-lock-fill"></i>
                                </div>
                                <div>
                                    <div className="d-flex align-items-center gap-2 mb-1">
                                        <h5 className="fw-bold text-dark mb-0">Super Admin Control Center</h5>
                                        <span className="badge bg-primary text-white rounded-pill px-2 py-1 small">Admin Privileges</span>
                                    </div>
                                    <p className="text-secondary small mb-0">
                                        You are currently logged in with Super Administrator privileges. Access the full admin management panel to manage teachers, courses, inquiries, demo submissions, reviews, and settings.
                                    </p>
                                </div>
                            </div>
                            <Link href="/admin/home" className="btn btn-primary-gradient rounded-pill px-4 py-2 fw-semibold shadow-xs">
                                <i className="bi bi-speedometer2 me-2"></i>Open Full Admin Panel &rarr;
                            </Link>
                        </div>
                    </div>
                )}

                {/* Teacher-Only Compact One-Line Subscription Bar (Never visible to Students) */}
                {isTeacher && subscriptionSummary && (
                    <TeacherSubscriptionCard summary={subscriptionSummary} variant="compact" />
                )}

                {/* Teacher-Only Encrypted Document Verification Card (Never visible to Students) */}
                {isTeacher && teacherVerification && (
                    <TeacherVerificationCard initialVerification={teacherVerification} compact={true} />
                )}

                <div className="row g-4">
                    {quickLinks.map((item, idx) => (
                        <div key={idx} className="col-md-6 col-lg-4">
                            <Link
                                href={item.href}
                                className="card h-100 border-0 shadow-sm rounded-4 p-4 text-decoration-none hover-shadow transition"
                            >
                                <div className="d-flex align-items-center justify-content-between mb-3">
                                    <div className={`text-${item.color} fs-2`}>
                                        <i className={`bi ${item.icon}`}></i>
                                    </div>
                                    {item.badge && (
                                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-1 small fw-semibold">
                                            {item.badge}
                                        </span>
                                    )}
                                </div>
                                <h5 className="fw-bold text-dark mb-2">{item.title}</h5>
                                <p className="text-muted small mb-0">{item.desc}</p>
                            </Link>
                        </div>
                    ))}
                </div>

                {/* Student-Only: Unlocked Tutors & ₹9 Contact Unlock Requests */}
                {isStudent && (
                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden mt-5">
                        <div className="card-header bg-white py-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
                            <div>
                                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                    <i className="bi bi-unlock-fill text-primary"></i>
                                    <span>Unlocked Tutors &amp; Contact Requests (₹9)</span>
                                </h5>
                                <p className="text-muted small mb-0">
                                    View your ₹9 tutor contact &amp; live location unlock requests and access unlocked phone, WhatsApp, address, and map directions.
                                </p>
                            </div>
                            <Link href="/search" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">
                                <i className="bi bi-search me-1"></i>Browse Tutors
                            </Link>
                        </div>

                        {unlocksList.length === 0 ? (
                            <div className="p-4 text-center text-muted small">
                                <i className="bi bi-geo-alt fs-2 d-block mb-2 opacity-50"></i>
                                You haven&apos;t unlocked any tutor contact details yet. Open any tutor profile in Search to unlock their full contact &amp; live location for ₹9.
                            </div>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-hover align-middle mb-0">
                                    <thead className="table-light small text-uppercase text-muted">
                                        <tr>
                                            <th className="ps-4">Tutor</th>
                                            <th>Status &amp; Payment</th>
                                            <th>Unlocked Contact &amp; Address</th>
                                            <th className="text-end pe-4">Quick Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {unlocksList.map((item) => {
                                            const isApproved = item.status === 'approved';
                                            const waDigits = (item.whatsapp || item.mobile || '').replace(/\D/g, '');
                                            const waUrl = waDigits
                                                ? `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}`
                                                : null;
                                            return (
                                                <tr key={item.id}>
                                                    <td className="ps-4">
                                                        <div className="fw-bold text-dark">{item.teacher_name}</div>
                                                        {item.teacher_subjects && (
                                                            <div className="small text-muted text-truncate" style={{ maxWidth: '220px' }}>
                                                                {item.teacher_subjects}
                                                            </div>
                                                        )}
                                                        {(item.teacher_city || item.teacher_state) && (
                                                            <div className="small text-secondary">
                                                                <i className="bi bi-geo-alt me-1"></i>
                                                                {[item.teacher_city, item.teacher_state].filter(Boolean).join(', ')}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span
                                                            className={`badge rounded-pill px-3 py-1 text-capitalize ${
                                                                isApproved
                                                                    ? 'bg-success-subtle text-success border border-success'
                                                                    : item.status === 'rejected'
                                                                    ? 'bg-danger-subtle text-danger border border-danger'
                                                                    : 'bg-warning-subtle text-warning-emphasis border border-warning'
                                                            }`}
                                                        >
                                                            {isApproved ? 'Approved (Lifetime)' : item.status === 'rejected' ? 'Rejected' : 'Pending Verification'}
                                                        </span>
                                                        <div className="small text-muted mt-1">
                                                            ₹{Number(item.amount || 9).toFixed(0)} &bull; UTR: <code>{item.transaction_id}</code>
                                                        </div>
                                                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                                            {item.created_at}
                                                        </div>
                                                        {item.status === 'rejected' && item.rejection_reason && (
                                                            <div className="small text-danger mt-1">{item.rejection_reason}</div>
                                                        )}
                                                    </td>
                                                    <td className="small">
                                                        {isApproved ? (
                                                            <div className="d-flex flex-column gap-1">
                                                                {item.mobile && (
                                                                    <div>
                                                                        <i className="bi bi-telephone-fill text-success me-1"></i>
                                                                        <a href={`tel:${item.mobile}`} className="text-dark fw-semibold text-decoration-none">
                                                                            {item.mobile}
                                                                        </a>
                                                                    </div>
                                                                )}
                                                                {item.email && (
                                                                    <div>
                                                                        <i className="bi bi-envelope-fill text-primary me-1"></i>
                                                                        <a href={`mailto:${item.email}`} className="text-secondary text-decoration-none">
                                                                            {item.email}
                                                                        </a>
                                                                    </div>
                                                                )}
                                                                {item.full_address && (
                                                                    <div className="text-secondary" style={{ maxWidth: '280px' }}>
                                                                        <i className="bi bi-house-door-fill text-muted me-1"></i>
                                                                        {item.full_address}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted">
                                                                <i className="bi bi-lock-fill me-1"></i>
                                                                Unlocks once Admin verifies your ₹9 payment
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="text-end pe-4">
                                                        {isApproved ? (
                                                            <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                                                                {item.mobile && (
                                                                    <a
                                                                        href={`tel:${item.mobile}`}
                                                                        className="btn btn-sm btn-success rounded-pill px-2 py-1"
                                                                        title="Call Tutor"
                                                                    >
                                                                        <i className="bi bi-telephone-fill"></i>
                                                                    </a>
                                                                )}
                                                                {waUrl && (
                                                                    <a
                                                                        href={waUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="btn btn-sm btn-outline-success rounded-pill px-2 py-1"
                                                                        title="Chat on WhatsApp"
                                                                    >
                                                                        <i className="bi bi-whatsapp"></i>
                                                                    </a>
                                                                )}
                                                                {item.directions_url && (
                                                                    <a
                                                                        href={item.directions_url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="btn btn-sm btn-outline-primary rounded-pill px-3 py-1 fw-semibold"
                                                                    >
                                                                        <i className="bi bi-cursor-fill me-1"></i>Directions
                                                                    </a>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted small">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </FrontLayout>
    );
}
