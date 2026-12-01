import React, { useState, useEffect } from 'react';
import { usePage, Link } from '@inertiajs/react';
import TeacherCard from './TeacherCard';
import TeacherLocationMap from './TeacherLocationMap';
import StudentUnlockModal from './StudentUnlockModal';

/**
 * Universal Teacher Profile Pop-up Modal
 * Reusable across Home, SearchResults, Team, and Courses pages.
 * Displays the exact teacher card design requested:
 * - Location strictly limited to State, City, Country (no street/lane/house/pincode)
 * - Beautiful aligned academic details and quote box
 * - Book trial & leave review actions (self-review disabled)
 */
export default function TeacherProfileModal({
    isOpen,
    onClose,
    teacher,
    onBookTrial = null,
    teacherRating = '5',
    setTeacherRating = null,
    teacherReview = '',
    setTeacherReview = null,
    handlePostTeacherReview = null,
    reviewMsg = '',
    submittingReview = false,
}) {
    const { auth } = usePage().props;
    const [showUnlockModal, setShowUnlockModal] = useState(false);
    const [localUnlockState, setLocalUnlockState] = useState(null);

    useEffect(() => {
        setLocalUnlockState(null);
        setShowUnlockModal(false);
    }, [teacher?.id, teacher?.teacher_id, isOpen]);

    if (!isOpen || !teacher) return null;
    const currentUserId = auth?.user?.id ? Number(auth.user.id) : null;
    const currentUserEmail = auth?.user?.email ? auth.user.email.toLowerCase().trim() : null;
    const currentUserName = auth?.user?.name ? auth.user.name.toLowerCase().trim() : null;
    const isAdmin = Boolean(auth?.user?.is_admin);
    const isTeacherUser = Boolean(auth?.user?.is_teacher);
    const isStudentUser = Boolean(auth?.user?.is_student);
    const isGuest = !currentUserId;

    const teacherUserId = teacher.user_id ? Number(teacher.user_id) : null;

    // Only a non-student (Teacher/Admin) whose user_id matches teacher.user_id is viewing their own profile.
    // Never compare currentUserId against teacher.id (teachers.id) or teacher.name, which causes false positives for students!
    const isSelf = Boolean(
        !isStudentUser &&
        currentUserId &&
        teacherUserId &&
        currentUserId === teacherUserId
    );

    const effectiveUnlockStatus =
        localUnlockState?.unlock_status ||
        teacher.unlock_status ||
        ((teacher.is_unlocked === true || teacher.contact_unlocked === true)
            ? 'approved'
            : isGuest
            ? 'guest_locked'
            : 'locked');
    const effectiveUnlockReq = localUnlockState?.unlock_request || teacher.unlock_request || null;

    // For Students, unlock is TRUE ONLY when the backend explicitly verified an approved ₹9 unlock record.
    const isContactUnlocked = isStudentUser
        ? Boolean(
              (teacher.is_unlocked === true || teacher.contact_unlocked === true) &&
              effectiveUnlockStatus === 'approved'
          )
        : Boolean(
              isAdmin ||
              isSelf ||
              teacher.is_unlocked === true ||
              teacher.contact_unlocked === true ||
              effectiveUnlockStatus === 'owner_or_admin'
          );
    const distanceKm = teacher?.distance !== undefined && teacher?.distance !== null
        ? parseFloat(teacher.distance).toFixed(1)
        : null;
    const locationText = teacher?.location_formatted || [teacher?.city, teacher?.state, 'India'].filter(Boolean).join(', ');

    const cleanWhatsapp = (teacher?.whatsapp || teacher?.mobile || '').replace(/\D/g, '');
    const waHref = cleanWhatsapp
        ? `https://wa.me/${cleanWhatsapp.length === 10 ? `91${cleanWhatsapp}` : cleanWhatsapp}?text=${encodeURIComponent(`Hello ${teacher.name || 'Tutor'}, I found your profile on The Local Tutors and would like to discuss classes.`)}`
        : null;

    return (
        <div
            className="modal show d-block"
            tabIndex="-1"
            role="dialog"
            style={{
                backgroundColor: 'rgba(15, 23, 42, 0.72)',
                backdropFilter: 'blur(5px)',
                zIndex: 1060,
                overflowY: 'auto',
            }}
            onClick={onClose}
        >
            <div
                className="modal-dialog modal-dialog-centered modal-lg my-4"
                role="document"
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className="modal-content border-0 rounded-4 shadow-xl overflow-hidden"
                    style={{ backgroundColor: '#ffffff' }}
                >
                    {/* Modal Close Button */}
                    <div className="position-absolute top-0 end-0 m-3" style={{ zIndex: 10 }}>
                        <button
                            type="button"
                            className="btn btn-sm btn-light rounded-circle shadow-xs border d-flex align-items-center justify-content-center"
                            style={{ width: '34px', height: '34px' }}
                            onClick={onClose}
                            aria-label="Close"
                        >
                            <i className="bi bi-x-lg text-dark"></i>
                        </button>
                    </div>

                    {/* The Exact Teacher Card Design */}
                    <div className="p-1">
                        <TeacherCard
                            teacher={teacher}
                            isModal={true}
                            onBookTrial={onBookTrial}
                            onViewProfile={null}
                            onExplore={onBookTrial}
                        />
                    </div>

                    {/* Contact Details & Interactive Tutoring Location Section */}
                    <div className="px-4 pb-2 pt-0">
                        {isContactUnlocked ? (
                            <>
                                {/* Unlocked Direct Contact Banner */}
                                <div
                                    className="card border rounded-4 p-3 mb-3"
                                    style={{ backgroundColor: '#ecfdf5', borderColor: '#86efac' }}
                                >
                                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                                        <span className="fw-bold text-success small d-inline-flex align-items-center gap-1">
                                            <i className="bi bi-unlock-fill"></i>
                                            <span>Full Contact &amp; Live Location Unlocked</span>
                                        </span>
                                        {effectiveUnlockStatus === 'approved' && (
                                            <span className="badge bg-success text-white rounded-pill">
                                                Lifetime Access
                                            </span>
                                        )}
                                    </div>
                                    <div className="row g-2 small">
                                        {teacher.mobile && (
                                            <div className="col-sm-4">
                                                <a
                                                    href={`tel:${teacher.mobile}`}
                                                    className="btn btn-sm btn-success w-100 rounded-pill fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                                                >
                                                    <i className="bi bi-telephone-fill"></i>
                                                    <span>{teacher.mobile}</span>
                                                </a>
                                            </div>
                                        )}
                                        {waHref && (
                                            <div className="col-sm-4">
                                                <a
                                                    href={waHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-sm btn-outline-success bg-white w-100 rounded-pill fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                                                >
                                                    <i className="bi bi-whatsapp"></i>
                                                    <span>WhatsApp</span>
                                                </a>
                                            </div>
                                        )}
                                        {teacher.email && (
                                            <div className="col-sm-4">
                                                <a
                                                    href={`mailto:${teacher.email}`}
                                                    className="btn btn-sm btn-outline-primary bg-white w-100 rounded-pill fw-semibold text-truncate d-inline-flex align-items-center justify-content-center gap-1"
                                                    title={teacher.email}
                                                >
                                                    <i className="bi bi-envelope-fill"></i>
                                                    <span className="text-truncate">{teacher.email}</span>
                                                </a>
                                            </div>
                                        )}
                                        {teacher.full_address && (
                                            <div className="col-12 mt-2 text-dark">
                                                <i className="bi bi-house-door-fill text-success me-1"></i>
                                                <strong>Full Address:</strong> {teacher.full_address}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <TeacherLocationMap teacher={teacher} height="230px" />
                            </>
                        ) : isTeacherUser ? (
                            /* Teachers never see the ₹9 Student Unlock prompt */
                            <div className="card border rounded-4 p-3 mb-3 bg-light">
                                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small">
                                    <span className="fw-semibold text-dark d-inline-flex align-items-center gap-2">
                                        <i className="bi bi-geo-alt-fill text-primary"></i>
                                        <span>General Location: {locationText}</span>
                                    </span>
                                    {distanceKm && (
                                        <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                                            ~{distanceKm} km away
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            /* Locked State for Students & Guests */
                            <div
                                className="card border rounded-4 overflow-hidden mb-3"
                                style={{ borderColor: '#bfdbfe', backgroundColor: '#f8fafc' }}
                            >
                                <div className="card-header bg-white py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom">
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <span className="p-1 px-2 bg-primary-subtle text-primary rounded-pill small fw-bold">
                                            <i className="bi bi-geo-alt-fill me-1"></i>Tutoring Location &amp; Contact
                                        </span>
                                        {distanceKm && (
                                            <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">
                                                <i className="bi bi-compass me-1"></i>~{distanceKm} km away
                                            </span>
                                        )}
                                    </div>
                                    <span className="badge bg-dark-subtle text-dark rounded-pill px-2 py-1 small">
                                        <i className="bi bi-lock-fill me-1"></i>Locked
                                    </span>
                                </div>

                                <div className="p-3 p-md-4 text-center">
                                    <div className="d-flex flex-wrap justify-content-center gap-2 mb-3 small">
                                        <span className="badge bg-white text-secondary border rounded-pill px-3 py-2">
                                            <i className="bi bi-telephone-fill text-muted me-1"></i>Phone: ••••••••••
                                        </span>
                                        <span className="badge bg-white text-secondary border rounded-pill px-3 py-2">
                                            <i className="bi bi-whatsapp text-muted me-1"></i>WhatsApp: ••••••••••
                                        </span>
                                        <span className="badge bg-white text-secondary border rounded-pill px-3 py-2">
                                            <i className="bi bi-envelope-fill text-muted me-1"></i>Email: ••••••@••••
                                        </span>
                                        <span className="badge bg-white text-secondary border rounded-pill px-3 py-2">
                                            <i className="bi bi-map-fill text-muted me-1"></i>Live Map Pin &amp; Directions: Locked
                                        </span>
                                    </div>

                                    <p className="text-secondary small mb-3">
                                        General area: <strong className="text-dark">{locationText}</strong>.{' '}
                                        Unlock this tutor&apos;s direct Phone, WhatsApp, Email, Full Street Address, and Live Map Directions permanently for a one-time fee of <strong>₹9</strong>.
                                    </p>

                                    {isStudentUser ? (
                                        effectiveUnlockStatus === 'pending' ? (
                                            <div className="alert alert-warning border-warning-subtle rounded-3 py-2 px-3 mb-0 small d-inline-flex flex-column align-items-center gap-1">
                                                <span className="fw-bold text-warning-emphasis">
                                                    <i className="bi bi-hourglass-split me-1"></i>
                                                    Payment Submitted — Verification Pending
                                                </span>
                                                {effectiveUnlockReq?.transaction_id && (
                                                    <span className="text-muted">
                                                        UTR: <code>{effectiveUnlockReq.transaction_id}</code>
                                                        {effectiveUnlockReq.created_at ? ` • Submitted ${effectiveUnlockReq.created_at}` : ''}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="d-flex flex-column align-items-center gap-2">
                                                {effectiveUnlockStatus === 'rejected' && effectiveUnlockReq?.rejection_reason && (
                                                    <div className="alert alert-danger py-2 px-3 small rounded-3 mb-1 w-100 text-start">
                                                        <i className="bi bi-x-circle-fill me-1"></i>
                                                        <strong>Previous payment rejected:</strong> {effectiveUnlockReq.rejection_reason}
                                                    </div>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setShowUnlockModal(true)}
                                                    className="btn btn-primary rounded-pill px-4 py-2 fw-bold shadow-sm d-inline-flex align-items-center gap-2"
                                                >
                                                    <i className="bi bi-qr-code-scan"></i>
                                                    <span>
                                                        {effectiveUnlockStatus === 'rejected'
                                                            ? 'Resubmit ₹9 Payment to Unlock'
                                                            : 'Unlock Full Contact & Live Location for ₹9'}
                                                    </span>
                                                </button>
                                            </div>
                                        )
                                    ) : isGuest ? (
                                        <div className="d-flex flex-wrap justify-content-center gap-2">
                                            <Link
                                                href="/login"
                                                className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-xs d-inline-flex align-items-center gap-2"
                                            >
                                                <i className="bi bi-box-arrow-in-right"></i>
                                                <span>Login as Student to Unlock (₹9)</span>
                                            </Link>
                                            <Link
                                                href="/register"
                                                className="btn btn-outline-primary rounded-pill px-3 py-2 fw-semibold"
                                            >
                                                Register as Student
                                            </Link>
                                        </div>
                                    ) : (
                                        <span className="text-muted small">
                                            Contact &amp; live location unlock is available for Student accounts.
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Review Section */}
                    {isSelf ? (
                        /* Self-review is strictly disabled */
                        <div className="px-4 pb-4 pt-1">
                            <div
                                className="p-3 rounded-4 d-flex align-items-center gap-3"
                                style={{
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                }}
                            >
                                <div
                                    className="p-2 bg-primary-subtle text-primary rounded-circle fs-5 d-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{ width: '38px', height: '38px' }}
                                >
                                    <i className="bi bi-person-check-fill"></i>
                                </div>
                                <div>
                                    <h6 className="fw-bold text-dark mb-1" style={{ fontSize: '13px' }}>
                                        Your Educator Profile
                                    </h6>
                                    <p className="text-secondary mb-0 small" style={{ fontSize: '12px' }}>
                                        Self-reviews are disabled. Only other registered students and parents can leave verified reviews for your profile.
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : handlePostTeacherReview ? (
                        /* Only other users can review another user */
                        <div className="px-4 pb-4 pt-1">
                            <div
                                className="p-3 rounded-4"
                                style={{
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid #e2e8f0',
                                }}
                            >
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                    <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                        <i className="bi bi-chat-heart text-primary"></i>
                                        Leave Verified Student / Parent Review
                                    </h6>
                                    {setTeacherRating && (
                                        <select
                                            className="form-select form-select-sm w-auto fw-semibold border rounded-pill"
                                            value={teacherRating}
                                            onChange={(e) => setTeacherRating(e.target.value)}
                                        >
                                            <option value="5">⭐⭐⭐⭐⭐ 5.0 Rating</option>
                                            <option value="4">⭐⭐⭐⭐ 4.0 Rating</option>
                                            <option value="3">⭐⭐⭐ 3.0 Rating</option>
                                            <option value="2">⭐⭐ 2.0 Rating</option>
                                            <option value="1">⭐ 1.0 Rating</option>
                                        </select>
                                    )}
                                </div>

                                {reviewMsg && (
                                    <div className="alert alert-info py-2 px-3 small rounded-3 mb-2">
                                        {reviewMsg}
                                    </div>
                                )}

                                {setTeacherReview && (
                                    <div className="d-flex flex-column gap-2">
                                        <textarea
                                            rows="2"
                                            className="form-control form-control-sm rounded-3"
                                            placeholder={`Share your experience with ${teacher.name || 'this tutor'}...`}
                                            value={teacherReview}
                                            onChange={(e) => setTeacherReview(e.target.value)}
                                        />
                                        <div className="text-end">
                                            <button
                                                type="button"
                                                onClick={handlePostTeacherReview}
                                                disabled={submittingReview}
                                                className="btn btn-dark btn-sm rounded-pill px-4 fw-semibold shadow-xs"
                                            >
                                                {submittingReview ? 'Submitting...' : 'Post Review'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Student ₹9 QR Payment Modal */}
            <StudentUnlockModal
                isOpen={showUnlockModal}
                onClose={() => setShowUnlockModal(false)}
                teacher={teacher}
                upiConfig={teacher?.upi_config}
                onSuccess={(data) => {
                    setLocalUnlockState({
                        unlock_status: data?.unlock_status || 'pending',
                        unlock_request: data?.unlock_request || null,
                    });
                }}
            />
        </div>
    );
}
