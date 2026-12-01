import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function StudentUnlockModal({
    isOpen,
    onClose,
    teacher,
    upiConfig = null,
    onSuccess = null,
}) {
    const [transactionId, setTransactionId] = useState('');
    const [payerUpi, setPayerUpi] = useState('');
    const [screenshot, setScreenshot] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        if (!screenshot) {
            setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(screenshot);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [screenshot]);

    useEffect(() => {
        if (isOpen) {
            setErrorMsg('');
            setFieldErrors({});
        }
    }, [isOpen, teacher?.id]);

    if (!isOpen || !teacher) return null;

    const teacherName = teacher.name || teacher.user?.name || 'Verified Educator';
    const teacherId = teacher.teacher_id || teacher.tid || teacher.id;
    const upiId = upiConfig?.upi_id || 'thelocaltutors@upi';
    const payeeName = upiConfig?.payee_name || 'The Local Tutors';
    const amount = Number(upiConfig?.amount || 9);
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Unlock ${teacherName}`)}`;
    const qrSrc = upiConfig?.qr_image_url
        ? upiConfig.qr_image_url
        : `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(upiUri)}`;

    const handleCopyUpi = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(upiId).then(() => {
                setCopiedUpi(true);
                setTimeout(() => setCopiedUpi(false), 2000);
            }).catch(() => {});
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setFieldErrors({});

        if (!transactionId.trim() || transactionId.trim().length < 6) {
            setFieldErrors({ transaction_id: ['Please enter a valid UTR / Transaction ID (at least 6 characters).'] });
            return;
        }

        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('teacher_id', String(teacherId));
            fd.append('transaction_id', transactionId.trim());
            if (payerUpi.trim()) {
                fd.append('payer_upi_or_mobile', payerUpi.trim());
            }
            if (screenshot) {
                fd.append('payment_screenshot', screenshot);
            }

            const res = await axios.post('/dashboard/teacher-unlock/submit', fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            setTransactionId('');
            setPayerUpi('');
            setScreenshot(null);
            if (onSuccess) {
                onSuccess(res.data);
            }
            onClose();
        } catch (err) {
            const data = err.response?.data || {};
            if (data.errors && typeof data.errors === 'object') {
                setFieldErrors(data.errors);
            }
            setErrorMsg(data.message || 'Unable to submit payment details. Please check your inputs and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="modal show d-block"
            tabIndex="-1"
            role="dialog"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)', backdropFilter: 'blur(4px)', zIndex: 1080, overflowY: 'auto' }}
            onClick={onClose}
        >
            <div
                className="modal-dialog modal-dialog-centered modal-lg my-4"
                role="document"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-content border-0 rounded-4 shadow-xl overflow-hidden">
                    <div className="modal-header bg-primary text-white py-3 px-4">
                        <div>
                            <h5 className="modal-title fw-bold mb-0 d-flex align-items-center gap-2">
                                <i className="bi bi-qr-code-scan"></i>
                                <span>Unlock Contact &amp; Live Location — ₹{amount.toFixed(0)}</span>
                            </h5>
                            <div className="small text-white-50">
                                One-time ₹{amount.toFixed(0)} payment for permanent access to <strong>{teacherName}</strong>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="btn-close btn-close-white"
                            onClick={onClose}
                            aria-label="Close"
                        />
                    </div>

                    <div className="modal-body p-4">
                        {errorMsg && (
                            <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                {errorMsg}
                            </div>
                        )}

                        <div className="row g-4 align-items-start">
                            {/* Left: QR Code & UPI Instructions (reused from Teacher Subscription flow) */}
                            <div className="col-md-5 text-center">
                                <div className="p-3 rounded-4 border bg-light">
                                    <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 mb-2 fw-bold">
                                        Pay ₹{amount.toFixed(0)} via UPI / QR
                                    </span>
                                    <div className="bg-white p-2 rounded-3 border d-inline-block my-2 shadow-xs">
                                        <img
                                            src={qrSrc}
                                            alt="UPI Payment QR Code"
                                            className="img-fluid"
                                            style={{ width: '190px', height: '190px', objectFit: 'contain' }}
                                        />
                                    </div>
                                    <div className="small fw-bold text-dark mt-1">{payeeName}</div>
                                    <div className="d-flex align-items-center justify-content-center gap-2 mt-1">
                                        <code className="bg-white border rounded px-2 py-1 small text-dark">{upiId}</code>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-primary rounded-pill px-2 py-0"
                                            onClick={handleCopyUpi}
                                        >
                                            {copiedUpi ? 'Copied!' : 'Copy'}
                                        </button>
                                    </div>
                                    <div className="text-muted mt-2" style={{ fontSize: '0.73rem' }}>
                                        Scan using GPay, PhonePe, Paytm, or BHIM UPI and pay <strong>₹{amount.toFixed(0)}</strong>.
                                    </div>
                                </div>
                            </div>

                            {/* Right: Transaction Proof Form */}
                            <div className="col-md-7">
                                <form onSubmit={handleSubmit}>
                                    <div className="p-3 rounded-3 bg-primary-subtle bg-opacity-50 border border-primary-subtle mb-3 small">
                                        <div className="fw-bold text-dark mb-1">
                                            <i className="bi bi-unlock-fill text-primary me-1"></i>
                                            What you unlock permanently for {teacherName}:
                                        </div>
                                        <ul className="mb-0 ps-3 text-secondary">
                                            <li>Direct Mobile &amp; WhatsApp Number</li>
                                            <li>Email Address &amp; Full Street Address</li>
                                            <li>Exact Live Map Pin &amp; Google Maps Directions</li>
                                        </ul>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-bold text-dark">
                                            UTR / UPI Transaction ID <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control ${fieldErrors.transaction_id ? 'is-invalid' : ''}`}
                                            placeholder="e.g. 423189012345"
                                            value={transactionId}
                                            onChange={(e) => setTransactionId(e.target.value)}
                                            required
                                        />
                                        {fieldErrors.transaction_id && (
                                            <div className="invalid-feedback d-block">{fieldErrors.transaction_id[0]}</div>
                                        )}
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Your UPI ID or Mobile Used (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g. name@okaxis or 9876543210"
                                            value={payerUpi}
                                            onChange={(e) => setPayerUpi(e.target.value)}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Payment Screenshot (Optional, JPG/PNG/WEBP, max 4MB)
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className={`form-control form-control-sm ${fieldErrors.payment_screenshot ? 'is-invalid' : ''}`}
                                            onChange={(e) => setScreenshot(e.target.files?.[0] || null)}
                                        />
                                        {fieldErrors.payment_screenshot && (
                                            <div className="invalid-feedback d-block">{fieldErrors.payment_screenshot[0]}</div>
                                        )}
                                        {previewUrl && (
                                            <div className="mt-2">
                                                <img
                                                    src={previewUrl}
                                                    alt="Screenshot preview"
                                                    className="rounded border"
                                                    style={{ maxHeight: '110px', objectFit: 'contain' }}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="d-flex align-items-center justify-content-end gap-2 pt-2 border-top">
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary rounded-pill px-4"
                                            onClick={onClose}
                                            disabled={submitting}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-primary rounded-pill px-4 fw-semibold shadow-xs"
                                            disabled={submitting}
                                        >
                                            {submitting ? 'Submitting...' : `Submit ₹${amount.toFixed(0)} Payment`}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
