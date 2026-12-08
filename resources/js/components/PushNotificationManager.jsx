import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePage } from '@inertiajs/react';
import axios from 'axios';

const FIREBASE_APP_CDN = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js';
const FIREBASE_MSG_CDN = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js';
const DISMISS_KEY = 'tlt_push_prompt_dismissed_at';

function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) {
            resolve();
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.head.appendChild(script);
    });
}

function detectBrowserName() {
    const ua = navigator.userAgent || '';
    if (ua.includes('Edg/')) return 'Microsoft Edge';
    if (ua.includes('OPR/') || ua.includes('Opera')) return 'Opera';
    if (ua.includes('Chrome/')) return 'Google Chrome';
    if (ua.includes('Firefox/')) return 'Mozilla Firefox';
    if (ua.includes('Safari/')) return 'Safari';
    return 'Web Browser';
}

export default function PushNotificationManager() {
    const { firebasePush, auth } = usePage().props;
    const [showPrompt, setShowPrompt] = useState(false);
    const [enabling, setEnabling] = useState(false);
    const [foregroundToast, setForegroundToast] = useState(null);
    const listenerBoundRef = useRef(false);

    const isSupported =
        typeof window !== 'undefined' &&
        'Notification' in window &&
        'serviceWorker' in navigator &&
        window.isSecureContext;

    const registerAndSyncToken = useCallback(async () => {
        if (!firebasePush?.enabled || !isSupported) return false;

        try {
            await loadScriptOnce(FIREBASE_APP_CDN);
            await loadScriptOnce(FIREBASE_MSG_CDN);

            if (!window.firebase || typeof window.firebase.messaging !== 'function') {
                return false;
            }

            if (!window.firebase.apps.length) {
                window.firebase.initializeApp({
                    apiKey: firebasePush.apiKey,
                    authDomain: firebasePush.authDomain,
                    projectId: firebasePush.projectId,
                    storageBucket: firebasePush.storageBucket,
                    messagingSenderId: firebasePush.messagingSenderId,
                    appId: firebasePush.appId,
                });
            }

            const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
                scope: '/',
            });

            const messaging = window.firebase.messaging();
            const token = await messaging.getToken({
                vapidKey: firebasePush.vapidKey,
                serviceWorkerRegistration: registration,
            });

            if (token) {
                localStorage.setItem('tlt_fcm_token', token);
                await axios.post('/push/token', {
                    token,
                    device_type: 'web',
                    browser: detectBrowserName(),
                });
            }

            if (!listenerBoundRef.current) {
                listenerBoundRef.current = true;
                messaging.onMessage((payload) => {
                    const notification = payload?.notification || {};
                    const data = payload?.data || {};
                    const title = notification.title || data.title || 'New Notification';
                    const body = notification.body || data.body || '';
                    const clickUrl = data.click_url || payload?.fcmOptions?.link || '';

                    setForegroundToast({ title, body, clickUrl, id: Date.now() });
                });
            }

            return Boolean(token);
        } catch (err) {
            console.warn('FCM registration skipped:', err?.message || err);
            return false;
        }
    }, [firebasePush, isSupported]);

    const handleEnableNotifications = useCallback(async () => {
        if (!isSupported || !firebasePush?.enabled) return;
        setEnabling(true);
        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                setShowPrompt(false);
                await registerAndSyncToken();
                window.dispatchEvent(new CustomEvent('tlt-push-status-changed', { detail: { permission: 'granted' } }));
            } else {
                setShowPrompt(false);
                window.dispatchEvent(new CustomEvent('tlt-push-status-changed', { detail: { permission } }));
            }
        } catch (err) {
            console.warn('Push permission error:', err?.message || err);
        } finally {
            setEnabling(false);
        }
    }, [firebasePush, isSupported, registerAndSyncToken]);

    // Auto-sync when permission is already granted, or show compact prompt if default
    useEffect(() => {
        if (!firebasePush?.enabled || !isSupported) return;

        if (Notification.permission === 'granted') {
            registerAndSyncToken();
            setShowPrompt(false);
            return;
        }

        if (Notification.permission === 'default') {
            const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
            const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
            if (!dismissedAt || Date.now() - dismissedAt > sevenDaysMs) {
                const timer = setTimeout(() => setShowPrompt(true), 2500);
                return () => clearTimeout(timer);
            }
        }
    }, [firebasePush?.enabled, isSupported, auth?.user?.id, registerAndSyncToken]);

    // Allow any page (e.g. Admin Push Center) to trigger permission prompt on demand
    useEffect(() => {
        const onRequestPermission = () => {
            handleEnableNotifications();
        };
        window.addEventListener('tlt-request-push-permission', onRequestPermission);
        return () => window.removeEventListener('tlt-request-push-permission', onRequestPermission);
    }, [handleEnableNotifications]);

    // Auto-dismiss foreground toast after 8 seconds
    useEffect(() => {
        if (!foregroundToast) return;
        const timer = setTimeout(() => setForegroundToast(null), 8000);
        return () => clearTimeout(timer);
    }, [foregroundToast]);

    const handleDismissPrompt = () => {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
        setShowPrompt(false);
    };

    return (
        <>
            {/* Foreground Push Notification Toast */}
            {foregroundToast && (
                <div
                    className="position-fixed top-0 end-0 p-3"
                    style={{ zIndex: 1090, maxWidth: '380px', width: '100%' }}
                >
                    <div
                        className="card border-0 shadow-lg rounded-4 overflow-hidden"
                        style={{ borderLeft: '4px solid #2563eb' }}
                    >
                        <div className="card-body p-3">
                            <div className="d-flex align-items-start gap-2">
                                <div
                                    className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{ width: '36px', height: '36px' }}
                                >
                                    <i className="bi bi-bell-fill"></i>
                                </div>
                                <div className="flex-grow-1 min-w-0">
                                    <div className="d-flex justify-content-between align-items-start gap-2">
                                        <h6 className="fw-bold mb-1 text-dark small">{foregroundToast.title}</h6>
                                        <button
                                            type="button"
                                            className="btn-close"
                                            style={{ fontSize: '0.65rem' }}
                                            aria-label="Close"
                                            onClick={() => setForegroundToast(null)}
                                        />
                                    </div>
                                    {foregroundToast.body && (
                                        <p className="text-muted small mb-2" style={{ lineHeight: 1.4 }}>
                                            {foregroundToast.body}
                                        </p>
                                    )}
                                    {foregroundToast.clickUrl && (
                                        <a
                                            href={foregroundToast.clickUrl}
                                            className="btn btn-sm btn-primary py-1 px-2 fw-semibold"
                                            style={{ fontSize: '0.75rem' }}
                                            onClick={() => setForegroundToast(null)}
                                        >
                                            Open <i className="bi bi-arrow-right ms-1"></i>
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Non-Intrusive Enable Push Notifications Prompt */}
            {showPrompt && (
                <div
                    className="position-fixed bottom-0 end-0 p-3"
                    style={{ zIndex: 1070, maxWidth: '360px', width: '100%' }}
                >
                    <div className="card border shadow-lg rounded-4 bg-white">
                        <div className="card-body p-3">
                            <div className="d-flex align-items-start gap-3">
                                <div
                                    className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                                    style={{ width: '42px', height: '42px' }}
                                >
                                    <i className="bi bi-bell-fill fs-5"></i>
                                </div>
                                <div className="flex-grow-1">
                                    <h6 className="fw-bold mb-1 text-dark" style={{ fontSize: '0.92rem' }}>
                                        Enable Instant Alerts
                                    </h6>
                                    <p className="text-muted small mb-2" style={{ lineHeight: 1.35 }}>
                                        Get real-time updates for tutor unlocks, verifications, demo classes, and platform announcements.
                                    </p>
                                    <div className="d-flex gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm px-3 fw-semibold"
                                            onClick={handleEnableNotifications}
                                            disabled={enabling}
                                        >
                                            {enabling ? 'Enabling...' : 'Enable'}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-light btn-sm px-3 text-muted border"
                                            onClick={handleDismissPrompt}
                                        >
                                            Later
                                        </button>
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
