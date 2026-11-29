import React from 'react';

function calculateAge(dob) {
    if (!dob) return null;
    const birthDate = new Date(dob);
    if (Number.isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age >= 0 && age <= 120 ? age : null;
}

export default function StudentProfileSummaryCard({
    student = null,
    profile = null,
    title = 'Academic Background & Tuition Preferences',
    className = '',
}) {
    const userObj = student || {};
    const sp = profile || userObj.student_profile || userObj.studentProfile || {};

    const subjectsList = (Array.isArray(sp.subjects_needed)
        ? sp.subjects_needed
        : String(sp.subjects_needed || '').split(',')
    )
        .map((s) => String(s || '').trim())
        .filter(Boolean);

    const locationParts = [
        userObj.area,
        userObj.city,
        userObj.state,
        userObj.pincode ? `PIN ${userObj.pincode}` : null,
    ].filter((p) => p && String(p).trim() !== '' && String(p).trim() !== '0');
    const locationText = locationParts.join(', ');

    const age = calculateAge(sp.date_of_birth);

    const hasAnyAcademicData = Boolean(
        sp.current_class_or_course ||
        sp.board_or_university ||
        sp.school_college_name ||
        subjectsList.length > 0 ||
        sp.learning_goal ||
        sp.preferred_mode ||
        sp.preferred_timings ||
        sp.preferred_tutor_gender ||
        sp.guardian_name ||
        sp.guardian_phone ||
        sp.learning_notes ||
        sp.gender ||
        sp.date_of_birth
    );

    return (
        <div className={`card border rounded-4 shadow-xs overflow-hidden bg-white ${className}`}>
            <div className="card-header bg-primary-subtle bg-opacity-50 border-bottom py-3 px-3 px-md-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                    <span
                        className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: '32px', height: '32px' }}
                    >
                        <i className="bi bi-mortarboard-fill"></i>
                    </span>
                    <div>
                        <h6 className="fw-bold text-dark mb-0">{title}</h6>
                        {userObj.name && (
                            <div className="small text-secondary">
                                {userObj.name}
                                {sp.gender ? ` • ${sp.gender}` : ''}
                                {age !== null ? ` • ${age} yrs` : ''}
                            </div>
                        )}
                    </div>
                </div>

                <div className="d-flex flex-wrap gap-1">
                    {sp.current_class_or_course && (
                        <span className="badge rounded-pill bg-primary text-white px-2 py-1">
                            {sp.current_class_or_course}
                        </span>
                    )}
                    {sp.board_or_university && (
                        <span className="badge rounded-pill bg-light text-dark border px-2 py-1">
                            {sp.board_or_university}
                        </span>
                    )}
                </div>
            </div>

            <div className="card-body p-3 p-md-4">
                {!hasAnyAcademicData && !locationText ? (
                    <div className="text-muted small py-2 d-flex align-items-center gap-2">
                        <i className="bi bi-info-circle text-secondary"></i>
                        <span>This student has not filled out their academic background and tuition preferences yet.</span>
                    </div>
                ) : (
                    <div className="row g-3">
                        {/* Academic Background Column */}
                        <div className="col-md-6">
                            <div className="p-3 rounded-3 h-100" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                                <div className="small fw-bold text-uppercase text-primary mb-2 d-flex align-items-center gap-1" style={{ letterSpacing: '0.03em' }}>
                                    <i className="bi bi-book-half"></i>
                                    <span>Academic Background</span>
                                </div>
                                <dl className="row mb-0 small g-2">
                                    <dt className="col-5 text-muted fw-semibold">Class / Course</dt>
                                    <dd className="col-7 text-dark fw-semibold mb-0">{sp.current_class_or_course || '--'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">Board / Univ.</dt>
                                    <dd className="col-7 text-dark mb-0">{sp.board_or_university || '--'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">School / College</dt>
                                    <dd className="col-7 text-dark mb-0">{sp.school_college_name || '--'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">Learning Goal</dt>
                                    <dd className="col-7 text-dark mb-0">{sp.learning_goal || '--'}</dd>

                                    <dt className="col-12 text-muted fw-semibold mt-2">Subjects Needed</dt>
                                    <dd className="col-12 mb-0">
                                        {subjectsList.length > 0 ? (
                                            <div className="d-flex flex-wrap gap-1">
                                                {subjectsList.map((sub) => (
                                                    <span
                                                        key={sub}
                                                        className="badge rounded-pill bg-primary-subtle text-primary border border-primary-subtle fw-semibold"
                                                    >
                                                        {sub}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-muted">--</span>
                                        )}
                                    </dd>
                                </dl>
                            </div>
                        </div>

                        {/* Tuition Preferences & Location Column */}
                        <div className="col-md-6">
                            <div className="p-3 rounded-3 h-100" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                                <div className="small fw-bold text-uppercase text-primary mb-2 d-flex align-items-center gap-1" style={{ letterSpacing: '0.03em' }}>
                                    <i className="bi bi-sliders"></i>
                                    <span>Tuition Preferences &amp; Location</span>
                                </div>
                                <dl className="row mb-0 small g-2">
                                    <dt className="col-5 text-muted fw-semibold">Preferred Mode</dt>
                                    <dd className="col-7 text-dark fw-semibold mb-0">{sp.preferred_mode || '--'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">Timings</dt>
                                    <dd className="col-7 text-dark mb-0">{sp.preferred_timings || '--'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">Tutor Gender</dt>
                                    <dd className="col-7 text-dark mb-0">{sp.preferred_tutor_gender || 'Any'}</dd>

                                    <dt className="col-5 text-muted fw-semibold">Location / Area</dt>
                                    <dd className="col-7 text-dark mb-0">{locationText || '--'}</dd>

                                    {(sp.guardian_name || sp.guardian_phone) && (
                                        <>
                                            <dt className="col-5 text-muted fw-semibold">Guardian</dt>
                                            <dd className="col-7 text-dark mb-0">
                                                {sp.guardian_name || 'Parent/Guardian'}
                                                {sp.guardian_phone && (
                                                    <span className="d-block text-muted">
                                                        <i className="bi bi-telephone me-1"></i>
                                                        {sp.guardian_phone}
                                                    </span>
                                                )}
                                            </dd>
                                        </>
                                    )}
                                </dl>
                            </div>
                        </div>

                        {/* Learning Notes */}
                        {sp.learning_notes && (
                            <div className="col-12">
                                <div
                                    className="p-3 rounded-3 small"
                                    style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}
                                >
                                    <div className="fw-bold text-dark mb-1 d-flex align-items-center gap-1">
                                        <i className="bi bi-journal-text text-warning"></i>
                                        <span>Learning Notes &amp; Requirements</span>
                                    </div>
                                    <div className="text-secondary" style={{ whiteSpace: 'pre-line' }}>
                                        {sp.learning_notes}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
