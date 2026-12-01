import React, { useState, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthLayout from '../../Layouts/AuthLayout';
import axios from 'axios';

export default function Login({ isAdminLogin = false }) {
    const { flash } = usePage().props;
    // Default to Password Login on /admin/login, Email OTP on /login
    const [authMode, setAuthMode] = useState(isAdminLogin ? 'password' : 'email_otp');

    // Email OTP Login State
    const [otpEmail, setOtpEmail] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [otpRemember, setOtpRemember] = useState(false);
    const [cooldown, setCooldown] = useState(0);

    // Password Login State
    const [pwdForm, setPwdForm] = useState({
        user_mobile: '',
        user_password: '',
        rememberme: false,
    });
    const [showPassword, setShowPassword] = useState(false);

    // General status (hydrate from Laravel session flash messages on logout / session timeout)
    const [errors, setErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState(flash?.error || '');
    const [successMsg, setSuccessMsg] = useState(flash?.success || flash?.message || '');
    const [loading, setLoading] = useState(false);

    // Inline Registration Email OTP Verification (for unverified accounts returning after browser close)
    const [verifyFlow, setVerifyFlow] = useState({
        active: false,
        email: '',
        maskedEmail: '',
        otp: '',
        otpSent: false,
        cooldown: 0,
        loading: false,
    });

    useEffect(() => {
        if (verifyFlow.cooldown <= 0) return;
        const timer = setInterval(() => {
            setVerifyFlow((prev) => (prev.cooldown > 0 ? { ...prev, cooldown: prev.cooldown - 1 } : prev));
        }, 1000);
        return () => clearInterval(timer);
    }, [verifyFlow.cooldown]);

    const handleResendVerificationOtp = async (e) => {
        if (e) e.preventDefault();
        const target = (verifyFlow.email || '').trim();
        if (!target) {
            setErrorMsg('Please enter your registered email address or mobile number.');
            return;
        }
        setVerifyFlow((prev) => ({ ...prev, loading: true }));
        setErrorMsg('');
        setSuccessMsg('');
        try {
            const res = await axios.post('/auth/register-email-otp/resend', { email: target });
            setVerifyFlow((prev) => ({
                ...prev,
                loading: false,
                otpSent: true,
                email: res.data?.email || prev.email,
                maskedEmail: res.data?.masked_email || prev.maskedEmail || target,
                cooldown: res.data?.cooldown || 60,
            }));
            setSuccessMsg(res.data?.message || 'A new 6-digit verification code has been sent to your email.');
        } catch (err) {
            const data = err.response?.data || {};
            setVerifyFlow((prev) => ({
                ...prev,
                loading: false,
                cooldown: data.cooldown || prev.cooldown,
            }));
            setErrorMsg(data.message || 'Unable to resend verification OTP. Please check your email.');
        }
    };

    const handleCompleteRegistrationVerify = async (e) => {
        e.preventDefault();
        const cleanOtp = (verifyFlow.otp || '').replace(/\D/g, '');
        if (cleanOtp.length !== 6) {
            setErrorMsg('Please enter the complete 6-digit verification code.');
            return;
        }
        setVerifyFlow((prev) => ({ ...prev, loading: true }));
        setErrorMsg('');
        setSuccessMsg('');
        try {
            const res = await axios.post('/RegisterPostOtp', {
                email: verifyFlow.email,
                otp: cleanOtp,
            });
            const verifiedEmail = verifyFlow.email;
            setVerifyFlow({
                active: false,
                email: '',
                maskedEmail: '',
                otp: '',
                otpSent: false,
                cooldown: 0,
                loading: false,
            });
            if (verifiedEmail) {
                setOtpEmail(verifiedEmail);
                setPwdForm((prev) => ({ ...prev, user_mobile: prev.user_mobile || verifiedEmail }));
            }
            setSuccessMsg(res.data?.message || 'Email verified successfully! Your account is now active — please sign in below.');
        } catch (err) {
            setVerifyFlow((prev) => ({ ...prev, loading: false }));
            setErrorMsg(err.response?.data?.message || 'Invalid or expired verification code. Please try again.');
        }
    };

    useEffect(() => {
        if (flash?.error) setErrorMsg(flash.error);
        if (flash?.success || flash?.message) setSuccessMsg(flash.success || flash.message);
    }, [flash]);

    // Coordinate tracking
    useEffect(() => {
        if (navigator.geolocation && !localStorage.getItem('user_lat')) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    localStorage.setItem('user_lat', pos.coords.latitude.toFixed(6));
                    localStorage.setItem('user_lng', pos.coords.longitude.toFixed(6));
                },
                () => {},
                { timeout: 6000 }
            );
        }
    }, []);

    // Cooldown timer effect
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    // Switch tabs & clear alerts
    const handleSwitchMode = (mode) => {
        setAuthMode(mode);
        setErrorMsg('');
        setSuccessMsg('');
        setErrors({});
    };

    // 1. Email OTP - Request OTP
    const handleSendOtp = async (e) => {
        if (e) e.preventDefault();
        if (!otpEmail) {
            setErrorMsg('Please enter your registered email address.');
            return;
        }

        setLoading(true);
        setErrorMsg('');
        setSuccessMsg('');

        try {
            const res = await axios.post('/auth/email-otp/send', {
                email: otpEmail,
                action: 'login',
            });
            setLoading(false);
            setOtpSent(true);
            setCooldown(res.data.cooldown || 60);
            setSuccessMsg(res.data.message || 'A 6-digit code has been sent to your email.');
        } catch (err) {
            setLoading(false);
            if (err.response?.status === 429) {
                setCooldown(err.response.data.cooldown || 30);
                setErrorMsg(err.response.data.message);
            } else if (err.response?.status === 403 && err.response?.data?.requires_verification) {
                setErrorMsg(err.response.data.message);
                setVerifyFlow((prev) => ({
                    ...prev,
                    active: true,
                    email: err.response.data.email || otpEmail,
                    maskedEmail: err.response.data.masked_email || otpEmail,
                    otp: '',
                    otpSent: false,
                }));
            } else {
                setErrorMsg(err.response?.data?.message || 'Failed to send OTP. Please check your email.');
            }
        }
    };

    // 2. Email OTP - Verify & Sign In
    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        if (!otpCode || otpCode.length !== 6) {
            setErrorMsg('Please enter the complete 6-digit verification code.');
            return;
        }

        setLoading(true);
        setErrorMsg('');
        setSuccessMsg('');

        try {
            const payload = {
                email: otpEmail,
                otp: otpCode,
                rememberme: otpRemember,
                latitude: localStorage.getItem('user_lat') || '',
                longitude: localStorage.getItem('user_lng') || '',
            };
            const res = await axios.post('/auth/email-otp/login', payload);
            setSuccessMsg(res.data.message || 'Signed in successfully! Redirecting...');
            const targetUrl = res.data.redirect_url || (res.data.is_admin ? '/admin/home' : '/dashboard');
            setTimeout(() => {
                window.location.href = targetUrl;
            }, 800);
        } catch (err) {
            setLoading(false);
            setErrorMsg(err.response?.data?.message || 'Verification failed. Please check the code.');
        }
    };

    // 3. Password Login Handler
    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});
        setErrorMsg('');
        setSuccessMsg('');

        try {
            const payload = {
                ...pwdForm,
                latitude: localStorage.getItem('user_lat') || '',
                longitude: localStorage.getItem('user_lng') || '',
            };
            const res = await axios.post('/LoginPost', payload);
            setSuccessMsg(res.data.message || 'Login successful! Redirecting...');
            const targetUrl = res.data.redirect_url || (res.data.is_admin ? '/admin/home' : '/dashboard');
            setTimeout(() => {
                window.location.href = targetUrl;
            }, 800);
        } catch (err) {
            setLoading(false);
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || {});
            } else if (err.response?.status === 403 && err.response?.data?.requires_verification) {
                setErrorMsg(err.response.data.message || 'Your account is not verified yet.');
                setVerifyFlow((prev) => ({
                    ...prev,
                    active: true,
                    email: err.response.data.email || pwdForm.user_mobile,
                    maskedEmail: err.response.data.masked_email || pwdForm.user_mobile,
                    otp: '',
                    otpSent: false,
                }));
            } else if (err.response?.status === 400 || err.response?.status === 403) {
                setErrorMsg(err.response.data.message || 'Invalid credentials');
            } else {
                setErrorMsg('Something went wrong. Please check your credentials and try again.');
            }
        }
    };

    return (
        <AuthLayout title="Welcome Back" subtitle="Sign in to your account with secure Email OTP">
            <Head title="Sign In" />

            {/* Mode Selector Tabs */}
            <div className="d-flex p-1 bg-light rounded-3 mb-4 border">
                <button
                    type="button"
                    className={`btn flex-fill py-2 fw-semibold border-0 ${
                        authMode === 'email_otp' ? 'btn-white shadow-sm text-primary' : 'text-muted'
                    }`}
                    style={{ backgroundColor: authMode === 'email_otp' ? '#fff' : 'transparent' }}
                    onClick={() => handleSwitchMode('email_otp')}
                >
                    <i className="bi bi-envelope-check-fill me-1"></i> Email OTP Login
                </button>
                <button
                    type="button"
                    className={`btn flex-fill py-2 fw-semibold border-0 ${
                        authMode === 'password' ? 'btn-white shadow-sm text-primary' : 'text-muted'
                    }`}
                    style={{ backgroundColor: authMode === 'password' ? '#fff' : 'transparent' }}
                    onClick={() => handleSwitchMode('password')}
                >
                    <i className="bi bi-key-fill me-1"></i> Password Login
                </button>
            </div>

            {successMsg && (
                <div className="alert alert-success d-flex align-items-center mb-3">
                    <i className="bi bi-check-circle-fill me-2 fs-5 flex-shrink-0"></i>
                    <div>{successMsg}</div>
                </div>
            )}

            {errorMsg && (
                <div className="alert alert-danger d-flex align-items-center mb-4">
                    <i className="bi bi-exclamation-triangle-fill me-2 fs-5 flex-shrink-0"></i>
                    <div>{errorMsg}</div>
                </div>
            )}

            {/* INLINE REGISTRATION EMAIL VERIFICATION PANEL (for unverified accounts) */}
            {verifyFlow.active && (
                <div className="card border border-warning rounded-4 bg-warning-subtle bg-opacity-25 p-3 mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-bold text-dark small d-flex align-items-center gap-1">
                            <i className="bi bi-envelope-exclamation-fill text-warning"></i>
                            <span>Complete Registration Email Verification</span>
                        </span>
                        <button
                            type="button"
                            className="btn-close"
                            style={{ fontSize: '0.65rem' }}
                            aria-label="Close"
                            onClick={() => setVerifyFlow((prev) => ({ ...prev, active: false }))}
                        />
                    </div>

                    <div className="mb-2">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                            Registered Email or 10-Digit Mobile
                        </label>
                        <div className="input-group input-group-sm">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Enter registered email or mobile"
                                value={verifyFlow.email}
                                onChange={(e) => setVerifyFlow((prev) => ({ ...prev, email: e.target.value }))}
                            />
                            <button
                                type="button"
                                className="btn btn-primary fw-semibold"
                                onClick={handleResendVerificationOtp}
                                disabled={verifyFlow.loading || verifyFlow.cooldown > 0}
                            >
                                {verifyFlow.loading
                                    ? 'Sending...'
                                    : verifyFlow.cooldown > 0
                                    ? `Wait ${verifyFlow.cooldown}s`
                                    : verifyFlow.otpSent
                                    ? 'Resend OTP'
                                    : 'Send OTP'}
                            </button>
                        </div>
                    </div>

                    <form onSubmit={handleCompleteRegistrationVerify} className="mt-2">
                        <label className="form-label small fw-semibold text-secondary mb-1">
                            Enter 6-Digit Email Verification OTP
                        </label>
                        <div className="input-group input-group-sm">
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength="6"
                                className="form-control fw-bold text-center"
                                style={{ letterSpacing: '0.35rem' }}
                                placeholder="000000"
                                value={verifyFlow.otp}
                                onChange={(e) => setVerifyFlow((prev) => ({ ...prev, otp: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                            />
                            <button
                                type="submit"
                                className="btn btn-success fw-semibold"
                                disabled={verifyFlow.loading || verifyFlow.otp.length !== 6}
                            >
                                Verify &amp; Activate
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* EMAIL OTP LOGIN TAB (DEFAULT) */}
            {authMode === 'email_otp' && (
                <div>
                    {!otpSent ? (
                        <form onSubmit={handleSendOtp} noValidate>
                            <div className="mb-4">
                                <label htmlFor="otpEmail" className="form-label fw-semibold">
                                    Email Address <span className="text-danger">*</span>
                                </label>
                                <div className="input-group">
                                    <span className="input-group-text bg-white">
                                        <i className="bi bi-envelope"></i>
                                    </span>
                                    <input
                                        type="email"
                                        id="otpEmail"
                                        className="form-control"
                                        placeholder="Enter your registered email address"
                                        value={otpEmail}
                                        onChange={(e) => setOtpEmail(e.target.value)}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="form-text small text-muted mt-2">
                                    We'll email you a secure 6-digit verification code to sign in instantly.
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary w-100 py-2 fw-semibold"
                                disabled={loading || !otpEmail || cooldown > 0}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                        Sending Code...
                                    </>
                                ) : cooldown > 0 ? (
                                    `Wait ${cooldown}s to Request New Code`
                                ) : (
                                    'Send Verification Code'
                                )}
                            </button>
                            {cooldown > 0 && otpEmail && (
                                <button
                                    type="button"
                                    onClick={() => { setOtpSent(true); setErrorMsg(''); }}
                                    className="btn btn-outline-primary w-100 py-2 mt-2 fw-semibold"
                                >
                                    Enter Already Sent Code
                                </button>
                            )}
                        </form>
                    ) : (
                        <form onSubmit={handleVerifyOtp} noValidate>
                            <div className="mb-3">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label htmlFor="otpCode" className="form-label fw-semibold mb-0">
                                        6-Digit Verification Code <span className="text-danger">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => { setOtpSent(false); setOtpCode(''); setErrorMsg(''); setSuccessMsg(''); }}
                                        className="btn btn-link p-0 text-decoration-none small text-muted"
                                    >
                                        Change Email
                                    </button>
                                </div>
                                <div className="input-group">
                                    <span className="input-group-text bg-white">
                                        <i className="bi bi-shield-check"></i>
                                    </span>
                                    <input
                                        type="text"
                                        id="otpCode"
                                        maxLength="6"
                                        className="form-control text-center fs-4 fw-bold letter-spacing-2"
                                        style={{ letterSpacing: '6px' }}
                                        placeholder="000000"
                                        value={otpCode}
                                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="d-flex justify-content-between align-items-center mt-2">
                                    <span className="small text-muted">Sent to: <strong>{otpEmail}</strong></span>
                                    {cooldown > 0 ? (
                                        <span className="small text-muted">
                                            Resend in <strong>{cooldown}s</strong>
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleSendOtp}
                                            disabled={loading}
                                            className="btn btn-link p-0 text-decoration-none small fw-semibold text-primary"
                                        >
                                            Resend Code
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="mb-4 form-check">
                                <input
                                    type="checkbox"
                                    className="form-check-input"
                                    id="otpRemember"
                                    checked={otpRemember}
                                    onChange={(e) => setOtpRemember(e.target.checked)}
                                />
                                <label className="form-check-label text-muted small" htmlFor="otpRemember">
                                    Remember me on this device
                                </label>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary w-100 py-2 fw-semibold mb-2"
                                disabled={loading || otpCode.length !== 6}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                        Verifying...
                                    </>
                                ) : (
                                    'Verify & Sign In'
                                )}
                            </button>
                        </form>
                    )}
                </div>
            )}

            {/* PASSWORD LOGIN TAB */}
            {authMode === 'password' && (
                <form onSubmit={handlePasswordSubmit} noValidate>
                    <div className="mb-3">
                        <label htmlFor="user_mobile" className="form-label fw-semibold">
                            Email Address <span className="text-danger">*</span>
                        </label>
                        <div className="input-group">
                            <span className="input-group-text bg-white">
                                <i className="bi bi-envelope"></i>
                            </span>
                            <input
                                type="text"
                                id="user_mobile"
                                className={`form-control ${errors.user_mobile ? 'is-invalid' : ''}`}
                                placeholder="Enter your registered email"
                                value={pwdForm.user_mobile}
                                onChange={(e) => setPwdForm({ ...pwdForm, user_mobile: e.target.value })}
                                required
                            />
                            {errors.user_mobile && (
                                <div className="invalid-feedback">{errors.user_mobile[0]}</div>
                            )}
                        </div>
                    </div>

                    <div className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                            <label htmlFor="user_password" className="form-label fw-semibold mb-0">
                                Password <span className="text-danger">*</span>
                            </label>
                            <Link href="/forgotpassword" className="text-decoration-none small text-primary fw-medium">
                                Forgot password?
                            </Link>
                        </div>
                        <div className="input-group mt-2">
                            <span className="input-group-text bg-white">
                                <i className="bi bi-lock"></i>
                            </span>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="user_password"
                                className={`form-control ${errors.user_password ? 'is-invalid' : ''}`}
                                placeholder="Enter your password"
                                value={pwdForm.user_password}
                                onChange={(e) => setPwdForm({ ...pwdForm, user_password: e.target.value })}
                                required
                            />
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label="Toggle password visibility"
                            >
                                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                            </button>
                            {errors.user_password && (
                                <div className="invalid-feedback">{errors.user_password[0]}</div>
                            )}
                        </div>
                    </div>

                    <div className="mb-4 form-check">
                        <input
                            type="checkbox"
                            className="form-check-input"
                            id="rememberme"
                            checked={pwdForm.rememberme}
                            onChange={(e) => setPwdForm({ ...pwdForm, rememberme: e.target.checked })}
                        />
                        <label className="form-check-label text-muted small" htmlFor="rememberme">
                            Remember me on this device
                        </label>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary w-100 py-2 fw-semibold"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Signing In...
                            </>
                        ) : (
                            'Sign In with Password'
                        )}
                    </button>
                </form>
            )}

            {/* CONTINUE WITH GOOGLE (Non-Admin Login) */}
            {!isAdminLogin && (
                <div className="mt-4">
                    <div className="d-flex align-items-center my-3">
                        <hr className="flex-grow-1 m-0" />
                        <span className="px-3 text-muted small fw-medium">or continue with</span>
                        <hr className="flex-grow-1 m-0" />
                    </div>
                    <a
                        href="/auth/google/redirect"
                        className="btn btn-light border w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 shadow-sm text-dark"
                        style={{ backgroundColor: '#ffffff' }}
                    >
                        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                        </svg>
                        <span>Continue with Google (Gmail)</span>
                    </a>
                </div>
            )}

            {/* Bottom Links */}
            <div className="text-center mt-4 pt-2 border-top">
                <p className="text-muted small mb-2">
                    Don't have an account?{' '}
                    <Link href="/register" className="fw-semibold text-primary text-decoration-none">
                        Create Account
                    </Link>
                </p>
                {!isAdminLogin && !verifyFlow.active && (
                    <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-decoration-none small text-secondary"
                        onClick={() => {
                            setErrorMsg('');
                            setSuccessMsg('');
                            setVerifyFlow((prev) => ({
                                ...prev,
                                active: true,
                                email: otpEmail || pwdForm.user_mobile || prev.email,
                            }));
                        }}
                    >
                        <i className="bi bi-envelope-arrow-up me-1"></i>
                        Unverified account? <strong>Resend Verification OTP</strong>
                    </button>
                )}
            </div>
        </AuthLayout>
    );
}
