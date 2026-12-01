import React, { useState, useEffect } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import FrontLayout from '../../Layouts/FrontLayout';
import IndiaLocationSelector from '../../Components/IndiaLocationSelector';
import PreferredAreasInput from '../../Components/PreferredAreasInput';
import TeacherVerificationCard from '../../Components/TeacherVerificationCard';
import MapLocationPicker from '../../components/MapLocationPicker';
import RichTextEditor from '../../components/RichTextEditor';
import axios from 'axios';

export default function EditProfile({
    userdetails = {},
    teacherdetails = {},
    teacherVerification = null,
    studentprofile = {},
    institutiondetails = null,
    institutionType = null,
    addressIncomplete = false,
    resolvedAddress = {},
    states = [],
    boards = [],
    subjects = [],
    qualifications = [],
    modes = [],
    days = [],
}) {
    const { auth, flash } = usePage().props;
    const isTeacher = Boolean(
        auth?.user?.is_teacher || (auth?.user?.type || '').toLowerCase() === 'teacher'
    );
    const isAdmin = Boolean(
        auth?.user?.is_admin || (auth?.user?.type || '').toLowerCase() === 'admin'
    );
    const isInstitution = Boolean(auth?.user?.is_institution);
    const resolvedInstitutionType = String(
        institutionType ||
        institutiondetails?.institution_type ||
        auth?.user?.institution_type ||
        ((['coaching_institute', 'school', 'college', 'university'].includes((auth?.user?.type || '').toLowerCase()))
            ? auth.user.type
            : '')
    ).toLowerCase();
    const institutionCategoryLabel =
        institutiondetails?.type_label ||
        ({
            university: 'University',
            college: 'College',
            school: 'School',
            coaching_institute: 'Coaching Institute',
        }[resolvedInstitutionType] || 'Institution');
    const isStudent = Boolean(
        !isTeacher && !isAdmin && !isInstitution &&
        (auth?.user?.is_student || (auth?.user?.type || '').toLowerCase() === 'student')
    );
    const requiresFullAddress = !isAdmin && !isInstitution;

    const [form, setForm] = useState({
        name: userdetails?.name || '',
        email: userdetails?.email || '',
        mobile: userdetails?.mobile || '',
        gender: teacherdetails?.gender || 'Male',
        whatsapp: teacherdetails?.whatsapp || '',
        experience: teacherdetails?.experience || '',
        description: teacherdetails?.description || '',
        address: resolvedAddress?.address || userdetails?.address || teacherdetails?.address || '',
        area: resolvedAddress?.area || userdetails?.area || teacherdetails?.block || teacherdetails?.street || '',
        state: resolvedAddress?.state || userdetails?.state || teacherdetails?.state || '',
        district: teacherdetails?.district || '',
        city: resolvedAddress?.city || userdetails?.city || teacherdetails?.city || '',
        pincode: resolvedAddress?.pincode || userdetails?.pincode || teacherdetails?.pincode || '',
        latitude: teacherdetails?.latitude || '',
        longitude: teacherdetails?.longitude || '',
        timings: teacherdetails?.timings || '',
        hourly_rate: teacherdetails?.hourly_rate !== null && teacherdetails?.hourly_rate !== undefined && teacherdetails?.hourly_rate !== ''
            ? String(Number(teacherdetails.hourly_rate))
            : '',
        is_flying_tutor: Boolean(teacherdetails?.is_flying_tutor),
        preferred_areas: teacherdetails?.preferred_areas || '',
        qualification: teacherdetails?.qualification
            ? (Array.isArray(teacherdetails.qualification) ? teacherdetails.qualification : teacherdetails.qualification.split(',').map(s => s.trim()))
            : [],
        specialization: teacherdetails?.specialization || '',
        teaching_credentials: teacherdetails?.teaching_credentials || '',
        teaching_mode: teacherdetails?.teaching_mode
            ? (Array.isArray(teacherdetails.teaching_mode) ? teacherdetails.teaching_mode : teacherdetails.teaching_mode.split(',').map(s => s.trim()))
            : [],
        board: teacherdetails?.board
            ? (Array.isArray(teacherdetails.board) ? teacherdetails.board : teacherdetails.board.split(',').map(s => s.trim()))
            : [],
        subjects: teacherdetails?.subjects
            ? (Array.isArray(teacherdetails.subjects) ? teacherdetails.subjects : teacherdetails.subjects.split(',').map(s => s.trim()))
            : [],
        days: teacherdetails?.days
            ? (Array.isArray(teacherdetails.days) ? teacherdetails.days : teacherdetails.days.split(',').map(s => s.trim()))
            : [],
        // Student Profile Fields
        student_gender: studentprofile?.gender || '',
        date_of_birth: studentprofile?.date_of_birth ? String(studentprofile.date_of_birth).slice(0, 10) : '',
        guardian_name: studentprofile?.guardian_name || '',
        guardian_phone: studentprofile?.guardian_phone || '',
        school_college_name: studentprofile?.school_college_name || '',
        current_class_or_course: (() => {
            const val = (studentprofile?.current_class_or_course || '').trim();
            if (!val) return '';
            const predefinedClasses = [
                'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
                'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
                'B.Sc', 'B.Com', 'B.A', 'B.Tech / B.E', 'BCA / BBA',
                'M.Sc / M.Com / M.A', 'MBA / MCA / M.Tech',
                'Competitive Exam (JEE / NEET)', 'Competitive Exam (UPSC / SSC / Banking)',
                'Working Professional', 'Other',
            ];
            return predefinedClasses.includes(val) ? val : 'Other';
        })(),
        other_class_or_course: (() => {
            const val = (studentprofile?.current_class_or_course || '').trim();
            if (!val) return '';
            const predefinedClasses = [
                'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
                'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
                'B.Sc', 'B.Com', 'B.A', 'B.Tech / B.E', 'BCA / BBA',
                'M.Sc / M.Com / M.A', 'MBA / MCA / M.Tech',
                'Competitive Exam (JEE / NEET)', 'Competitive Exam (UPSC / SSC / Banking)',
                'Working Professional', 'Other',
            ];
            return predefinedClasses.includes(val) ? '' : val;
        })(),
        board_or_university: studentprofile?.board_or_university || '',
        subjects_needed: studentprofile?.subjects_needed
            ? (Array.isArray(studentprofile.subjects_needed)
                ? studentprofile.subjects_needed
                : String(studentprofile.subjects_needed).split(',').map(s => s.trim()).filter(Boolean))
            : [],
        learning_goal: studentprofile?.learning_goal || '',
        preferred_mode: studentprofile?.preferred_mode || '',
        preferred_timings: studentprofile?.preferred_timings || '',
        preferred_tutor_gender: studentprofile?.preferred_tutor_gender || 'Any',
        learning_notes: studentprofile?.learning_notes || '',
        // Institution Representative & Desk Fields
        rep_designation: (() => {
            const val = (institutiondetails?.details?.representative?.designation || '').trim();
            if (!val) return '';
            const predefined = [
                'Director / Principal',
                'Vice Chancellor / Registrar',
                'Admissions Officer',
                'Academic Counselor',
                'Founder / Owner',
                'Department Coordinator',
                'Administrator',
                'Other',
            ];
            return predefined.includes(val) ? val : 'Other';
        })(),
        rep_other_designation: (() => {
            const val = (institutiondetails?.details?.representative?.designation || '').trim();
            if (!val) return '';
            const predefined = [
                'Director / Principal',
                'Vice Chancellor / Registrar',
                'Admissions Officer',
                'Academic Counselor',
                'Founder / Owner',
                'Department Coordinator',
                'Administrator',
                'Other',
            ];
            return predefined.includes(val) ? '' : val;
        })(),
        rep_department: institutiondetails?.details?.representative?.department || '',
        rep_alternate_phone: institutiondetails?.details?.representative?.alternate_phone || '',
        rep_notify_email:
            institutiondetails?.details?.representative?.notify_email !== undefined
                ? Boolean(institutiondetails.details.representative.notify_email)
                : true,
        rep_notify_whatsapp:
            institutiondetails?.details?.representative?.notify_whatsapp !== undefined
                ? Boolean(institutiondetails.details.representative.notify_whatsapp)
                : true,
    });

    const [imageFile, setImageFile] = useState(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState(null);

    useEffect(() => {
        if (!imageFile) {
            setImagePreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(imageFile);
        setImagePreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [imageFile]);
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
    const [fieldErrors, setFieldErrors] = useState({});
    const [detectingLocation, setDetectingLocation] = useState(false);
    const [locationStatus, setLocationStatus] = useState({ type: '', text: '' });

    // Email & Mobile Change OTP Verification State
    const originalEmail = (userdetails?.email || '').trim().toLowerCase();
    const originalMobile = (userdetails?.mobile || '').trim();
    const currentEmailNorm = (form.email || '').trim().toLowerCase();
    const currentMobileNorm = (form.mobile || '').trim();
    const emailChanged = currentEmailNorm !== originalEmail;
    const mobileChanged = currentMobileNorm !== originalMobile;

    const [emailOtp, setEmailOtp] = useState({
        sent: false,
        code: '',
        loading: false,
        verifying: false,
        verifiedValue: '',
        cooldown: 0,
        msg: '',
        msgType: '',
    });
    const [mobileOtp, setMobileOtp] = useState({
        sent: false,
        code: '',
        loading: false,
        verifying: false,
        verifiedValue: '',
        cooldown: 0,
        msg: '',
        msgType: '',
    });

    const isEmailChangeVerified = !emailChanged || emailOtp.verifiedValue === currentEmailNorm;
    const isMobileChangeVerified = !mobileChanged || mobileOtp.verifiedValue === currentMobileNorm;

    // OTP cooldown timers
    useEffect(() => {
        if (emailOtp.cooldown <= 0 && mobileOtp.cooldown <= 0) return;
        const timer = setInterval(() => {
            setEmailOtp((prev) => (prev.cooldown > 0 ? { ...prev, cooldown: prev.cooldown - 1 } : prev));
            setMobileOtp((prev) => (prev.cooldown > 0 ? { ...prev, cooldown: prev.cooldown - 1 } : prev));
        }, 1000);
        return () => clearInterval(timer);
    }, [emailOtp.cooldown, mobileOtp.cooldown]);

    const handleSendProfileOtp = async (type) => {
        const value = type === 'email' ? currentEmailNorm : currentMobileNorm;
        const setter = type === 'email' ? setEmailOtp : setMobileOtp;

        setter((prev) => ({ ...prev, loading: true, msg: '', msgType: '' }));
        try {
            const res = await axios.post('/auth/profile-otp/send', { type, value });
            setter((prev) => ({
                ...prev,
                loading: false,
                sent: true,
                code: '',
                cooldown: res.data?.cooldown || 60,
                msg: res.data?.message || '6-digit verification OTP sent!',
                msgType: 'success',
            }));
        } catch (err) {
            const data = err.response?.data || {};
            setter((prev) => ({
                ...prev,
                loading: false,
                cooldown: data.cooldown || prev.cooldown,
                msg: data.message || 'Failed to send verification OTP.',
                msgType: 'danger',
            }));
        }
    };

    const handleVerifyProfileOtp = async (type) => {
        const value = type === 'email' ? currentEmailNorm : currentMobileNorm;
        const state = type === 'email' ? emailOtp : mobileOtp;
        const setter = type === 'email' ? setEmailOtp : setMobileOtp;

        if ((state.code || '').trim().length !== 6) {
            setter((prev) => ({ ...prev, msg: 'Please enter the 6-digit OTP.', msgType: 'danger' }));
            return;
        }

        setter((prev) => ({ ...prev, verifying: true, msg: '', msgType: '' }));
        try {
            const res = await axios.post('/auth/profile-otp/verify', {
                type,
                value,
                otp: state.code.trim(),
            });
            setter((prev) => ({
                ...prev,
                verifying: false,
                verifiedValue: value,
                sent: false,
                code: '',
                msg: res.data?.message || 'Verified successfully!',
                msgType: 'success',
            }));
        } catch (err) {
            setter((prev) => ({
                ...prev,
                verifying: false,
                msg: err.response?.data?.message || 'Invalid or expired OTP.',
                msgType: 'danger',
            }));
        }
    };

    // Auto-dismiss status toast after 4.5 seconds
    useEffect(() => {
        if (!statusMsg.text) return;
        const timer = setTimeout(() => {
            setStatusMsg({ type: '', text: '' });
        }, 4500);
        return () => clearTimeout(timer);
    }, [statusMsg.text]);

    // Extract any existing custom "other" entries that don't match predefined IDs or names
    const getInitialOther = (storedList, predefinedList) => {
        if (!Array.isArray(storedList)) return '';
        const knownIds = new Set(predefinedList.map((p) => String(p.id)));
        const knownNames = new Set(predefinedList.map((p) => String(p.name).trim().toLowerCase()));
        const others = storedList.filter((item) => {
            const s = String(item).trim();
            return s && !knownIds.has(s) && !knownNames.has(s.toLowerCase());
        });
        return others.join(', ');
    };

    const initialOtherQual = getInitialOther(
        teacherdetails?.qualification
            ? (Array.isArray(teacherdetails.qualification) ? teacherdetails.qualification : teacherdetails.qualification.split(',').map(s => s.trim()))
            : [],
        qualifications
    );

    const initialOtherSubj = getInitialOther(
        teacherdetails?.subjects
            ? (Array.isArray(teacherdetails.subjects) ? teacherdetails.subjects : teacherdetails.subjects.split(',').map(s => s.trim()))
            : [],
        subjects
    );

    const initialOtherBoard = getInitialOther(
        teacherdetails?.board
            ? (Array.isArray(teacherdetails.board) ? teacherdetails.board : teacherdetails.board.split(',').map(s => s.trim()))
            : [],
        boards
    );

    const [showOtherQualification, setShowOtherQualification] = useState(!!initialOtherQual);
    const [otherQualification, setOtherQualification] = useState(initialOtherQual);

    const [showOtherSubjects, setShowOtherSubjects] = useState(!!initialOtherSubj);
    const [otherSubjects, setOtherSubjects] = useState(initialOtherSubj);

    const [showOtherBoards, setShowOtherBoards] = useState(!!initialOtherBoard);
    const [otherBoards, setOtherBoards] = useState(initialOtherBoard);

    const initialOtherStudentSubj = getInitialOther(
        studentprofile?.subjects_needed
            ? String(studentprofile.subjects_needed).split(',').map(s => s.trim()).filter(Boolean)
            : [],
        subjects
    );
    const [showOtherStudentSubjects, setShowOtherStudentSubjects] = useState(!!initialOtherStudentSubj);
    const [otherStudentSubjects, setOtherStudentSubjects] = useState(initialOtherStudentSubj);

    const handleDetectServingLocation = () => {
        if (!navigator.geolocation) {
            setLocationStatus({
                type: 'warning',
                text: 'Geolocation is not supported by your browser. You can enter coordinates or your area manually.',
            });
            return;
        }

        setDetectingLocation(true);
        setLocationStatus({ type: 'info', text: 'Detecting your serving location...' });

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude.toFixed(6);
                const lng = position.coords.longitude.toFixed(6);
                const accuracy = Math.round(position.coords.accuracy);

                setForm((prev) => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                }));
                setDetectingLocation(false);
                setLocationStatus({
                    type: 'success',
                    text: `Serving location detected: ${lat}, ${lng} (~${accuracy}m accuracy). Click "Save Profile" below to persist.`,
                });

                axios.get(`/savelatlong/${lat}/${lng}`).catch(() => {});
            },
            (error) => {
                setDetectingLocation(false);
                let msg = 'Unable to retrieve GPS location.';
                if (error.code === 1) {
                    msg = 'Location permission was denied. Please allow location access or select your Pan-India State and City below.';
                } else if (error.code === 2) {
                    msg = 'GPS location unavailable. Please select your State, City, and PIN code below.';
                } else if (error.code === 3) {
                    msg = 'Location request timed out. Please try again.';
                }
                setLocationStatus({ type: 'danger', text: msg });
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    const handleMultiSelect = (field, value) => {
        const strVal = String(value);
        const current = [...(form[field] || [])].map(String);
        const idx = current.indexOf(strVal);
        if (idx > -1) {
            current.splice(idx, 1);
        } else {
            current.push(strVal);
        }
        setForm({ ...form, [field]: current });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!isEmailChangeVerified) {
            setStatusMsg({
                type: 'danger',
                text: 'You changed your email address. Please verify your new email via OTP before saving.',
            });
            return;
        }

        if (!isMobileChangeVerified) {
            setStatusMsg({
                type: 'danger',
                text: 'You changed your mobile number. Please verify your new mobile number via OTP before saving.',
            });
            return;
        }

        setLoading(true);
        setStatusMsg({ type: '', text: '' });
        setFieldErrors({});

        // Client-side full address check for Students & Teachers
        if (requiresFullAddress) {
            const clientErrs = {};
            if (!String(form.address || '').trim()) {
                clientErrs.address = ['Please enter your street / full address.'];
            }
            if (!String(form.area || '').trim()) {
                clientErrs.area = ['Please enter your area / locality.'];
            }
            if (!String(form.state || '').trim()) {
                clientErrs.state = ['Please select your state.'];
            }
            if (!String(form.city || '').trim()) {
                clientErrs.city = ['Please select or enter your city.'];
            }
            if (!/^\d{6}$/.test(String(form.pincode || '').trim())) {
                clientErrs.pincode = ['Please enter a valid 6-digit Indian PIN code.'];
            }
            if (Object.keys(clientErrs).length > 0) {
                setFieldErrors(clientErrs);
                setStatusMsg({
                    type: 'danger',
                    text: 'Please complete all required address fields (Street Address, Area, City, State, and 6-digit PIN Code).',
                });
                setLoading(false);
                return;
            }
        }

        // Build final multi-select lists combining selected pills + active "Other" text
        const mergeWithOther = (selectedArr, isOtherActive, otherText, predefinedList) => {
            const knownIds = new Set(predefinedList.map((p) => String(p.id)));
            const knownNames = new Set(predefinedList.map((p) => String(p.name).trim().toLowerCase()));

            // Retain selected predefined items
            const result = selectedArr.filter((val) => {
                const s = String(val).trim();
                return knownIds.has(s) || knownNames.has(s.toLowerCase());
            });

            // Append custom typed entries from Other input
            if (isOtherActive && otherText && otherText.trim()) {
                const customItems = otherText
                    .split(',')
                    .map((item) => item.trim())
                    .filter((item) => item.length > 0 && !result.includes(item));
                result.push(...customItems);
            }
            return result;
        };

        const finalQualification = mergeWithOther(form.qualification, showOtherQualification, otherQualification, qualifications);
        const finalSubjects = mergeWithOther(form.subjects, showOtherSubjects, otherSubjects, subjects);
        const finalBoard = mergeWithOther(form.board, showOtherBoards, otherBoards, boards);
        const finalStudentSubjects = mergeWithOther(
            form.subjects_needed || [],
            showOtherStudentSubjects,
            otherStudentSubjects,
            subjects
        );

        const resolvedClassOrCourse =
            form.current_class_or_course === 'Other'
                ? (form.other_class_or_course || '').trim() || 'Other'
                : form.current_class_or_course;

        const resolvedRepDesignation =
            form.rep_designation === 'Other'
                ? (form.rep_other_designation || '').trim() || 'Other'
                : form.rep_designation;

        const submissionData = {
            ...form,
            current_class_or_course: resolvedClassOrCourse,
            rep_designation: resolvedRepDesignation,
            qualification: finalQualification,
            subjects: finalSubjects,
            board: finalBoard,
            subjects_needed: finalStudentSubjects.join(', '),
        };
        delete submissionData.other_class_or_course;
        delete submissionData.rep_other_designation;

        const formData = new FormData();
        Object.keys(submissionData).forEach((k) => {
            if (Array.isArray(submissionData[k])) {
                submissionData[k].forEach((val) => formData.append(`${k}[]`, val));
            } else if (typeof submissionData[k] === 'boolean') {
                formData.append(k, submissionData[k] ? '1' : '0');
            } else {
                formData.append(k, submissionData[k] ?? '');
            }
        });
        if (imageFile) {
            formData.append('image', imageFile);
        }

        try {
            const res = await axios.post('/EditProfilePost', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setStatusMsg({ type: 'success', text: res.data?.message || 'Profile updated successfully!' });
            setFieldErrors({});
            setImageFile(null);
            if (res.data?.redirect_url) {
                setTimeout(() => {
                    router.visit(res.data.redirect_url);
                }, 1100);
            } else {
                setTimeout(() => {
                    router.reload({ preserveScroll: true });
                }, 1500);
            }
        } catch (err) {
            const data = err.response?.data || {};
            if (data.errors && typeof data.errors === 'object') {
                setFieldErrors(data.errors);
            }
            const msg = data.message || 'Error updating profile. Please check your inputs.';
            setStatusMsg({ type: 'danger', text: msg });
        } finally {
            setLoading(false);
        }
    };

    return (
        <FrontLayout>
            <Head title="Edit Profile & Tutoring Location - The Local Tutors" />

            {/* Clean Header */}
            <div className="bg-white border-bottom py-4 hero-wrapper">
                <div className="container">
                    <nav aria-label="breadcrumb" className="mb-2">
                        <ol className="breadcrumb mb-0 small">
                            <li className="breadcrumb-item">
                                <Link href="/" className="text-secondary text-decoration-none">Home</Link>
                            </li>
                            <li className="breadcrumb-item">
                                <Link href="/dashboard" className="text-secondary text-decoration-none">Dashboard</Link>
                            </li>
                            <li className="breadcrumb-item active text-primary fw-semibold" aria-current="page">
                                Edit Profile
                            </li>
                        </ol>
                    </nav>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div>
                            <h2 className="fw-bold text-dark mb-1">
                                {isTeacher
                                    ? 'Teacher Profile & Pan-India Location'
                                    : isInstitution
                                    ? 'Representative Account Profile'
                                    : 'Edit Profile'}
                            </h2>
                            <p className="text-secondary small mb-0">
                                {isTeacher
                                    ? 'Keep your personal contact information, teaching credentials, and Pan-India service location up to date.'
                                    : isInstitution
                                    ? 'Manage your representative account details, designation, desk contact, and inquiry alerts.'
                                    : 'Keep your personal contact information, email, and mobile number up to date.'}
                            </p>
                        </div>
                        {isTeacher && (
                            <Link
                                href="/dashboard/demos"
                                className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2"
                            >
                                <i className="bi bi-camera-video-fill"></i>
                                <span>Recorded Demo Sessions</span>
                            </Link>
                        )}
                        {isInstitution && (
                            <Link
                                href="/dashboard/institution"
                                className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-2"
                            >
                                <i className="bi bi-building-gear"></i>
                                <span>Institution Dashboard</span>
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="container py-5">
                <div className="row justify-content-center">
                    <div className="col-lg-10">
                        <div className="card card-modern p-4 p-md-5 border-0 shadow-sm">
                            {/* Floating Toast Popup in Right Bottom Corner */}
                            {statusMsg.text && (
                                <div
                                    className="position-fixed"
                                    style={{
                                        bottom: '24px',
                                        right: '24px',
                                        zIndex: 9999,
                                        maxWidth: '380px',
                                        animation: 'toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                                    }}
                                >
                                    <div
                                        className="toast show align-items-center border-0 shadow-lg rounded-3 overflow-hidden bg-white"
                                        style={{
                                            borderLeft: `5px solid ${statusMsg.type === 'success' ? '#10b981' : '#ef4444'}`,
                                            boxShadow: '0 12px 32px -4px rgba(15, 23, 42, 0.18)',
                                        }}
                                        role="alert"
                                        aria-live="assertive"
                                        aria-atomic="true"
                                    >
                                        <div className="d-flex p-3 align-items-start gap-3">
                                            <i
                                                className={`bi ${
                                                    statusMsg.type === 'success'
                                                        ? 'bi-check-circle-fill text-success'
                                                        : 'bi-exclamation-circle-fill text-danger'
                                                } fs-4 flex-shrink-0`}
                                            ></i>
                                            <div className="flex-grow-1">
                                                <h6 className="fw-bold mb-1 text-dark" style={{ fontSize: '0.925rem' }}>
                                                    {statusMsg.type === 'success' ? 'Success' : 'Notice'}
                                                </h6>
                                                <p className="mb-0 text-secondary small" style={{ lineHeight: 1.4 }}>
                                                    {statusMsg.text}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn-close ms-2 mt-1"
                                                aria-label="Close"
                                                onClick={() => setStatusMsg({ type: '', text: '' })}
                                            ></button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                {/* Basic Information */}
                                <h5 className="fw-bold text-dark border-bottom pb-2 mb-4 d-flex align-items-center gap-2">
                                    <i className="bi bi-person-circle text-primary"></i>
                                    <span>Personal &amp; Contact Information</span>
                                </h5>

                                <div className="row g-4 mb-4">
                                    <div className="col-md-3 text-center">
                                        <img
                                            src={
                                                imagePreviewUrl
                                                    ? imagePreviewUrl
                                                    : userdetails?.image
                                                    ? `/user/${userdetails.image}`
                                                    : '/front/img/noprofileimage.png'
                                            }
                                            alt="Profile Avatar"
                                            className="rounded-circle shadow-xs border border-2 mb-3"
                                            style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                                            onError={(e) => {
                                                e.target.src = '/front/img/noprofileimage.png';
                                            }}
                                        />
                                        <div>
                                            <label className="btn btn-outline-secondary btn-sm rounded-pill px-3">
                                                <i className="bi bi-camera me-1"></i>Change Photo
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="d-none"
                                                    onChange={(e) => setImageFile(e.target.files[0])}
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    <div className="col-md-9">
                                        <div className="row g-3">
                                            <div className="col-sm-6">
                                                <label className="form-label small fw-semibold text-secondary">Full Name *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    value={form.name}
                                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                                    required
                                                />
                                            </div>

                                            <div className="col-sm-6">
                                                <label className="form-label small fw-semibold text-secondary d-flex align-items-center justify-content-between">
                                                    <span>Email Address *</span>
                                                    {emailChanged && isEmailChangeVerified && (
                                                        <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                                                            <i className="bi bi-check-circle-fill me-1"></i>Verified
                                                        </span>
                                                    )}
                                                </label>
                                                <input
                                                    type="email"
                                                    className="form-control"
                                                    value={form.email}
                                                    onChange={(e) => {
                                                        setForm({ ...form, email: e.target.value });
                                                        if (emailOtp.msg) setEmailOtp((p) => ({ ...p, msg: '' }));
                                                    }}
                                                    required
                                                />
                                                {emailChanged && !isEmailChangeVerified && (
                                                    <div className="mt-2 p-2 bg-warning-subtle border border-warning-subtle rounded-3 small">
                                                        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                                                            <span className="text-dark fw-semibold" style={{ fontSize: '12px' }}>
                                                                <i className="bi bi-shield-lock-fill text-warning me-1"></i>
                                                                Verify new email via OTP
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary btn-sm py-0 px-2"
                                                                style={{ fontSize: '12px' }}
                                                                onClick={() => handleSendProfileOtp('email')}
                                                                disabled={emailOtp.loading || emailOtp.cooldown > 0}
                                                            >
                                                                {emailOtp.loading
                                                                    ? 'Sending...'
                                                                    : emailOtp.cooldown > 0
                                                                    ? `Resend (${emailOtp.cooldown}s)`
                                                                    : emailOtp.sent
                                                                    ? 'Resend OTP'
                                                                    : 'Send OTP'}
                                                            </button>
                                                        </div>
                                                        {emailOtp.sent && (
                                                            <div className="input-group input-group-sm mt-2">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    maxLength="6"
                                                                    className="form-control"
                                                                    placeholder="Enter 6-digit OTP"
                                                                    value={emailOtp.code}
                                                                    onChange={(e) =>
                                                                        setEmailOtp((p) => ({
                                                                            ...p,
                                                                            code: e.target.value.replace(/\D/g, '').slice(0, 6),
                                                                        }))
                                                                    }
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-success fw-semibold"
                                                                    onClick={() => handleVerifyProfileOtp('email')}
                                                                    disabled={emailOtp.verifying || emailOtp.code.length !== 6}
                                                                >
                                                                    {emailOtp.verifying ? 'Verifying...' : 'Verify'}
                                                                </button>
                                                            </div>
                                                        )}
                                                        {emailOtp.msg && (
                                                            <div
                                                                className={`mt-1 fw-medium ${
                                                                    emailOtp.msgType === 'success' ? 'text-success' : 'text-danger'
                                                                }`}
                                                                style={{ fontSize: '11.5px' }}
                                                            >
                                                                {emailOtp.msg}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="col-sm-6">
                                                <label className="form-label small fw-semibold text-secondary d-flex align-items-center justify-content-between">
                                                    <span>Mobile Number (Calling) *</span>
                                                    {mobileChanged && isMobileChangeVerified && (
                                                        <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill">
                                                            <i className="bi bi-check-circle-fill me-1"></i>Verified
                                                        </span>
                                                    )}
                                                </label>
                                                <input
                                                    type="tel"
                                                    className="form-control"
                                                    placeholder="10-digit mobile number"
                                                    value={form.mobile}
                                                    onChange={(e) => {
                                                        setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) });
                                                        if (mobileOtp.msg) setMobileOtp((p) => ({ ...p, msg: '' }));
                                                    }}
                                                    required
                                                />
                                                {mobileChanged && !isMobileChangeVerified && (
                                                    <div className="mt-2 p-2 bg-warning-subtle border border-warning-subtle rounded-3 small">
                                                        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-1">
                                                            <span className="text-dark fw-semibold" style={{ fontSize: '12px' }}>
                                                                <i className="bi bi-shield-lock-fill text-warning me-1"></i>
                                                                Verify new mobile via Email OTP
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className="btn btn-primary btn-sm py-0 px-2"
                                                                style={{ fontSize: '12px' }}
                                                                onClick={() => handleSendProfileOtp('mobile')}
                                                                disabled={mobileOtp.loading || mobileOtp.cooldown > 0}
                                                            >
                                                                {mobileOtp.loading
                                                                    ? 'Sending...'
                                                                    : mobileOtp.cooldown > 0
                                                                    ? `Resend (${mobileOtp.cooldown}s)`
                                                                    : mobileOtp.sent
                                                                    ? 'Resend OTP'
                                                                    : 'Send OTP'}
                                                            </button>
                                                        </div>
                                                        {mobileOtp.sent && (
                                                            <div className="input-group input-group-sm mt-2">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    maxLength="6"
                                                                    className="form-control"
                                                                    placeholder="Enter 6-digit OTP"
                                                                    value={mobileOtp.code}
                                                                    onChange={(e) =>
                                                                        setMobileOtp((p) => ({
                                                                            ...p,
                                                                            code: e.target.value.replace(/\D/g, '').slice(0, 6),
                                                                        }))
                                                                    }
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-success fw-semibold"
                                                                    onClick={() => handleVerifyProfileOtp('mobile')}
                                                                    disabled={mobileOtp.verifying || mobileOtp.code.length !== 6}
                                                                >
                                                                    {mobileOtp.verifying ? 'Verifying...' : 'Verify'}
                                                                </button>
                                                            </div>
                                                        )}
                                                        {mobileOtp.msg && (
                                                            <div
                                                                className={`mt-1 fw-medium ${
                                                                    mobileOtp.msgType === 'success' ? 'text-success' : 'text-danger'
                                                                }`}
                                                                style={{ fontSize: '11.5px' }}
                                                            >
                                                                {mobileOtp.msg}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {isTeacher && (
                                                <div className="col-sm-6">
                                                    <label className="form-label small fw-semibold text-secondary">WhatsApp Number</label>
                                                    <input
                                                        type="tel"
                                                        className="form-control"
                                                        placeholder="WhatsApp number for instant demo requests"
                                                        value={form.whatsapp}
                                                        onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Mandatory Address Completion Notice Banner */}
                                {addressIncomplete && (
                                    <div className="alert alert-warning border-warning rounded-4 d-flex align-items-start gap-3 p-3 mb-4 shadow-xs" role="alert">
                                        <i className="bi bi-exclamation-triangle-fill fs-4 text-warning flex-shrink-0 mt-1"></i>
                                        <div>
                                            <div className="fw-bold text-dark mb-1">
                                                Action Required: Complete Your Full Address
                                            </div>
                                            <div className="small text-dark">
                                                {flash?.error ||
                                                    'Please complete your full address (Street Address, Area/Locality, City, State, and 6-digit PIN Code) and save your profile to access your dashboard and all platform features.'}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Full Address & Location Section (Required for Students & Teachers) */}
                                {requiresFullAddress && (
                                    <>
                                        <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                                            <i className="bi bi-geo-alt-fill text-danger"></i>
                                            <span>
                                                {isTeacher
                                                    ? 'Full Address & Pan-India Tutoring Location'
                                                    : 'Full Residential Address & Location'}
                                            </span>
                                            <span className="badge bg-danger-subtle text-danger rounded-pill small fw-semibold ms-1">
                                                Required
                                            </span>
                                        </h5>
                                        <p className="text-secondary small mb-3">
                                            {isTeacher
                                                ? 'Enter your complete street address, area/locality, state, city, and 6-digit PIN code so local students and parents can find you accurately.'
                                                : 'Enter your complete street address, area/locality, state, city, and 6-digit PIN code so we can match you with verified local tutors near you.'}
                                        </p>

                                        <div className="p-3 p-md-4 bg-light rounded-4 border mb-4">
                                            {/* Street / Full Address Field */}
                                            <div className="mb-3">
                                                <label className="form-label small fw-semibold text-secondary">
                                                    Street / Full Address <span className="text-danger">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    className={`form-control ${fieldErrors.address ? 'is-invalid' : ''}`}
                                                    placeholder="House/Flat No., Building Name, Street / Road Name"
                                                    value={form.address}
                                                    onChange={(e) => {
                                                        setForm((prev) => ({ ...prev, address: e.target.value }));
                                                        if (fieldErrors.address) {
                                                            setFieldErrors((prev) => ({ ...prev, address: undefined }));
                                                        }
                                                    }}
                                                    required
                                                />
                                                {fieldErrors.address && (
                                                    <div className="invalid-feedback d-block">{fieldErrors.address[0]}</div>
                                                )}
                                            </div>

                                            <IndiaLocationSelector
                                                stateValue={form.state}
                                                cityValue={form.city}
                                                areaValue={form.area}
                                                pincodeValue={form.pincode}
                                                onStateChange={(st) => {
                                                    setForm((prev) => ({ ...prev, state: st, city: '' }));
                                                    if (fieldErrors.state) setFieldErrors((prev) => ({ ...prev, state: undefined }));
                                                }}
                                                onCityChange={(ct) => {
                                                    setForm((prev) => ({ ...prev, city: ct }));
                                                    if (fieldErrors.city) setFieldErrors((prev) => ({ ...prev, city: undefined }));
                                                }}
                                                onAreaChange={(ar) => {
                                                    setForm((prev) => ({ ...prev, area: ar }));
                                                    if (fieldErrors.area) setFieldErrors((prev) => ({ ...prev, area: undefined }));
                                                }}
                                                onPincodeChange={(pin) => {
                                                    setForm((prev) => ({ ...prev, pincode: pin }));
                                                    if (fieldErrors.pincode) setFieldErrors((prev) => ({ ...prev, pincode: undefined }));
                                                }}
                                                required={true}
                                                stateLabel="State / Union Territory"
                                                cityLabel="City / District"
                                                areaLabel="Area / Locality / Neighborhood"
                                                pincodeLabel="PIN Code (6 digits)"
                                            />

                                            {(fieldErrors.state || fieldErrors.city || fieldErrors.area || fieldErrors.pincode) && (
                                                <div className="mt-2 d-flex flex-column gap-1">
                                                    {fieldErrors.state && <div className="text-danger small"><i className="bi bi-exclamation-circle me-1"></i>{fieldErrors.state[0]}</div>}
                                                    {fieldErrors.city && <div className="text-danger small"><i className="bi bi-exclamation-circle me-1"></i>{fieldErrors.city[0]}</div>}
                                                    {fieldErrors.area && <div className="text-danger small"><i className="bi bi-exclamation-circle me-1"></i>{fieldErrors.area[0]}</div>}
                                                    {fieldErrors.pincode && <div className="text-danger small"><i className="bi bi-exclamation-circle me-1"></i>{fieldErrors.pincode[0]}</div>}
                                                </div>
                                            )}

                                            {/* Interactive Map Picker & GPS Coordinates (Teachers Only) */}
                                            {isTeacher && (
                                                <div className="mt-4 pt-3 border-top">
                                                    <div className="mb-3">
                                                        <span className="fw-bold text-dark d-flex align-items-center gap-2 mb-1">
                                                            <i className="bi bi-map-fill text-primary"></i>
                                                            <span>Interactive Tutoring Location &amp; Map Coordinates</span>
                                                        </span>
                                                    </div>

                                                    <MapLocationPicker
                                                        latitude={form.latitude}
                                                        longitude={form.longitude}
                                                        onChange={({ lat, lng, area, pincode }) => {
                                                            setForm((prev) => ({
                                                                ...prev,
                                                                latitude: lat,
                                                                longitude: lng,
                                                                ...(area && !prev.area ? { area: area } : {}),
                                                                ...(pincode && !prev.pincode ? { pincode: pincode } : {}),
                                                            }));
                                                        }}
                                                        stateName={form.state}
                                                        cityName={form.city}
                                                        areaName={form.area || form.address}
                                                        pincode={form.pincode}
                                                        height="380px"
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </>
                                )}

                                {isStudent && (
                                    <>
                                        {/* Student Card Section 1: Academic Background */}
                                        <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                                            <i className="bi bi-mortarboard-fill text-primary"></i>
                                            <span>Academic Background</span>
                                        </h5>
                                        <p className="text-muted small mb-3">
                                            Share your current class, board, and subjects so tutors can understand your syllabus and learning goals before a demo class.
                                        </p>

                                        <div className="p-3 p-md-4 bg-light bg-opacity-50 border rounded-4 mb-4">
                                            <div className="row g-3">
                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Current Class / Course
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.current_class_or_course ? 'is-invalid' : ''}`}
                                                        value={form.current_class_or_course}
                                                        onChange={(e) => setForm({ ...form, current_class_or_course: e.target.value })}
                                                    >
                                                        <option value="">Select Class / Course</option>
                                                        <optgroup label="School Classes">
                                                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((cls) => (
                                                                <option key={cls} value={`Class ${cls}`}>Class {cls}</option>
                                                            ))}
                                                        </optgroup>
                                                        <optgroup label="Undergraduate &amp; Postgraduate">
                                                            <option value="B.Sc">B.Sc</option>
                                                            <option value="B.Com">B.Com</option>
                                                            <option value="B.A">B.A</option>
                                                            <option value="B.Tech / B.E">B.Tech / B.E</option>
                                                            <option value="BCA / BBA">BCA / BBA</option>
                                                            <option value="M.Sc / M.Com / M.A">M.Sc / M.Com / M.A</option>
                                                            <option value="MBA / MCA / M.Tech">MBA / MCA / M.Tech</option>
                                                        </optgroup>
                                                        <optgroup label="Exams &amp; Professionals">
                                                            <option value="Competitive Exam (JEE / NEET)">Competitive Exam (JEE / NEET)</option>
                                                            <option value="Competitive Exam (UPSC / SSC / Banking)">Competitive Exam (UPSC / SSC / Banking)</option>
                                                            <option value="Working Professional">Working Professional</option>
                                                            <option value="Other">Other</option>
                                                        </optgroup>
                                                    </select>
                                                    {form.current_class_or_course === 'Other' && (
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-sm mt-2"
                                                            placeholder="Specify your class / course (e.g. Diploma, LLB, CA, IELTS)"
                                                            value={form.other_class_or_course}
                                                            onChange={(e) => setForm({ ...form, other_class_or_course: e.target.value })}
                                                        />
                                                    )}
                                                    {fieldErrors.current_class_or_course && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.current_class_or_course[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Board / University
                                                    </label>
                                                    <input
                                                        type="text"
                                                        list="student-board-university-list"
                                                        className={`form-control ${fieldErrors.board_or_university ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. CBSE, ICSE, WBBSE, Calcutta University"
                                                        value={form.board_or_university}
                                                        onChange={(e) => setForm({ ...form, board_or_university: e.target.value })}
                                                    />
                                                    <datalist id="student-board-university-list">
                                                        <option value="CBSE" />
                                                        <option value="ICSE" />
                                                        <option value="ISC" />
                                                        <option value="WBBSE" />
                                                        <option value="WBCHSE" />
                                                        <option value="State Board" />
                                                        <option value="IB" />
                                                        <option value="IGCSE" />
                                                        <option value="NIOS" />
                                                        <option value="Calcutta University" />
                                                        <option value="Jadavpur University" />
                                                        <option value="MAKAUT" />
                                                        <option value="Delhi University" />
                                                        {boards.map((b) => (
                                                            <option key={b.id} value={b.name} />
                                                        ))}
                                                    </datalist>
                                                    {fieldErrors.board_or_university && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.board_or_university[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Learning Goal
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.learning_goal ? 'is-invalid' : ''}`}
                                                        value={form.learning_goal}
                                                        onChange={(e) => setForm({ ...form, learning_goal: e.target.value })}
                                                    >
                                                        <option value="">Select Learning Goal</option>
                                                        <option value="Regular Academic Support">Regular Academic Support</option>
                                                        <option value="Board Exam Preparation">Board Exam Preparation</option>
                                                        <option value="Competitive Entrance">Competitive Entrance</option>
                                                        <option value="Concept Building & Doubt Clearing">Concept Building &amp; Doubt Clearing</option>
                                                        <option value="Skill Development">Skill Development</option>
                                                        <option value="Exam Revision / Crash Course">Exam Revision / Crash Course</option>
                                                    </select>
                                                    {fieldErrors.learning_goal && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.learning_goal[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-12">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        School / College / Institute Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${fieldErrors.school_college_name ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. Delhi Public School, St. Xavier's College, Loreto House"
                                                        value={form.school_college_name}
                                                        onChange={(e) => setForm({ ...form, school_college_name: e.target.value })}
                                                    />
                                                    {fieldErrors.school_college_name && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.school_college_name[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-12">
                                                    <label className="form-label small fw-semibold text-secondary d-block">
                                                        Subjects Needed (Select all that apply)
                                                    </label>
                                                    <div className="d-flex flex-wrap gap-2">
                                                        {subjects.map((sub) => {
                                                            const subName = String(sub.name || '').trim();
                                                            const isChecked = (form.subjects_needed || []).some(
                                                                (item) => String(item).trim().toLowerCase() === subName.toLowerCase()
                                                            );
                                                            return (
                                                                <label
                                                                    key={sub.id}
                                                                    className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                                        isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        className="d-none"
                                                                        checked={isChecked}
                                                                        onChange={() => handleMultiSelect('subjects_needed', subName)}
                                                                    />
                                                                    <i className={`bi ${isChecked ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                                    {subName}
                                                                </label>
                                                            );
                                                        })}
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowOtherStudentSubjects(!showOtherStudentSubjects)}
                                                            className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                                showOtherStudentSubjects ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                            }`}
                                                        >
                                                            <i className={`bi ${showOtherStudentSubjects ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                            Other
                                                        </button>
                                                    </div>
                                                    {showOtherStudentSubjects && (
                                                        <div className="mt-2">
                                                            <input
                                                                type="text"
                                                                className="form-control form-control-sm"
                                                                placeholder="Enter additional subjects, e.g. Computer Science, Accountancy, Spoken English (comma-separated)"
                                                                value={otherStudentSubjects}
                                                                onChange={(e) => setOtherStudentSubjects(e.target.value)}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Student Card Section 2: Tuition Preferences & Guardian Details */}
                                        <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                                            <i className="bi bi-sliders text-primary"></i>
                                            <span>Tuition Preferences &amp; Guardian Details</span>
                                        </h5>
                                        <p className="text-muted small mb-3">
                                            Let tutors know your preferred mode, schedule, and parent/guardian contact (optional for school students).
                                        </p>

                                        <div className="p-3 p-md-4 bg-light bg-opacity-50 border rounded-4 mb-4">
                                            <div className="row g-3">
                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Preferred Mode
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.preferred_mode ? 'is-invalid' : ''}`}
                                                        value={form.preferred_mode}
                                                        onChange={(e) => setForm({ ...form, preferred_mode: e.target.value })}
                                                    >
                                                        <option value="">Select Preferred Mode</option>
                                                        <option value="Home Tuition">Home Tuition (Tutor visits student)</option>
                                                        <option value="Online">Online (1-on-1 Live)</option>
                                                        <option value="At Tutor's Place">At Tutor&apos;s Place</option>
                                                        <option value="Hybrid / Both">Hybrid / Both (Home &amp; Online)</option>
                                                    </select>
                                                    {fieldErrors.preferred_mode && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.preferred_mode[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Preferred Timings
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.preferred_timings ? 'is-invalid' : ''}`}
                                                        value={form.preferred_timings}
                                                        onChange={(e) => setForm({ ...form, preferred_timings: e.target.value })}
                                                    >
                                                        <option value="">Select Preferred Timings</option>
                                                        <option value="Morning">Morning (7 AM – 12 PM)</option>
                                                        <option value="Afternoon">Afternoon (12 PM – 4 PM)</option>
                                                        <option value="Evening">Evening (4 PM – 9 PM)</option>
                                                        <option value="Weekend">Weekend Only (Sat – Sun)</option>
                                                        <option value="Flexible">Flexible</option>
                                                    </select>
                                                    {fieldErrors.preferred_timings && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.preferred_timings[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Preferred Tutor Gender
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.preferred_tutor_gender ? 'is-invalid' : ''}`}
                                                        value={form.preferred_tutor_gender}
                                                        onChange={(e) => setForm({ ...form, preferred_tutor_gender: e.target.value })}
                                                    >
                                                        <option value="Any">Any</option>
                                                        <option value="Male">Male</option>
                                                        <option value="Female">Female</option>
                                                    </select>
                                                    {fieldErrors.preferred_tutor_gender && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.preferred_tutor_gender[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Student Gender
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.student_gender ? 'is-invalid' : ''}`}
                                                        value={form.student_gender}
                                                        onChange={(e) => setForm({ ...form, student_gender: e.target.value })}
                                                    >
                                                        <option value="">Prefer not to say</option>
                                                        <option value="Male">Male</option>
                                                        <option value="Female">Female</option>
                                                        <option value="Other">Other</option>
                                                    </select>
                                                    {fieldErrors.student_gender && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.student_gender[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Date of Birth (Optional)
                                                    </label>
                                                    <input
                                                        type="date"
                                                        className={`form-control ${fieldErrors.date_of_birth ? 'is-invalid' : ''}`}
                                                        value={form.date_of_birth}
                                                        onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                                                    />
                                                    {fieldErrors.date_of_birth && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.date_of_birth[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Parent / Guardian Name (Optional)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${fieldErrors.guardian_name ? 'is-invalid' : ''}`}
                                                        placeholder="For school students (e.g. Father / Mother name)"
                                                        value={form.guardian_name}
                                                        onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                                                    />
                                                    {fieldErrors.guardian_name && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.guardian_name[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Parent / Guardian Phone (Optional)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${fieldErrors.guardian_phone ? 'is-invalid' : ''}`}
                                                        placeholder="10-digit parent / guardian contact number"
                                                        value={form.guardian_phone}
                                                        onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
                                                    />
                                                    {fieldErrors.guardian_phone && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.guardian_phone[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-12">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Additional Learning Notes
                                                    </label>
                                                    <textarea
                                                        rows="3"
                                                        className={`form-control ${fieldErrors.learning_notes ? 'is-invalid' : ''}`}
                                                        placeholder="Mention weak topics, upcoming exam dates, preferred language of instruction, or any special learning requirements..."
                                                        value={form.learning_notes}
                                                        onChange={(e) => setForm({ ...form, learning_notes: e.target.value })}
                                                    />
                                                    {fieldErrors.learning_notes && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.learning_notes[0]}</div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {isInstitution && (
                                    <>
                                        {/* Linked Institution Quick-Access Banner */}
                                        <div
                                            className="p-3 p-md-4 rounded-4 border mb-4"
                                            style={{
                                                background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
                                                borderColor: '#bfdbfe',
                                            }}
                                        >
                                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                                                <div className="d-flex align-items-start gap-3">
                                                    <div
                                                        className="rounded-3 bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-xs"
                                                        style={{ width: '48px', height: '48px', fontSize: '1.35rem' }}
                                                    >
                                                        <i className="bi bi-bank2"></i>
                                                    </div>
                                                    <div>
                                                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                                            <h5 className="fw-bold text-dark mb-0">
                                                                {institutiondetails?.name || userdetails?.name || 'Your Institution'}
                                                            </h5>
                                                            <span className="badge rounded-pill bg-primary-subtle text-primary border border-primary-subtle fw-semibold">
                                                                {institutionCategoryLabel}
                                                            </span>
                                                            {institutiondetails?.verification_status === 'approved' ? (
                                                                <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle fw-semibold">
                                                                    <i className="bi bi-patch-check-fill me-1"></i>Approved
                                                                </span>
                                                            ) : institutiondetails?.verification_status === 'rejected' ? (
                                                                <span className="badge rounded-pill bg-danger-subtle text-danger border border-danger-subtle fw-semibold">
                                                                    <i className="bi bi-x-circle-fill me-1"></i>Rejected
                                                                </span>
                                                            ) : (
                                                                <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle fw-semibold">
                                                                    <i className="bi bi-hourglass-split me-1"></i>Pending Admin Approval
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-secondary small mb-0">
                                                            Edit your public campus profile, programs &amp; fee structure, facilities, gallery photos, brochure PDF, and map pin from the Institution Portal.
                                                        </p>
                                                    </div>
                                                </div>
                                                <Link
                                                    href="/dashboard/institution"
                                                    className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm d-inline-flex align-items-center gap-2"
                                                >
                                                    <span>Manage Institution Profile, Programs &amp; Gallery &rarr;</span>
                                                </Link>
                                            </div>
                                        </div>

                                        {/* Representative & Desk Details */}
                                        <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                                            <i className="bi bi-person-badge-fill text-primary"></i>
                                            <span>Representative &amp; Desk Details</span>
                                        </h5>
                                        <p className="text-muted small mb-3">
                                            Keep your designation, desk contact, and admission inquiry notification preferences up to date.
                                        </p>

                                        <div className="p-3 p-md-4 bg-light bg-opacity-50 border rounded-4 mb-4">
                                            <div className="row g-3">
                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Designation / Role in Institution
                                                    </label>
                                                    <select
                                                        className={`form-select ${fieldErrors.rep_designation ? 'is-invalid' : ''}`}
                                                        value={form.rep_designation}
                                                        onChange={(e) => setForm({ ...form, rep_designation: e.target.value })}
                                                    >
                                                        <option value="">Select Designation</option>
                                                        <option value="Director / Principal">Director / Principal</option>
                                                        <option value="Vice Chancellor / Registrar">Vice Chancellor / Registrar</option>
                                                        <option value="Admissions Officer">Admissions Officer</option>
                                                        <option value="Academic Counselor">Academic Counselor</option>
                                                        <option value="Founder / Owner">Founder / Owner</option>
                                                        <option value="Department Coordinator">Department Coordinator</option>
                                                        <option value="Administrator">Administrator</option>
                                                        <option value="Other">Other</option>
                                                    </select>
                                                    {form.rep_designation === 'Other' && (
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-sm mt-2"
                                                            placeholder="Specify your designation (e.g. Dean, Trustee)"
                                                            value={form.rep_other_designation}
                                                            onChange={(e) => setForm({ ...form, rep_other_designation: e.target.value })}
                                                        />
                                                    )}
                                                    {fieldErrors.rep_designation && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.rep_designation[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Department / Desk
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control ${fieldErrors.rep_department ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. Admissions Desk, Registrar Office"
                                                        value={form.rep_department}
                                                        onChange={(e) => setForm({ ...form, rep_department: e.target.value })}
                                                    />
                                                    {fieldErrors.rep_department && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.rep_department[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-md-4">
                                                    <label className="form-label small fw-semibold text-secondary">
                                                        Alternate / Landline Number
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        className={`form-control ${fieldErrors.rep_alternate_phone ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. 033-2241-XXXX or helpline"
                                                        value={form.rep_alternate_phone}
                                                        onChange={(e) => setForm({ ...form, rep_alternate_phone: e.target.value })}
                                                    />
                                                    {fieldErrors.rep_alternate_phone && (
                                                        <div className="invalid-feedback d-block">{fieldErrors.rep_alternate_phone[0]}</div>
                                                    )}
                                                </div>

                                                <div className="col-12 mt-2">
                                                    <label className="form-label small fw-semibold text-secondary d-block mb-2">
                                                        New Student Inquiry Notification Alerts
                                                    </label>
                                                    <div className="row g-3">
                                                        <div className="col-md-6">
                                                            <div className="p-3 bg-white rounded-3 border h-100">
                                                                <div className="form-check form-switch mb-1">
                                                                    <input
                                                                        className="form-check-input"
                                                                        type="checkbox"
                                                                        role="switch"
                                                                        id="repNotifyEmail"
                                                                        checked={Boolean(form.rep_notify_email)}
                                                                        onChange={(e) => setForm({ ...form, rep_notify_email: e.target.checked })}
                                                                    />
                                                                    <label className="form-check-label fw-semibold text-dark" htmlFor="repNotifyEmail">
                                                                        <i className="bi bi-envelope-fill text-primary me-1"></i>
                                                                        Email Alerts
                                                                    </label>
                                                                </div>
                                                                <div className="small text-muted">
                                                                    Receive instant email notifications when a student submits an admission inquiry.
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="col-md-6">
                                                            <div className="p-3 bg-white rounded-3 border h-100">
                                                                <div className="form-check form-switch mb-1">
                                                                    <input
                                                                        className="form-check-input"
                                                                        type="checkbox"
                                                                        role="switch"
                                                                        id="repNotifyWhatsapp"
                                                                        checked={Boolean(form.rep_notify_whatsapp)}
                                                                        onChange={(e) => setForm({ ...form, rep_notify_whatsapp: e.target.checked })}
                                                                    />
                                                                    <label className="form-check-label fw-semibold text-dark" htmlFor="repNotifyWhatsapp">
                                                                        <i className="bi bi-whatsapp text-success me-1"></i>
                                                                        WhatsApp Alerts
                                                                    </label>
                                                                </div>
                                                                <div className="small text-muted">
                                                                    Enable WhatsApp alert preference for incoming student admission leads.
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {isTeacher && (
                                    <>

                                {/* Teacher-Specific Qualifications & Pedagogy */}
                                <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                                    <i className="bi bi-mortarboard-fill text-primary"></i>
                                    <span>Teaching Qualifications, Mode &amp; Subjects</span>
                                </h5>

                                <div className="row g-3 mb-4">
                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">Gender</label>
                                        <select
                                            className="form-select"
                                            value={form.gender}
                                            onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                        >
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">Teaching Experience (Years)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="50"
                                            className="form-control"
                                            placeholder="e.g. 5"
                                            value={form.experience}
                                            onChange={(e) => setForm({ ...form, experience: e.target.value })}
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label small fw-semibold text-secondary">Timings / Availability</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="e.g. 5 PM - 8 PM (Mon-Sat)"
                                            value={form.timings}
                                            onChange={(e) => setForm({ ...form, timings: e.target.value })}
                                        />
                                    </div>

                                    {/* Hourly Tuition Fee */}
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Hourly Tuition Fee (₹ / hour)
                                        </label>
                                        <div className="input-group">
                                            <span className="input-group-text bg-light fw-bold text-dark">₹</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max="999999"
                                                step="any"
                                                className={`form-control ${fieldErrors.hourly_rate ? 'is-invalid' : ''}`}
                                                placeholder="e.g. 300"
                                                value={form.hourly_rate}
                                                onChange={(e) => {
                                                    setForm({ ...form, hourly_rate: e.target.value });
                                                    if (fieldErrors.hourly_rate) {
                                                        setFieldErrors((prev) => ({ ...prev, hourly_rate: undefined }));
                                                    }
                                                }}
                                            />
                                            <span className="input-group-text bg-light text-secondary fw-semibold">/ hr</span>
                                        </div>
                                        <div className="form-text small text-muted">
                                            Displayed on your public tutor card and profile (e.g., ₹300 / hr). Leave blank if negotiable.
                                        </div>
                                        {fieldErrors.hourly_rate && (
                                            <div className="invalid-feedback d-block">{fieldErrors.hourly_rate[0]}</div>
                                        )}
                                    </div>

                                    {/* Flying Tutor Toggle */}
                                    <div className="col-md-6 d-flex align-items-center">
                                        <div className="p-3 rounded-3 border bg-light w-100">
                                            <div className="form-check form-switch mb-1">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    role="switch"
                                                    id="editProfileFlyingTutor"
                                                    checked={Boolean(form.is_flying_tutor)}
                                                    onChange={(e) => setForm({ ...form, is_flying_tutor: e.target.checked })}
                                                />
                                                <label className="form-check-label fw-semibold text-dark" htmlFor="editProfileFlyingTutor">
                                                    <i className="bi bi-send-fill text-primary me-1"></i>
                                                    Available as Flying / Home-Visit Tutor
                                                </label>
                                            </div>
                                            <div className="small text-muted">
                                                Enable this if you travel to students&apos; homes for in-person tuition.
                                            </div>
                                        </div>
                                    </div>

                                    {/* Teaching Mode */}
                                    <div className="col-12">
                                        <label className="form-label small fw-semibold text-secondary d-block">
                                            Teaching Mode (Select all that apply)
                                        </label>
                                        <div className="d-flex flex-wrap gap-2">
                                            {modes.length > 0 ? (
                                                modes.map((m) => {
                                                    const isChecked = form.teaching_mode.includes(String(m.id)) || form.teaching_mode.includes(m.name);
                                                    return (
                                                        <label
                                                            key={m.id}
                                                            className={`btn btn-sm rounded-pill px-3 py-2 border ${
                                                                isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                className="d-none"
                                                                checked={isChecked}
                                                                onChange={() => handleMultiSelect('teaching_mode', m.id)}
                                                            />
                                                            <i className={`bi ${isChecked ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                            {m.name}
                                                        </label>
                                                    );
                                                })
                                            ) : (
                                                ['Home Tuition (Doorstep)', 'Online 1-on-1', 'Both (Home & Online)'].map((m) => {
                                                    const isChecked = form.teaching_mode.includes(m);
                                                    return (
                                                        <label
                                                            key={m}
                                                            className={`btn btn-sm rounded-pill px-3 py-2 border ${
                                                                isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                className="d-none"
                                                                checked={isChecked}
                                                                onChange={() => handleMultiSelect('teaching_mode', m)}
                                                            />
                                                            <i className={`bi ${isChecked ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                            {m}
                                                        </label>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>

                                    {/* Preferred Teaching Areas / Localities (shown when Flying Tutor or Offline/Both mode is selected) */}
                                    {(form.is_flying_tutor ||
                                        (form.teaching_mode || []).some((selectedVal) => {
                                            const strVal = String(selectedVal).toLowerCase();
                                            if (/offline|home|both|doorstep/.test(strVal)) return true;
                                            const matchedMode = (modes || []).find((m) => String(m.id) === String(selectedVal));
                                            return matchedMode ? /offline|home|both|doorstep/i.test(String(matchedMode.name || '')) : false;
                                        })) && (
                                        <div className="col-12">
                                            <div className="p-3 rounded-3 border bg-light-subtle">
                                                <label className="form-label small fw-semibold text-dark d-flex align-items-center gap-2">
                                                    <i className="bi bi-geo-alt-fill text-primary"></i>
                                                    <span>Preferred Teaching Areas / Localities</span>
                                                    {form.is_flying_tutor && (
                                                        <span className="badge bg-primary-subtle text-primary rounded-pill">Flying Tutor</span>
                                                    )}
                                                </label>
                                                <PreferredAreasInput
                                                    value={form.preferred_areas}
                                                    onChange={(val) => {
                                                        setForm((prev) => ({ ...prev, preferred_areas: val }));
                                                        if (fieldErrors.preferred_areas) {
                                                            setFieldErrors((prev) => ({ ...prev, preferred_areas: undefined }));
                                                        }
                                                    }}
                                                    error={fieldErrors.preferred_areas}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Qualifications */}
                                    <div className="col-12">
                                        <label className="form-label small fw-semibold text-secondary d-block">
                                            Highest Qualifications
                                        </label>
                                        <div className="d-flex flex-wrap gap-2">
                                            {qualifications.map((q) => {
                                                const isChecked = form.qualification.includes(String(q.id)) || form.qualification.includes(q.name);
                                                return (
                                                    <label
                                                        key={q.id}
                                                        className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                            isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            className="d-none"
                                                            checked={isChecked}
                                                            onChange={() => handleMultiSelect('qualification', q.id)}
                                                        />
                                                        {q.name}
                                                    </label>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => setShowOtherQualification(!showOtherQualification)}
                                                className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                    showOtherQualification ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                }`}
                                            >
                                                <i className={`bi ${showOtherQualification ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                Other
                                            </button>
                                        </div>
                                            {showOtherQualification && (
                                            <div className="mt-2">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Enter custom qualification(s), e.g. B.Tech, M.Sc, B.A., M.A., B.Com, M.Com, MCA, Ph.D, Diploma (comma-separated)"
                                                    value={otherQualification}
                                                    onChange={(e) => setOtherQualification(e.target.value)}
                                                />
                                                <div className="form-text small text-muted">
                                                    Enter any additional degrees or qualifications manually.
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Specialization / Major & Teaching Credentials */}
                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Specialization / Major
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control ${fieldErrors.specialization ? 'is-invalid' : ''}`}
                                            placeholder="e.g. Mathematics, Computer Science, English Literature"
                                            value={form.specialization}
                                            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                                        />
                                        <div className="form-text small text-muted">
                                            Displayed alongside your highest degree on your public tutor card.
                                        </div>
                                        {fieldErrors.specialization && (
                                            <div className="invalid-feedback d-block">{fieldErrors.specialization[0]}</div>
                                        )}
                                    </div>

                                    <div className="col-md-6">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Teaching Credentials / Certifications (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            className={`form-control ${fieldErrors.teaching_credentials ? 'is-invalid' : ''}`}
                                            placeholder="e.g. B.Ed, UGC NET, GATE, CTET, Certified Trainer"
                                            value={form.teaching_credentials}
                                            onChange={(e) => setForm({ ...form, teaching_credentials: e.target.value })}
                                        />
                                        <div className="d-flex flex-wrap gap-1 mt-1">
                                            {['B.Ed', 'UGC NET', 'GATE', 'CTET', 'Certified Trainer'].map((cred) => {
                                                const currentParts = String(form.teaching_credentials || '')
                                                    .split(',')
                                                    .map((s) => s.trim())
                                                    .filter(Boolean);
                                                const active = currentParts.some((p) => p.toLowerCase() === cred.toLowerCase());
                                                return (
                                                    <button
                                                        key={cred}
                                                        type="button"
                                                        className={`btn btn-sm rounded-pill px-2 py-0 border ${active ? 'btn-primary text-white' : 'btn-light text-secondary'}`}
                                                        style={{ fontSize: '0.72rem' }}
                                                        onClick={() => {
                                                            const next = active
                                                                ? currentParts.filter((p) => p.toLowerCase() !== cred.toLowerCase())
                                                                : [...currentParts, cred];
                                                            setForm({ ...form, teaching_credentials: next.join(', ') });
                                                        }}
                                                    >
                                                        {active ? '✓ ' : '+ '}{cred}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        {fieldErrors.teaching_credentials && (
                                            <div className="invalid-feedback d-block">{fieldErrors.teaching_credentials[0]}</div>
                                        )}
                                    </div>

                                    {/* Subjects Taught */}
                                    <div className="col-12">
                                        <label className="form-label small fw-semibold text-secondary d-block">
                                            Subjects Taught
                                        </label>
                                        <div className="d-flex flex-wrap gap-2">
                                            {subjects.map((sub) => {
                                                const isChecked = form.subjects.includes(String(sub.id)) || form.subjects.includes(sub.name);
                                                return (
                                                    <label
                                                        key={sub.id}
                                                        className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                            isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            className="d-none"
                                                            checked={isChecked}
                                                            onChange={() => handleMultiSelect('subjects', sub.id)}
                                                        />
                                                        {sub.name}
                                                    </label>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => setShowOtherSubjects(!showOtherSubjects)}
                                                className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                    showOtherSubjects ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                }`}
                                            >
                                                <i className={`bi ${showOtherSubjects ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                Other
                                            </button>
                                        </div>
                                        {showOtherSubjects && (
                                            <div className="mt-2">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Enter custom subject(s), e.g. Computer Science, Economics (comma-separated)"
                                                    value={otherSubjects}
                                                    onChange={(e) => setOtherSubjects(e.target.value)}
                                                />
                                                <div className="form-text small text-muted">
                                                    Enter any additional subjects manually.
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Boards & Classes Taught */}
                                    <div className="col-12">
                                        <label className="form-label small fw-semibold text-secondary d-block">
                                            School Boards Covered
                                        </label>
                                        <div className="d-flex flex-wrap gap-2">
                                            {boards.map((b) => {
                                                const isChecked = form.board.includes(String(b.id)) || form.board.includes(b.name);
                                                return (
                                                    <label
                                                        key={b.id}
                                                        className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                            isChecked ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            className="d-none"
                                                            checked={isChecked}
                                                            onChange={() => handleMultiSelect('board', b.id)}
                                                        />
                                                        {b.name}
                                                    </label>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => setShowOtherBoards(!showOtherBoards)}
                                                className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                                    showOtherBoards ? 'btn-primary text-white' : 'btn-light text-secondary'
                                                }`}
                                            >
                                                <i className={`bi ${showOtherBoards ? 'bi-check2' : 'bi-plus'} me-1`}></i>
                                                Other
                                            </button>
                                        </div>
                                        {showOtherBoards && (
                                            <div className="mt-2">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    placeholder="Enter custom board(s), e.g. Cambridge, IB, IGCSE (comma-separated)"
                                                    value={otherBoards}
                                                    onChange={(e) => setOtherBoards(e.target.value)}
                                                />
                                                <div className="form-text small text-muted">
                                                    Enter any additional school boards manually.
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Bio / Teaching Methodology */}
                                    <div className="col-12">
                                        <label className="form-label small fw-semibold text-secondary">
                                            Teacher Bio &amp; Pedagogy (Displayed on your Public Profile)
                                        </label>
                                        <RichTextEditor
                                            value={form.description}
                                            onChange={(val) => setForm({ ...form, description: val })}
                                            placeholder="Highlight your academic degree, teaching style, past student board examination results, and approach to conceptual clarity..."
                                            minHeight="180px"
                                        />
                                    </div>
                                </div>
                                    </>
                                )}

                                <div className="mt-4 pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-3">
                                    <div className="d-flex gap-2">
                                        <button
                                            type="submit"
                                            className="btn btn-primary-gradient rounded-pill px-4 py-2 fw-semibold shadow-sm"
                                            disabled={loading}
                                        >
                                            {loading ? 'Saving Profile...' : 'Save Profile Changes'}
                                        </button>
                                        <Link href="/dashboard" className="btn btn-outline-secondary rounded-pill px-4 py-2">
                                            Cancel
                                        </Link>
                                    </div>

                                    {isTeacher && (
                                        <Link
                                            href="/dashboard/demos"
                                            className="btn btn-light border rounded-pill px-3 py-2 small text-secondary d-inline-flex align-items-center gap-1"
                                        >
                                            <i className="bi bi-camera-video text-primary"></i>
                                            <span>Manage Demo Video Submissions</span>
                                        </Link>
                                    )}
                                </div>
                            </form>

                            {/* High-Security Document Verification Section (Teachers Only, separate form) */}
                            {isTeacher && (
                                <TeacherVerificationCard initialVerification={teacherVerification} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </FrontLayout>
    );
}
