import React, { useState, useEffect } from 'react';
import { useForm } from '@inertiajs/react';

export default function TeacherSubscriptionCard({ summary, variant = 'compact' }) {
    if (!summary) return null;

    const isComparison = variant === 'comparison';

    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [previewUrl, setPreviewUrl] = useState(null);

    const basicPlan = summary.plans?.basic || {
        name: 'Basic (Free)',
        price: 0,
        duration_days: 30,
        monthly_demo_limit: 3,
    };

    const premiumPlan = summary.plans?.premium || {
        id: '',
        name: 'Premium',
        price: 499,
        duration_days: 30,
        features: [
            'Unlimited monthly demo requests',
            'Priority / Featured placement in search & PIN code/area results',
            'Verified Premium Tutor badge on profile',
            'Priority student & parent inquiries',
        ],
    };

    const upi = summary.upi || {};
    const upiId = upi.upi_id || 'thelocaltutors@upi';
    const payeeName = upi.payee_name || 'The Local Tutors';
    const amount = Number(premiumPlan.price || 499);
    const durationDays = Number(premiumPlan.duration_days || 30);
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Premium Tutor Plan')}`;
    const qrSrc = upi.qr_image_url
        ? upi.qr_image_url
        : `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(upiUri)}`;

    const { data, setData, post, processing, errors, reset } = useForm({
        plan_id: premiumPlan.id || '',
        utr_number: '',
        payer_upi_or_mobile: '',
        payment_screenshot: null,
    });

    useEffect(() => {
        if (!data.payment_screenshot) {
            setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(data.payment_screenshot);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [data.payment_screenshot]);

    const handleCopyUpi = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(upiId).then(() => {
                setCopiedUpi(true);
                setTimeout(() => setCopiedUpi(false), 2000);
            }).catch(() => {});
        }
    };

    const handleSubmitPayment = (e) => {
        e.preventDefault();
        post('/dashboard/subscription/submit-upi', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset('utr_number', 'payer_upi_or_mobile', 'payment_screenshot');
                setShowUpgradeModal(false);
            },
        });
    };

    const isPremium = Boolean(summary.is_premium);
    const pendingSub = summary.pending_subscription;
    const latestRejected = summary.latest_rejected;
    const used = Number(summary.monthly_demos_used || 0);
    const limit = summary.monthly_demo_limit ?? basicPlan.monthly_demo_limit ?? 3;
    const usagePct = isPremium ? 100 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));

    const premiumBenefits = [
        {
            title: 'Unlimited monthly demo requests',
            sub: 'Never hit the 3/month cap or miss interested students',
        },
        {
            title: 'Priority / Featured placement in search',
            sub: 'Rank higher in PIN code, area, city & subject results',
        },
        {
            title: 'Verified Premium Tutor badge',
            sub: 'Stand out with higher trust on your public profile',
        },
        {
            title: 'Priority student & parent inquiries',
            sub: 'Faster matching and dedicated coordinator support',
        },
    ];

    return (
        <>
            <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
                {/* Header Row: Current Status & Upgrade Trigger */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <div
                            className={`rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 ${
                                isPremium ? 'bg-warning-subtle text-warning-emphasis' : 'bg-primary-subtle text-primary'
                            }`}
                            style={{ width: '48px', height: '48px' }}
                        >
                            <i className={`bi ${isPremium ? 'bi-award-fill' : 'bi-stars'} fs-4`}></i>
                        </div>
                        <div>
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                <h5 className="fw-bold text-dark mb-0">
                                    {isComparison ? 'Tutor Subscription Plans — Basic vs. Premium' : 'Tutor Subscription Plan'}
                                </h5>
                                <span
                                    className={`badge rounded-pill px-3 py-1 fw-semibold ${
                                        isPremium
                                            ? 'bg-warning text-dark'
                                            : 'bg-primary-subtle text-primary border border-primary-subtle'
                                    }`}
                                >
                                    {summary.current_plan_name || (isPremium ? 'Premium' : 'Basic (Free)')}
                                </span>
                                {pendingSub && (
                                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning rounded-pill px-3 py-1 fw-semibold">
                                        <i className="bi bi-hourglass-split me-1"></i>
                                        Pending Admin Verification
                                    </span>
                                )}
                            </div>
                            <p className="text-muted small mb-0">
                                {isPremium && summary.active_subscription
                                    ? `Active from ${summary.active_subscription.starts_at} to ${summary.active_subscription.ends_at} • Unlimited monthly demo requests.`
                                    : isComparison
                                    ? 'Compare Basic (Free) vs. Premium below and upgrade anytime via UPI QR Code.'
                                    : `Basic plan includes up to ${limit} demo requests/month. Upgrade to Premium (₹${amount.toFixed(0)}/${durationDays} days) for unlimited demos.`}
                            </p>
                        </div>
                    </div>

                    {!isPremium && (
                        <button
                            type="button"
                            className={`btn rounded-pill px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 shadow-xs ${
                                pendingSub ? 'btn-outline-warning text-dark' : 'btn-primary'
                            }`}
                            onClick={() => setShowUpgradeModal(true)}
                        >
                            <i className={`bi ${pendingSub ? 'bi-qr-code' : isComparison ? 'bi-qr-code-scan' : 'bi-rocket-takeoff-fill'}`}></i>
                            <span>
                                {pendingSub
                                    ? 'View UPI Details'
                                    : latestRejected
                                    ? 'Resubmit UPI Payment'
                                    : isComparison
                                    ? 'Pay via QR & Upgrade'
                                    : 'Upgrade to Premium'}
                            </span>
                        </button>
                    )}
                </div>

                {/* Live Monthly Demo Usage Bar */}
                <div className="mt-3 pt-3 border-top">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                        <span className="small fw-semibold text-dark">
                            <i className="bi bi-camera-video me-1 text-primary"></i>
                            Monthly Demo Requests Usage
                        </span>
                        <span className={`small fw-bold ${summary.limit_reached ? 'text-danger' : 'text-secondary'}`}>
                            {isPremium
                                ? `${used} used this month • Unlimited`
                                : `${used} / ${limit} used this month (${summary.remaining_demos} remaining)`}
                        </span>
                    </div>
                    {!isPremium && (
                        <div className="progress rounded-pill" style={{ height: '8px' }}>
                            <div
                                className={`progress-bar ${summary.limit_reached ? 'bg-danger' : usagePct >= 66 ? 'bg-warning' : 'bg-primary'}`}
                                role="progressbar"
                                style={{ width: `${usagePct}%` }}
                                aria-valuenow={used}
                                aria-valuemin="0"
                                aria-valuemax={limit}
                            />
                        </div>
                    )}
                </div>

                {/* Limit Reached Warning Banner */}
                {summary.limit_reached && !isPremium && (
                    <div className="alert alert-danger border-danger-subtle rounded-3 mt-3 mb-0 py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2 small">
                        <div>
                            <i className="bi bi-exclamation-octagon-fill me-2"></i>
                            <strong>Monthly Basic demo limit reached ({limit}/month).</strong> Upgrade to Premium to accept unlimited student demo requests.
                        </div>
                        {!pendingSub && (
                            <button
                                type="button"
                                className="btn btn-sm btn-danger rounded-pill px-3 fw-semibold"
                                onClick={() => setShowUpgradeModal(true)}
                            >
                                Upgrade Now
                            </button>
                        )}
                    </div>
                )}

                {/* Pending Verification Notice (shown in compact bar mode) */}
                {!isComparison && pendingSub && (
                    <div className="alert alert-warning border-warning-subtle rounded-3 mt-3 mb-0 py-2 px-3 small">
                        <i className="bi bi-clock-history me-2"></i>
                        <strong>Pending Admin Verification:</strong> Your UPI payment of{' '}
                        <strong>₹{Number(pendingSub.amount_paid || amount).toFixed(0)}</strong> (UTR:{' '}
                        <code>{pendingSub.utr_number}</code>, submitted {pendingSub.created_at}) is under review.
                    </div>
                )}

                {/* Rejection Notice */}
                {latestRejected && (
                    <div className="alert alert-danger border-danger-subtle rounded-3 mt-3 mb-0 py-2 px-3 small">
                        <i className="bi bi-x-circle-fill me-2"></i>
                        <strong>Previous payment request was rejected</strong> (UTR: <code>{latestRejected.utr_number}</code>):{' '}
                        {latestRejected.rejection_reason}
                    </div>
                )}

                {/* Side-by-Side Basic vs. Premium Comparison (Home Page variant only) */}
                {isComparison && (
                <div className="row g-3 mt-2">
                    {/* Basic (Free) Plan Card */}
                    <div className="col-12 col-lg-6">
                        <div
                            className={`h-100 rounded-4 p-4 border d-flex flex-column justify-content-between ${
                                !isPremium ? 'bg-light border-primary-subtle' : 'bg-light border'
                            }`}
                        >
                            <div>
                                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                    <span className="fw-bold fs-5 text-dark">
                                        {basicPlan.name || 'Basic (Free)'}
                                    </span>
                                    {!isPremium && (
                                        <span className="badge bg-primary text-white rounded-pill px-3 py-1 small fw-semibold">
                                            Current Plan
                                        </span>
                                    )}
                                </div>

                                <div className="mb-3">
                                    <span className="fs-3 fw-bold text-dark">₹0</span>
                                    <span className="text-muted small"> / month (Free forever)</span>
                                </div>

                                <ul className="list-unstyled small mb-0 d-flex flex-column gap-2">
                                    <li className="d-flex align-items-start gap-2 text-dark">
                                        <i className="bi bi-check-circle-fill text-primary mt-1 flex-shrink-0"></i>
                                        <span>
                                            <strong>{limit} demo requests / month</strong>{' '}
                                            {!isPremium && (
                                                <span className={`badge ms-1 rounded-pill ${summary.limit_reached ? 'bg-danger-subtle text-danger' : 'bg-white text-secondary border'}`}>
                                                    {used} / {limit} used this month
                                                </span>
                                            )}
                                        </span>
                                    </li>
                                    <li className="d-flex align-items-start gap-2 text-dark">
                                        <i className="bi bi-check-circle-fill text-primary mt-1 flex-shrink-0"></i>
                                        <span>Standard search visibility across subjects &amp; boards</span>
                                    </li>
                                    <li className="d-flex align-items-start gap-2 text-dark">
                                        <i className="bi bi-check-circle-fill text-primary mt-1 flex-shrink-0"></i>
                                        <span>Basic tutor profile, courses &amp; recorded demos</span>
                                    </li>
                                    <li className="d-flex align-items-start gap-2 text-muted">
                                        <i className="bi bi-x-circle text-secondary mt-1 flex-shrink-0"></i>
                                        <span>No unlimited monthly demo requests</span>
                                    </li>
                                    <li className="d-flex align-items-start gap-2 text-muted">
                                        <i className="bi bi-x-circle text-secondary mt-1 flex-shrink-0"></i>
                                        <span>No Featured / Priority placement or Premium badge</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="mt-4 pt-3 border-top">
                                <div className="small text-muted fw-medium">
                                    {!isPremium
                                        ? 'You are currently using the Basic (Free) tier.'
                                        : 'Included automatically as your base tutor account.'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Premium (Paid) Plan Card — "Why Upgrade to Premium?" */}
                    <div className="col-12 col-lg-6">
                        <div
                            className="h-100 rounded-4 p-4 d-flex flex-column justify-content-between position-relative"
                            style={{
                                background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)',
                                border: '2px solid #2563eb',
                            }}
                        >
                            <div>
                                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                                    <span className="fw-bold fs-5 text-dark d-flex align-items-center gap-2">
                                        <i className="bi bi-award-fill text-warning"></i>
                                        <span>{premiumPlan.name || 'Premium'}</span>
                                    </span>
                                    {isPremium ? (
                                        <span className="badge bg-success text-white rounded-pill px-3 py-1 small fw-semibold">
                                            <i className="bi bi-check-circle-fill me-1"></i>Active Plan
                                        </span>
                                    ) : pendingSub ? (
                                        <span className="badge bg-warning text-dark rounded-pill px-3 py-1 small fw-semibold">
                                            <i className="bi bi-hourglass-split me-1"></i>Pending Admin Verification
                                        </span>
                                    ) : (
                                        <span className="badge bg-primary text-white rounded-pill px-3 py-1 small fw-semibold">
                                            Recommended
                                        </span>
                                    )}
                                </div>

                                <div className="mb-3">
                                    <span className="fs-3 fw-bold text-primary">₹{amount.toFixed(0)}</span>
                                    <span className="text-muted small"> / {durationDays} days (One-time UPI payment)</span>
                                </div>

                                <div className="text-uppercase fw-bold text-primary mb-2" style={{ fontSize: '0.73rem', letterSpacing: '0.05em' }}>
                                    Why Upgrade to Premium?
                                </div>

                                <ul className="list-unstyled small mb-0 d-flex flex-column gap-2">
                                    {premiumBenefits.map((benefit, idx) => (
                                        <li key={idx} className="d-flex align-items-start gap-2">
                                            <i className="bi bi-check-circle-fill text-success mt-1 flex-shrink-0"></i>
                                            <div>
                                                <div className="fw-semibold text-dark lh-sm">{benefit.title}</div>
                                                <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                                                    {benefit.sub}
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="mt-4 pt-3 border-top">
                                {isPremium && summary.active_subscription ? (
                                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                        <span className="small fw-semibold text-success">
                                            <i className="bi bi-patch-check-fill me-1"></i>
                                            Valid until {summary.active_subscription.ends_at}
                                        </span>
                                        <span className="badge bg-success-subtle text-success rounded-pill px-3 py-1">
                                            Unlimited Demos Unlocked
                                        </span>
                                    </div>
                                ) : pendingSub ? (
                                    <div className="d-flex flex-column gap-2">
                                        <div className="small text-warning-emphasis bg-warning-subtle border border-warning rounded-3 px-3 py-2">
                                            <i className="bi bi-clock-history me-1"></i>
                                            <strong>Pending Admin Verification:</strong> UTR <code>{pendingSub.utr_number}</code>{' '}
                                            (₹{Number(pendingSub.amount_paid || amount).toFixed(0)}) submitted on {pendingSub.created_at}.
                                        </div>
                                        <button
                                            type="button"
                                            className="btn btn-outline-primary btn-sm rounded-pill fw-semibold w-100"
                                            onClick={() => setShowUpgradeModal(true)}
                                        >
                                            <i className="bi bi-qr-code me-1"></i>
                                            View UPI QR &amp; Payment Details
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn btn-primary rounded-pill px-4 py-2 fw-semibold w-100 d-inline-flex align-items-center justify-content-center gap-2 shadow-xs"
                                        onClick={() => setShowUpgradeModal(true)}
                                    >
                                        <i className="bi bi-qr-code-scan"></i>
                                        <span>{latestRejected ? 'Resubmit UPI Payment & Upgrade' : 'Pay via QR & Upgrade to Premium'}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                )}
            </div>

            {/* Upgrade to Premium — UPI QR & UTR Submission Modal */}
            {showUpgradeModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    role="dialog"
                    style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1060 }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                            <div className="modal-header bg-primary text-white border-0 py-3 px-4">
                                <div>
                                    <h5 className="modal-title fw-bold mb-0">
                                        <i className="bi bi-award-fill me-2"></i>
                                        Upgrade to {premiumPlan.name} Plan
                                    </h5>
                                    <small className="text-white-50">
                                        Pay via UPI QR Code or UPI ID and submit your UTR for quick verification
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close btn-close-white"
                                    onClick={() => setShowUpgradeModal(false)}
                                    aria-label="Close"
                                />
                            </div>

                            <div className="modal-body p-4">
                                <div className="row g-4">
                                    {/* Left Column: Plan Details + UPI QR & ID */}
                                    <div className="col-md-5">
                                        <div className="p-3 bg-light rounded-4 border h-100 text-center">
                                            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-1 mb-2 fw-semibold">
                                                {durationDays} Days Validity
                                            </span>
                                            <h3 className="fw-bold text-dark mb-1">
                                                ₹{amount.toFixed(0)}
                                                <span className="fs-6 text-muted fw-normal"> / {durationDays} days</span>
                                            </h3>

                                            {/* Scannable QR Code */}
                                            <div className="my-3 p-2 bg-white rounded-3 border d-inline-block shadow-2xs">
                                                <img
                                                    src={qrSrc}
                                                    alt="UPI Payment QR Code"
                                                    className="img-fluid"
                                                    style={{ width: '190px', height: '190px', objectFit: 'contain' }}
                                                />
                                            </div>
                                            <div className="small text-muted mb-2">
                                                Scan with GPay, PhonePe, Paytm, or BHIM UPI
                                            </div>

                                            {/* UPI ID with One-Click Copy */}
                                            <div className="input-group input-group-sm mb-3">
                                                <input
                                                    type="text"
                                                    className="form-control text-center fw-semibold bg-white"
                                                    value={upiId}
                                                    readOnly
                                                />
                                                <button
                                                    type="button"
                                                    className={`btn ${copiedUpi ? 'btn-success' : 'btn-outline-primary'}`}
                                                    onClick={handleCopyUpi}
                                                >
                                                    <i className={`bi ${copiedUpi ? 'bi-check2' : 'bi-clipboard'} me-1`}></i>
                                                    {copiedUpi ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>

                                            {/* Plan Features */}
                                            {Array.isArray(premiumPlan.features) && premiumPlan.features.length > 0 && (
                                                <ul className="list-unstyled text-start small text-secondary mb-0">
                                                    {premiumPlan.features.map((feat, idx) => (
                                                        <li key={idx} className="mb-1 d-flex align-items-start gap-2">
                                                            <i className="bi bi-check-circle-fill text-success mt-1 flex-shrink-0"></i>
                                                            <span>{feat}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right Column: Payment Confirmation Form (or Pending Status Summary) */}
                                    <div className="col-md-7">
                                        {pendingSub ? (
                                            <div className="p-4 bg-warning-subtle border border-warning rounded-4 h-100 d-flex flex-column justify-content-center">
                                                <div className="d-flex align-items-center gap-2 mb-2 text-warning-emphasis">
                                                    <i className="bi bi-hourglass-split fs-4"></i>
                                                    <h6 className="fw-bold mb-0">Pending Admin Verification</h6>
                                                </div>
                                                <p className="small text-dark mb-3">
                                                    You have already submitted your UPI payment confirmation. Our admin team is verifying your transaction and will activate your Premium plan shortly.
                                                </p>
                                                <div className="bg-white rounded-3 p-3 border small mb-3">
                                                    <div className="mb-1">
                                                        <span className="text-muted">Plan:</span>{' '}
                                                        <strong>{pendingSub.plan_name}</strong>
                                                    </div>
                                                    <div className="mb-1">
                                                        <span className="text-muted">Amount:</span>{' '}
                                                        <strong>₹{Number(pendingSub.amount_paid || amount).toFixed(0)}</strong>
                                                    </div>
                                                    <div className="mb-1">
                                                        <span className="text-muted">UTR / Transaction ID:</span>{' '}
                                                        <code className="fw-bold text-dark">{pendingSub.utr_number}</code>
                                                    </div>
                                                    <div>
                                                        <span className="text-muted">Submitted On:</span>{' '}
                                                        <span>{pendingSub.created_at}</span>
                                                    </div>
                                                </div>
                                                <div className="text-end">
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary rounded-pill px-4 fw-semibold"
                                                        onClick={() => setShowUpgradeModal(false)}
                                                    >
                                                        Close
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <form onSubmit={handleSubmitPayment} noValidate>
                                                <h6 className="fw-bold text-dark mb-3">
                                                    Step 2: Submit Payment Confirmation
                                                </h6>

                                                <div className="mb-3">
                                                    <label className="form-label small fw-semibold text-dark">
                                                        UPI Transaction ID / UTR Number <span className="text-danger">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${errors.utr_number ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. 432198765432"
                                                        value={data.utr_number}
                                                        onChange={(e) => setData('utr_number', e.target.value)}
                                                        required
                                                    />
                                                    {errors.utr_number && (
                                                        <div className="invalid-feedback">{errors.utr_number}</div>
                                                    )}
                                                </div>

                                                <div className="mb-3">
                                                    <label className="form-label small fw-semibold text-dark">
                                                        Payer UPI ID or Mobile <span className="text-muted fw-normal">(optional)</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${errors.payer_upi_or_mobile ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. yourname@okicici or 98XXXXXXXX"
                                                        value={data.payer_upi_or_mobile}
                                                        onChange={(e) => setData('payer_upi_or_mobile', e.target.value)}
                                                    />
                                                    {errors.payer_upi_or_mobile && (
                                                        <div className="invalid-feedback">{errors.payer_upi_or_mobile}</div>
                                                    )}
                                                </div>

                                                <div className="mb-3">
                                                    <label className="form-label small fw-semibold text-dark">
                                                        Payment Screenshot <span className="text-danger">*</span>
                                                    </label>
                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/png,image/webp"
                                                        className={`form-control ${errors.payment_screenshot ? 'is-invalid' : ''}`}
                                                        onChange={(e) => setData('payment_screenshot', e.target.files?.[0] || null)}
                                                        required
                                                    />
                                                    <div className="form-text small">JPG, PNG, or WEBP (max 4 MB).</div>
                                                    {errors.payment_screenshot && (
                                                        <div className="invalid-feedback d-block">{errors.payment_screenshot}</div>
                                                    )}
                                                    {previewUrl && (
                                                        <div className="mt-2 p-2 border rounded-3 bg-light text-center">
                                                            <img
                                                                src={previewUrl}
                                                                alt="Payment screenshot preview"
                                                                className="img-fluid rounded"
                                                                style={{ maxHeight: '150px', objectFit: 'contain' }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="d-flex justify-content-end gap-2 mt-4">
                                                    <button
                                                        type="button"
                                                        className="btn btn-light border px-4"
                                                        onClick={() => setShowUpgradeModal(false)}
                                                        disabled={processing}
                                                    >
                                                        Cancel
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        className="btn btn-primary px-4 fw-semibold d-inline-flex align-items-center gap-2"
                                                        disabled={processing}
                                                    >
                                                        {processing && (
                                                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                        )}
                                                        <span>{processing ? 'Submitting...' : 'Submit for Verification'}</span>
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
