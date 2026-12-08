import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import IndiaLocationSelector from '../../../Components/IndiaLocationSelector';
import PreferredAreasInput from '../../../Components/PreferredAreasInput';
import MapLocationPicker from '../../../components/MapLocationPicker';
import axios from 'axios';

function stripHtmlToPlainText(raw) {
    if (!raw) return '';
    const str = String(raw);
    if (!/<[a-z][\s\S]*>/i.test(str)) {
        return str.trim();
    }
    if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
        const withBreaks = str
            .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
            .replace(/<br\s*\/?>/gi, '\n');
        const doc = new DOMParser().parseFromString(withBreaks, 'text/html');
        return (doc.body.textContent || '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }
    return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function UpdateMore({
    teacher = {},
    user_id,
    states = [],
    boards = [],
    subjects = [],
    qualifications = [],
    modes = [],
    days = []
}) {
    const [form, setForm] = useState({
        gender: teacher?.gender || 'Male',
        whatsapp: teacher?.whatsapp || '',
        experience: teacher?.experience || '',
        description: stripHtmlToPlainText(teacher?.description || ''),
        address: teacher?.address || '',
        state: teacher?.state || '0',
        district: teacher?.district || '0',
        city: teacher?.city || '0',
        pincode: teacher?.pincode || '',
        street: teacher?.street || '',
        block: teacher?.block || '',
        post_office: teacher?.post_office || '',
        police_station: teacher?.police_station || '',
        latitude: teacher?.latitude || '',
        longitude: teacher?.longitude || '',
        timings: teacher?.timings || '',
        hourly_rate: teacher?.hourly_rate !== null && teacher?.hourly_rate !== undefined && teacher?.hourly_rate !== ''
            ? String(Number(teacher.hourly_rate))
            : '',
        is_flying_tutor: Boolean(teacher?.is_flying_tutor),
        preferred_areas: teacher?.preferred_areas || '',
        qualification: teacher?.qualification
            ? (Array.isArray(teacher.qualification) ? teacher.qualification : teacher.qualification.split(',').map(s => s.trim()))
            : [],
        teaching_mode: teacher?.teaching_mode
            ? (Array.isArray(teacher.teaching_mode) ? teacher.teaching_mode : teacher.teaching_mode.split(',').map(s => s.trim()))
            : [],
        board: teacher?.board
            ? (Array.isArray(teacher.board) ? teacher.board : teacher.board.split(',').map(s => s.trim()))
            : [],
        subjects: teacher?.subjects
            ? (Array.isArray(teacher.subjects) ? teacher.subjects : teacher.subjects.split(',').map(s => s.trim()))
            : [],
        days: teacher?.days
            ? (Array.isArray(teacher.days) ? teacher.days : teacher.days.split(',').map(s => s.trim()))
            : [],
    });

    const [districts, setDistricts] = useState([]);
    const [cities, setCities] = useState([]);
    const [detectingLocation, setDetectingLocation] = useState(false);

    // Extract any existing custom "other" entries that don't match predefined IDs or names
    const getInitialOther = (storedList, predefinedList) => {
        if (!Array.isArray(storedList)) return '';
        const knownIds = new Set((predefinedList || []).map((p) => String(p.id)));
        const knownNames = new Set((predefinedList || []).map((p) => String(p.name).trim().toLowerCase()));
        const others = storedList.filter((item) => {
            const s = String(item).trim();
            return s && !knownIds.has(s) && !knownNames.has(s.toLowerCase());
        });
        return others.join(', ');
    };

    const initialOtherQual = getInitialOther(
        teacher?.qualification
            ? (Array.isArray(teacher.qualification) ? teacher.qualification : teacher.qualification.split(',').map(s => s.trim()))
            : [],
        qualifications
    );

    const initialOtherSubj = getInitialOther(
        teacher?.subjects
            ? (Array.isArray(teacher.subjects) ? teacher.subjects : teacher.subjects.split(',').map(s => s.trim()))
            : [],
        subjects
    );

    const initialOtherBoard = getInitialOther(
        teacher?.board
            ? (Array.isArray(teacher.board) ? teacher.board : teacher.board.split(',').map(s => s.trim()))
            : [],
        boards
    );

    const [showOtherQualification, setShowOtherQualification] = useState(!!initialOtherQual);
    const [otherQualification, setOtherQualification] = useState(initialOtherQual);

    const [showOtherSubjects, setShowOtherSubjects] = useState(!!initialOtherSubj);
    const [otherSubjects, setOtherSubjects] = useState(initialOtherSubj);

    const [showOtherBoards, setShowOtherBoards] = useState(!!initialOtherBoard);
    const [otherBoards, setOtherBoards] = useState(initialOtherBoard);

    const handleDetectLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocation not supported by browser.');
            return;
        }
        setDetectingLocation(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((prev) => ({
                    ...prev,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                }));
                setDetectingLocation(false);
            },
            () => {
                alert('Could not determine current location.');
                setDetectingLocation(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleMultiSelect = (field, id) => {
        const strId = String(id);
        const current = [...(form[field] || [])].map(String);
        const idx = current.indexOf(strId);
        if (idx > -1) {
            current.splice(idx, 1);
        } else {
            current.push(strId);
        }
        setForm((prev) => ({ ...prev, [field]: current }));
    };

    useEffect(() => {
        if (form.state && form.state !== '0') {
            axios.get(`/get-districts?state_id=${form.state}`).then((res) => {
                setDistricts(res.data || []);
            }).catch(() => {
                axios.get(`/getDistrictAjax/${form.state}`).then((res) => setDistricts(res.data || [])).catch(() => {});
            });
        }
        if (form.district && form.district !== '0') {
            axios.get(`/get-cities?district_id=${form.district}`).then((res) => {
                setCities(res.data || []);
            }).catch(() => {
                axios.get(`/getCityAjax/${form.district}`).then((res) => setCities(res.data || [])).catch(() => {});
            });
        }
    }, []);

    const handleStateChange = async (e) => {
        const sId = e.target.value;
        setForm((prev) => ({ ...prev, state: sId, district: '0', city: '0' }));
        setDistricts([]);
        setCities([]);
        if (sId && sId !== '0') {
            try {
                const res = await axios.get(`/get-districts?state_id=${sId}`);
                setDistricts(res.data || []);
            } catch {
                const res = await axios.get(`/getDistrictAjax/${sId}`);
                setDistricts(res.data || []);
            }
        }
    };

    const handleDistrictChange = async (e) => {
        const dId = e.target.value;
        setForm((prev) => ({ ...prev, district: dId, city: '0' }));
        setCities([]);
        if (dId && dId !== '0') {
            try {
                const res = await axios.get(`/get-cities?district_id=${dId}`);
                setCities(res.data || []);
            } catch {
                const res = await axios.get(`/getCityAjax/${dId}`);
                setCities(res.data || []);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const mergeWithOther = (selectedArr, isOtherActive, otherText, predefinedList) => {
            const knownIds = new Set((predefinedList || []).map((p) => String(p.id)));
            const knownNames = new Set((predefinedList || []).map((p) => String(p.name).trim().toLowerCase()));

            const result = (selectedArr || []).filter((val) => {
                const s = String(val).trim();
                return knownIds.has(s) || knownNames.has(s.toLowerCase());
            });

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

        const payload = {
            ...form,
            qualification: finalQualification,
            subjects: finalSubjects,
            board: finalBoard,
        };

        router.post(`/admin/teacher/updatemore/post/${user_id}`, payload);
    };

    return (
        <AdminLayout title="Update Extended Teacher Information">
            <Head title="Teacher Extended Profile" />

            <div className="card border-0 shadow-sm rounded-4 p-4">
                <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
                    <h5 className="fw-bold mb-0">Extended Profile Details</h5>
                    <Link href="/admin/teacher" className="btn btn-sm btn-secondary">
                        &larr; Back to List
                    </Link>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="row g-3 mb-4">
                        <div className="col-md-3">
                            <label className="form-label fw-semibold">Gender</label>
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

                        <div className="col-md-3">
                            <label className="form-label fw-semibold">WhatsApp</label>
                            <input
                                type="text"
                                className="form-control"
                                value={form.whatsapp}
                                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label fw-semibold">Experience (Years)</label>
                            <input
                                type="number"
                                className="form-control"
                                value={form.experience}
                                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label fw-semibold">Timings</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 4 PM - 8 PM"
                                value={form.timings}
                                onChange={(e) => setForm({ ...form, timings: e.target.value })}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label fw-semibold">Hourly Tuition Fee (₹ / hour)</label>
                            <div className="input-group">
                                <span className="input-group-text">₹</span>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    className="form-control"
                                    placeholder="e.g. 300"
                                    value={form.hourly_rate}
                                    onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                                />
                                <span className="input-group-text">/ hr</span>
                            </div>
                        </div>

                        <div className="col-md-8 d-flex align-items-end">
                            <div className="p-2 px-3 bg-light rounded-3 border w-100">
                                <div className="form-check form-switch mb-0">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        role="switch"
                                        id="adminUpdateMoreFlyingTutor"
                                        checked={Boolean(form.is_flying_tutor)}
                                        onChange={(e) => setForm({ ...form, is_flying_tutor: e.target.checked })}
                                    />
                                    <label className="form-check-label fw-semibold" htmlFor="adminUpdateMoreFlyingTutor">
                                        Available as Flying / Home-Visit Tutor (Travel to Student&apos;s Location)
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="col-12">
                            <label className="form-label fw-semibold">Preferred Teaching Areas / Localities</label>
                            <PreferredAreasInput
                                id="admin-updatemore-preferred-areas"
                                value={form.preferred_areas}
                                onChange={(val) => setForm({ ...form, preferred_areas: val })}
                            />
                        </div>

                        <div className="col-12">
                            <h6 className="fw-bold text-dark border-bottom pb-2 mb-3">Pan-India Location &amp; Address</h6>
                            <IndiaLocationSelector
                                stateValue={form.state}
                                cityValue={form.city}
                                areaValue={form.address}
                                pincodeValue={form.pincode}
                                onStateChange={(st) => setForm((prev) => ({ ...prev, state: st, city: '' }))}
                                onCityChange={(ct) => setForm((prev) => ({ ...prev, city: ct }))}
                                onAreaChange={(ar) => setForm((prev) => ({ ...prev, address: ar }))}
                                onPincodeChange={(pin) => setForm((prev) => ({ ...prev, pincode: pin }))}
                                stateColClass="col-md-6"
                                cityColClass="col-md-6"
                                areaColClass="col-md-8"
                                pincodeColClass="col-md-4"
                            />
                        </div>

                        <div className="col-12 mt-2">
                            <div className="p-3 bg-light rounded-3 border">
                                <label className="form-label fw-bold mb-2 d-flex align-items-center gap-1">
                                    <i className="bi bi-geo-alt-fill text-primary"></i>
                                    Serving GPS Coordinates &amp; Interactive Map Location
                                </label>
                                <MapLocationPicker
                                    latitude={form.latitude}
                                    longitude={form.longitude}
                                    onChange={({ lat, lng, area, pincode }) => {
                                        setForm((prev) => ({
                                            ...prev,
                                            latitude: lat,
                                            longitude: lng,
                                            ...(area && !prev.address ? { address: area } : {}),
                                            ...(pincode && !prev.pincode ? { pincode: pincode } : {}),
                                        }));
                                    }}
                                    stateName={form.state}
                                    cityName={form.city}
                                    areaName={form.address}
                                    pincode={form.pincode}
                                    height="340px"
                                />
                            </div>
                        </div>

                        <div className="col-12">
                            <label className="form-label fw-semibold">Qualifications</label>
                            <div className="d-flex flex-wrap gap-2">
                                {qualifications.map((q) => {
                                    const isSelected = form.qualification.includes(String(q.id));
                                    return (
                                        <button
                                            type="button"
                                            key={q.id}
                                            onClick={() => handleMultiSelect('qualification', q.id)}
                                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        >
                                            {isSelected && '✓ '}
                                            {q.name}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => setShowOtherQualification(!showOtherQualification)}
                                    className={`btn btn-sm ${showOtherQualification ? 'btn-primary' : 'btn-outline-secondary'}`}
                                >
                                    {showOtherQualification && '✓ '}
                                    Other
                                </button>
                            </div>
                            {showOtherQualification && (
                                <div className="mt-2">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Enter custom qualification(s), e.g. B.Tech, MCA, B.Ed (comma-separated)"
                                        value={otherQualification}
                                        onChange={(e) => setOtherQualification(e.target.value)}
                                    />
                                    <div className="form-text small text-muted">
                                        Enter any additional qualifications manually.
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="col-12">
                            <label className="form-label fw-semibold">Subjects Taught</label>
                            <div className="d-flex flex-wrap gap-2">
                                {subjects.map((sub) => {
                                    const isSelected = form.subjects.includes(String(sub.id));
                                    return (
                                        <button
                                            type="button"
                                            key={sub.id}
                                            onClick={() => handleMultiSelect('subjects', sub.id)}
                                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        >
                                            {isSelected && '✓ '}
                                            {sub.name}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => setShowOtherSubjects(!showOtherSubjects)}
                                    className={`btn btn-sm ${showOtherSubjects ? 'btn-primary' : 'btn-outline-secondary'}`}
                                >
                                    {showOtherSubjects && '✓ '}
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

                        <div className="col-12">
                            <label className="form-label fw-semibold">Boards</label>
                            <div className="d-flex flex-wrap gap-2">
                                {boards.map((b) => {
                                    const isSelected = form.board.includes(String(b.id));
                                    return (
                                        <button
                                            type="button"
                                            key={b.id}
                                            onClick={() => handleMultiSelect('board', b.id)}
                                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        >
                                            {isSelected && '✓ '}
                                            {b.name}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => setShowOtherBoards(!showOtherBoards)}
                                    className={`btn btn-sm ${showOtherBoards ? 'btn-primary' : 'btn-outline-secondary'}`}
                                >
                                    {showOtherBoards && '✓ '}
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

                        <div className="col-12">
                            <label className="form-label fw-semibold">Teaching Mode</label>
                            <div className="d-flex flex-wrap gap-2">
                                {modes.map((m) => {
                                    const isSelected = form.teaching_mode.includes(String(m.id));
                                    return (
                                        <button
                                            type="button"
                                            key={m.id}
                                            onClick={() => handleMultiSelect('teaching_mode', m.id)}
                                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        >
                                            {isSelected && '✓ '}
                                            {m.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-12">
                            <label className="form-label fw-semibold">Available Days</label>
                            <div className="d-flex flex-wrap gap-2">
                                {days.map((d) => {
                                    const isSelected = form.days.includes(String(d.id));
                                    return (
                                        <button
                                            type="button"
                                            key={d.id}
                                            onClick={() => handleMultiSelect('days', d.id)}
                                            className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        >
                                            {isSelected && '✓ '}
                                            {d.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-12">
                            <label className="form-label fw-semibold">Detailed Description / Bio</label>
                            <textarea
                                rows="4"
                                className="form-control"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            ></textarea>
                        </div>
                    </div>

                    <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-primary px-4">
                            Save Extended Details
                        </button>
                        <Link href="/admin/teacher" className="btn btn-outline-secondary">
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
