import React, { useState } from 'react';
import axios from 'axios';

const STATUS_META = {
    not_submitted: {
        badge: 'bg-secondary-subtle text-secondary border',
        icon: 'bi-shield-exclamation',
        label: 'Not Submitted',
    },
    pending: {
        badge: 'bg-warning-subtle text-warning-emphasis border border-warning',
        icon: 'bi-hourglass-split',
        label: 'Pending Admin Review',
    },
    approved: {
        badge: 'bg-success-subtle text-success border border-success',
        icon: 'bi-patch-check-fill',
        label: 'Verified Educator',
    },
    rejected: {
        badge: 'bg-danger-subtle text-danger border border-danger',
        icon: 'bi-x-circle-fill',
        label: 'Rejected — Action Required',
    },
};

export default function TeacherVerificationCard({ initialVerification = null, compact = false }) {
    const [verif, setVerif] = useState(
        initialVerification || {
            id: null,
            status: 'not_submitted',
            id_doc_type: '',
            has_id_doc: false,
            has_qual_doc: false,
            rejection_reason: null,
            submitted_at: null,
            reviewed_at: null,
            id_doc_url: null,
            qual_doc_url: null,
            id_doc_types: ['Aadhaar Card', 'PAN Card', 'Passport', 'Voter ID', 'Driving License'],
        }
    );

    const [idDocType, setIdDocType] = useState(verif.id_doc_type || 'Aadhaar Card');
    const [idDocFile, setIdDocFile] = useState(null);
    const [qualDocFile, setQualDocFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });
    const [fieldErrors, setFieldErrors] = useState({});

    const statusKey = verif.status || 'not_submitted';
    const meta = STATUS_META[statusKey] || STATUS_META.not_submitted;
    const isApproved = statusKey === 'approved';
    const docTypes = Array.isArray(verif.id_doc_types) && verif.id_doc_types.length > 0
        ? verif.id_doc_types
        : ['Aadhaar Card', 'PAN Card', 'Passport', 'Voter ID', 'Driving License'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });
        setFieldErrors({});
        setSubmitting(true);

        try {
            const fd = new FormData();
            fd.append('id_doc_type', idDocType);
            if (idDocFile) fd.append('id_doc', idDocFile);
            if (qualDocFile) fd.append('qual_doc', qualDocFile);

            const res = await axios.post('/dashboard/verification/submit', fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (res.data?.verification) {
                setVerif(res.data.verification);
            }
            setIdDocFile(null);
            setQualDocFile(null);
            setFeedback({
                type: 'success',
                text: res.data?.message || 'Documents encrypted and submitted for Admin review.',
            });
        } catch (err) {
            const data = err.response?.data || {};
            if (data.errors && typeof data.errors === 'object') {
                setFieldErrors(data.errors);
            }
            setFeedback({
                type: 'danger',
                text: data.message || 'Unable to upload verification documents. Please check file type (PDF/JPG/PNG) and size (max 5 MB).',
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className={`card border rounded-4 shadow-xs overflow-hidden bg-white ${compact ? 'mb-4' : 'mt-4'}`}>
            <div className="card-header bg-light py-3 px-4 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2">
                    <span
                        className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: '36px', height: '36px' }}
                    >
                        <i className="bi bi-shield-lock-fill"></i>
                    </span>
                    <div>
                        <h6 className="fw-bold text-dark mb-0">Document Verification (ID &amp; Qualification)</h6>
                        <div className="small text-muted">
                            Encrypted private storage (AES-256) • Never visible to students or public users
                        </div>
                    </div>
                </div>

                <span className={`badge rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1 ${meta.badge}`}>
                    <i className={`bi ${meta.icon}`}></i>
                    <span>{meta.label}</span>
                </span>
            </div>

            <div className="card-body p-4">
                {/* Privacy Assurance */}
                <div className="alert alert-light border rounded-3 py-2 px-3 small text-secondary mb-3 d-flex align-items-start gap-2">
                    <i className="bi bi-lock-fill text-primary mt-1 flex-shrink-0"></i>
                    <span>
                        <strong>Strict Privacy Guarantee:</strong> Your ID proof and qualification certificate are encrypted at rest in private server storage. Only authorized Administrators and you can view them. Students only see your <strong>Verified Educator</strong> trust badge.
                    </span>
                </div>

                {feedback.text && (
                    <div className={`alert alert-${feedback.type} py-2 px-3 small rounded-3 mb-3`}>
                        {feedback.text}
                    </div>
                )}

                {statusKey === 'rejected' && verif.rejection_reason && (
                    <div className="alert alert-danger border-danger-subtle rounded-3 py-2 px-3 small mb-3">
                        <div className="fw-bold mb-1">
                            <i className="bi bi-exclamation-triangle-fill me-1"></i>
                            Verification Rejected by Admin:
                        </div>
                        <div>{verif.rejection_reason}</div>
                        <div className="text-muted mt-1">Please re-upload clear, valid documents below.</div>
                    </div>
                )}

                {statusKey === 'pending' && (
                    <div className="alert alert-warning border-warning-subtle rounded-3 py-2 px-3 small mb-3">
                        <i className="bi bi-clock-history me-1"></i>
                        <strong>Pending Admin Review:</strong> Submitted on {verif.submitted_at || 'recently'}. You can replace your documents below if needed before approval.
                    </div>
                )}

                {isApproved && (
                    <div className="alert alert-success border-success-subtle rounded-3 py-2 px-3 small mb-3">
                        <i className="bi bi-patch-check-fill me-1"></i>
                        <strong>Documents Verified!</strong> Reviewed on {verif.reviewed_at || 'verified'}. Your public tutor card displays the Verified Educator trust badge.
                    </div>
                )}

                {/* Existing Uploaded Documents (Private Protected Links for Owner Only) */}
                {(verif.has_id_doc || verif.has_qual_doc) && (
                    <div className="d-flex flex-wrap gap-2 mb-3">
                        {verif.has_id_doc && verif.id_doc_url && (
                            <a
                                href={verif.id_doc_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold"
                            >
                                <i className="bi bi-file-earmark-lock2 me-1"></i>
                                View My ID Proof ({verif.id_doc_type || 'ID'})
                            </a>
                        )}
                        {verif.has_qual_doc && verif.qual_doc_url && (
                            <a
                                href={verif.qual_doc_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold"
                            >
                                <i className="bi bi-file-earmark-medical me-1"></i>
                                View My Qualification Proof
                            </a>
                        )}
                    </div>
                )}

                {!isApproved && (
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label small fw-semibold text-secondary">
                                    Government ID Type <span className="text-danger">*</span>
                                </label>
                                <select
                                    className={`form-select ${fieldErrors.id_doc_type ? 'is-invalid' : ''}`}
                                    value={idDocType}
                                    onChange={(e) => setIdDocType(e.target.value)}
                                    required
                                >
                                    {docTypes.map((dt) => (
                                        <option key={dt} value={dt}>{dt}</option>
                                    ))}
                                </select>
                                {fieldErrors.id_doc_type && (
                                    <div className="invalid-feedback d-block">{fieldErrors.id_doc_type[0]}</div>
                                )}
                            </div>

                            <div className="col-md-4">
                                <label className="form-label small fw-semibold text-secondary">
                                    ID Proof File {!verif.has_id_doc && <span className="text-danger">*</span>}
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf,image/jpeg,image/png"
                                    className={`form-control form-control-sm ${fieldErrors.id_doc ? 'is-invalid' : ''}`}
                                    onChange={(e) => setIdDocFile(e.target.files?.[0] || null)}
                                    required={!verif.has_id_doc}
                                />
                                <div className="form-text" style={{ fontSize: '0.72rem' }}>
                                    PDF, JPG, or PNG • Max 5 MB
                                </div>
                                {fieldErrors.id_doc && (
                                    <div className="invalid-feedback d-block">{fieldErrors.id_doc[0]}</div>
                                )}
                            </div>

                            <div className="col-md-4">
                                <label className="form-label small fw-semibold text-secondary">
                                    Qualification Certificate {!verif.has_qual_doc && <span className="text-danger">*</span>}
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf,image/jpeg,image/png"
                                    className={`form-control form-control-sm ${fieldErrors.qual_doc ? 'is-invalid' : ''}`}
                                    onChange={(e) => setQualDocFile(e.target.files?.[0] || null)}
                                    required={!verif.has_qual_doc}
                                />
                                <div className="form-text" style={{ fontSize: '0.72rem' }}>
                                    Degree / Marksheet (PDF, JPG, PNG • Max 5 MB)
                                </div>
                                {fieldErrors.qual_doc && (
                                    <div className="invalid-feedback d-block">{fieldErrors.qual_doc[0]}</div>
                                )}
                            </div>

                            <div className="col-12 d-flex justify-content-end pt-2">
                                <button
                                    type="submit"
                                    className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-xs d-inline-flex align-items-center gap-2"
                                    disabled={submitting}
                                >
                                    <i className="bi bi-shield-check"></i>
                                    <span>
                                        {submitting
                                            ? 'Encrypting & Uploading...'
                                            : statusKey === 'rejected'
                                            ? 'Re-upload Documents for Verification'
                                            : statusKey === 'pending'
                                            ? 'Update Uploaded Documents'
                                            : 'Submit Documents Securely'}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
