import React from 'react';
import IndiaLocationSelector from './IndiaLocationSelector';
import MapLocationPicker from '../components/MapLocationPicker';
import RichTextEditor from '../components/RichTextEditor';

export const INSTITUTION_TYPE_OPTIONS = [
    { value: 'coaching_institute', label: 'Coaching Institute', icon: 'bi-building' },
    { value: 'school', label: 'School', icon: 'bi-backpack4' },
    { value: 'college', label: 'College', icon: 'bi-mortarboard' },
    { value: 'university', label: 'University', icon: 'bi-bank' },
];

export const FACILITY_OPTIONS = [
    'Library',
    'Computer Lab',
    'Science Labs',
    'Smart Classrooms',
    'Hostel',
    'Transport / Bus',
    'Sports Complex',
    'Cafeteria / Canteen',
    'Wi-Fi Campus',
    'CCTV Security',
    'Auditorium',
    'Medical Room',
    'Scholarship Desk',
    'Placement Cell',
    'AC Classrooms',
    'Doubt Clearing Room',
];

const COACHING_EXAMS = ['JEE Main & Adv', 'NEET Medical', 'UPSC / WBCS', 'Banking / SSC', 'Board Tuition (CBSE/ICSE/WBBSE)', 'CAT / MBA', 'GATE', 'CLAT / Law', 'CUET', 'Foundation (Class 6-10)'];
const BATCH_MODES = ['Offline Classroom', 'Live Online', 'Hybrid'];
const SCHOOL_BOARDS = ['CBSE', 'ICSE / ISC', 'WBBSE / WBCHSE', 'IB', 'IGCSE / Cambridge', 'State Board', 'NIOS'];
const COLLEGE_STREAMS = ['Science', 'Commerce', 'Arts & Humanities', 'Engineering & Tech', 'Medical & Allied', 'Management / BBA / MBA', 'Law', 'Computer Applications (BCA/MCA)'];
const DEGREE_LEVELS = ['UG (Undergraduate)', 'PG (Postgraduate)', 'Diploma / Certificate', 'Integrated', 'PhD / Doctoral'];
const UNI_APPROVALS = ['UGC', 'AICTE', 'NAAC Accredited', 'NIRF Ranked', 'BCI', 'NMC / MCI', 'PCI', 'NBA'];
const ENTRANCE_EXAMS = ['CUET', 'JEE Main', 'NEET', 'GATE', 'CAT / MAT', 'CLAT', 'WBJEE', 'University Own Entrance', 'Direct Merit'];

const CATEGORY_META = {
    coaching_institute: {
        nameLabel: 'Coaching Institute Name *',
        namePlaceholder: 'e.g. Apex IIT-JEE & NEET Academy',
        taglinePlaceholder: 'e.g. Shaping Future Engineers & Doctors Since 2005',
        emailPlaceholder: 'admissions@coachingacademy.in',
        feePlaceholder: 'e.g. ₹25,000 – ₹1,20,000 / year',
        overviewLabel: 'Coaching Institute Overview',
        overviewPlaceholder: 'Describe your coaching pedagogy, faculty expertise, test series, doubt-clearing support, and track record...',
        admissionPlaceholder: 'Explain batch enrollment steps, scholarship test, demo class booking, and counseling...',
        programsTitle: '5. Coaching Batches / Courses & Fee Structure',
        addProgramLabel: 'Add Batch / Course',
        programBadge: 'Batch / Course',
        programTitlePlaceholder: 'e.g. 2-Year IIT-JEE Classroom / NEET Dropper Batch',
        programLevelPlaceholder: 'Target (e.g. Class 11–12 / Dropper)',
        programDurationPlaceholder: 'Duration (e.g. 1 Yr / 6 Mos)',
        programFeePlaceholder: 'Batch Fee (e.g. ₹45,000 / year)',
        programSeatPlaceholder: 'Batch Size (e.g. 30 Students)',
        programEligibilityPlaceholder: 'Eligibility (e.g. Class 10 Passed / Entrance Test)',
        logoLabel: 'Institute Logo',
        coverLabel: 'Institute / Classroom Cover Image',
        brochureLabel: 'Course Brochure / Fee Card (PDF)',
        addressTitle: '7. Center Address & Map Coordinates (Radius Search)',
        streetPlaceholder: 'e.g. 2nd Floor, Park Plaza, Main Road',
        facilities: [
            'AC Classrooms',
            'Smart Classrooms',
            'Doubt Clearing Room',
            'Library',
            'Computer Lab',
            'Wi-Fi Campus',
            'CCTV Security',
            'Scholarship Desk',
            'Hostel',
            'Transport / Bus',
            'Cafeteria / Canteen',
        ],
    },
    school: {
        nameLabel: 'School Name *',
        namePlaceholder: "e.g. St. Xavier's Collegiate School / Delhi Public School",
        taglinePlaceholder: 'e.g. Nurturing Excellence, Discipline & Character Since 1985',
        emailPlaceholder: 'admissions@school.edu.in',
        feePlaceholder: 'e.g. ₹3,500 – ₹8,500 / month',
        overviewLabel: 'School Overview & Vision',
        overviewPlaceholder: 'Describe your school philosophy, academic excellence, co-curricular activities, sports, and student safety...',
        admissionPlaceholder: 'Explain admission age criteria, interaction/assessment dates, and required documents (Birth Certificate, TC, etc.)...',
        programsTitle: '5. Classes / Streams & Fee Structure',
        addProgramLabel: 'Add Class / Stream',
        programBadge: 'Class / Stream',
        programTitlePlaceholder: 'e.g. Primary (Class 1–5) / Class 11–12 Science',
        programLevelPlaceholder: 'Wing (e.g. Primary / Secondary / HS)',
        programDurationPlaceholder: 'Session (e.g. Annual)',
        programFeePlaceholder: 'Tuition Fee (e.g. ₹4,500 / month)',
        programSeatPlaceholder: 'Seats / Section (e.g. 35 / Section)',
        programEligibilityPlaceholder: 'Age / Criteria (e.g. Min Age 6 Yrs / Board %)',
        logoLabel: 'School Crest / Logo',
        coverLabel: 'School Campus Cover Image',
        brochureLabel: 'School Prospectus / Admission Guide (PDF)',
        addressTitle: '7. School Campus Address & Map Coordinates (Radius Search)',
        streetPlaceholder: 'e.g. 30 Mother Teresa Sarani, Park Street',
        facilities: [
            'Smart Classrooms',
            'Library',
            'Science Labs',
            'Computer Lab',
            'Sports Complex',
            'Transport / Bus',
            'Medical Room',
            'CCTV Security',
            'Auditorium',
            'Cafeteria / Canteen',
            'Hostel',
            'AC Classrooms',
        ],
    },
    college: {
        nameLabel: 'College Name *',
        namePlaceholder: "e.g. St. Xavier's College / Heritage Institute of Technology",
        taglinePlaceholder: 'e.g. Empowering Graduates for Global Careers',
        emailPlaceholder: 'admissions@college.edu.in',
        feePlaceholder: 'e.g. ₹40,000 – ₹1,80,000 / year',
        overviewLabel: 'College Overview & Heritage',
        overviewPlaceholder: 'Describe your college accreditation, departments, academic culture, internships, and campus life...',
        admissionPlaceholder: 'Explain merit-based / entrance-based admission process, cut-offs, counseling rounds, and documents required...',
        programsTitle: '5. Degree Programs & Fee Structure',
        addProgramLabel: 'Add Degree / Program',
        programBadge: 'Degree Program',
        programTitlePlaceholder: 'e.g. B.Tech CSE / B.Com (Hons) / BBA / M.Sc',
        programLevelPlaceholder: 'Level (e.g. UG / PG / Diploma)',
        programDurationPlaceholder: 'Duration (e.g. 3 Yrs / 4 Yrs)',
        programFeePlaceholder: 'Program Fee (e.g. ₹85,000 / year)',
        programSeatPlaceholder: 'Seat Intake (e.g. 120 Seats)',
        programEligibilityPlaceholder: 'Eligibility (e.g. 10+2 with 60% / WBJEE)',
        logoLabel: 'College Logo',
        coverLabel: 'College Campus Cover Image',
        brochureLabel: 'College Prospectus / Brochure (PDF)',
        addressTitle: '7. College Campus Address & Map Coordinates (Radius Search)',
        streetPlaceholder: 'e.g. Chowbaga Road, Anandapur',
        facilities: [
            'Library',
            'Computer Lab',
            'Science Labs',
            'Smart Classrooms',
            'Placement Cell',
            'Hostel',
            'Wi-Fi Campus',
            'Auditorium',
            'Sports Complex',
            'Cafeteria / Canteen',
            'Transport / Bus',
            'Scholarship Desk',
            'Medical Room',
            'CCTV Security',
        ],
    },
    university: {
        nameLabel: 'University Name *',
        namePlaceholder: 'e.g. University of Calcutta / Jadavpur University',
        taglinePlaceholder: 'e.g. Advancing Research, Innovation & Higher Education',
        emailPlaceholder: 'registrar@university.edu.in',
        feePlaceholder: 'e.g. ₹50,000 – ₹2,50,000 / year',
        overviewLabel: 'University Overview & Research Vision',
        overviewPlaceholder: 'Describe your university history, faculties, research centers, global collaborations, and campus ecosystem...',
        admissionPlaceholder: 'Explain entrance exams (CUET/JEE/GATE/University test), online application, counseling, and PhD admission process...',
        programsTitle: '5. University Programs (UG / PG / PhD) & Fee Structure',
        addProgramLabel: 'Add Program',
        programBadge: 'Program',
        programTitlePlaceholder: 'e.g. B.Tech CSE / MBA / M.Sc Physics / PhD',
        programLevelPlaceholder: 'Level (e.g. UG / PG / PhD)',
        programDurationPlaceholder: 'Duration (e.g. 4 Yrs / 2 Yrs)',
        programFeePlaceholder: 'Program Fee (e.g. ₹1,10,000 / year)',
        programSeatPlaceholder: 'Seat Intake (e.g. 180 Seats)',
        programEligibilityPlaceholder: 'Eligibility (e.g. 10+2 / Graduation / GATE)',
        logoLabel: 'University Emblem / Logo',
        coverLabel: 'University Campus Cover Image',
        brochureLabel: 'University Prospectus / Brochure (PDF)',
        addressTitle: '7. Campus Address & Map Coordinates (Radius Search)',
        streetPlaceholder: 'e.g. 87/1, College Street, Main Administrative Campus',
        facilities: [
            'Library',
            'Science Labs',
            'Computer Lab',
            'Smart Classrooms',
            'Hostel',
            'Placement Cell',
            'Scholarship Desk',
            'Wi-Fi Campus',
            'Auditorium',
            'Sports Complex',
            'Cafeteria / Canteen',
            'Transport / Bus',
            'Medical Room',
            'CCTV Security',
        ],
    },
};

/**
 * Shared Institution Form Component
 * Used by BOTH Institution Self-Management Dashboard AND Admin Panel Create/Edit
 */
export default function InstitutionFormFields({
    form,
    setForm,
    files,
    setFiles,
    errors = {},
    isAdmin = false,
    allowTypeChange = true,
    users = [],
}) {
    const details = form.details || {};
    const facilities = Array.isArray(form.facilities) ? form.facilities : [];
    const programs = Array.isArray(form.programs) ? form.programs : [];
    const meta = CATEGORY_META[form.institution_type] || CATEGORY_META.coaching_institute;
    const activeFacilitiesList = meta.facilities || FACILITY_OPTIONS;

    const setDetail = (key, val) => {
        setForm((prev) => ({
            ...prev,
            details: {
                ...(prev.details || {}),
                [key]: val,
            },
        }));
    };

    const toggleDetailArray = (key, item) => {
        const current = Array.isArray(details[key]) ? [...details[key]] : [];
        const idx = current.indexOf(item);
        if (idx > -1) current.splice(idx, 1);
        else current.push(item);
        setDetail(key, current);
    };

    const toggleFacility = (fac) => {
        const current = [...facilities];
        const idx = current.indexOf(fac);
        if (idx > -1) current.splice(idx, 1);
        else current.push(fac);
        setForm((prev) => ({ ...prev, facilities: current }));
    };

    const addProgram = () => {
        setForm((prev) => ({
            ...prev,
            programs: [
                ...(prev.programs || []),
                { title: '', level: '', duration: '', mode: 'Offline', fee_amount: '', seat_intake: '', eligibility: '', description: '' },
            ],
        }));
    };

    const updateProgram = (index, field, val) => {
        setForm((prev) => {
            const list = [...(prev.programs || [])];
            list[index] = { ...list[index], [field]: val };
            return { ...prev, programs: list };
        });
    };

    const removeProgram = (index) => {
        setForm((prev) => ({
            ...prev,
            programs: (prev.programs || []).filter((_, i) => i !== index),
        }));
    };

    return (
        <div className="institution-form-fields">
            {/* 1. BASIC ORGANIZATION INFORMATION */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-building-fill text-primary"></i>
                <span>1. Basic Organization Information</span>
            </h5>

            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Institution Category *</label>
                    <select
                        className="form-select"
                        value={form.institution_type}
                        onChange={(e) => setForm({ ...form, institution_type: e.target.value })}
                        disabled={!allowTypeChange}
                        required
                    >
                        {INSTITUTION_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>

                <div className="col-md-8">
                    <label className="form-label small fw-semibold text-secondary">
                        {meta.nameLabel}
                    </label>
                    <input
                        type="text"
                        className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                        placeholder={meta.namePlaceholder}
                        value={form.name || ''}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>

                <div className="col-md-6">
                    <label className="form-label small fw-semibold text-secondary">Tagline / Short Motto</label>
                    <input
                        type="text"
                        className="form-control"
                        placeholder={meta.taglinePlaceholder}
                        value={form.tagline || ''}
                        onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    />
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Established Year</label>
                    <input
                        type="number"
                        min="1800"
                        max={new Date().getFullYear()}
                        className="form-control"
                        placeholder="e.g. 2008"
                        value={form.established_year || ''}
                        onChange={(e) => setForm({ ...form, established_year: e.target.value })}
                    />
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Ownership Type</label>
                    <select
                        className="form-select"
                        value={form.ownership_type || ''}
                        onChange={(e) => setForm({ ...form, ownership_type: e.target.value })}
                    >
                        <option value="">Select Ownership</option>
                        <option value="Private">Private</option>
                        <option value="Government">Government</option>
                        <option value="Government Aided">Government Aided</option>
                        <option value="Trust / Society">Trust / Society</option>
                        <option value="Public-Private">Public-Private</option>
                    </select>
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Official Phone *</label>
                    <input
                        type="tel"
                        className="form-control"
                        placeholder="Phone / Helpline"
                        value={form.phone || ''}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">WhatsApp Number</label>
                    <input
                        type="tel"
                        className="form-control"
                        placeholder="WhatsApp for admissions"
                        value={form.whatsapp || ''}
                        onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    />
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Official Email</label>
                    <input
                        type="email"
                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                        placeholder={meta.emailPlaceholder}
                        value={form.email || ''}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                <div className="col-md-3">
                    <label className="form-label small fw-semibold text-secondary">Website URL</label>
                    <input
                        type="url"
                        className={`form-control ${errors.website ? 'is-invalid' : ''}`}
                        placeholder="https://www.example.edu"
                        value={form.website || ''}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                    />
                    {errors.website && <div className="invalid-feedback">{errors.website}</div>}
                </div>

                <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">Admission Status</label>
                    <select
                        className="form-select"
                        value={form.admission_status || 'open'}
                        onChange={(e) => setForm({ ...form, admission_status: e.target.value })}
                    >
                        <option value="open">Admissions Open</option>
                        <option value="upcoming">Admissions Upcoming</option>
                        <option value="closed">Admissions Closed</option>
                    </select>
                </div>

                <div className="col-md-8">
                    <label className="form-label small fw-semibold text-secondary">Overall Fee Range</label>
                    <input
                        type="text"
                        className="form-control"
                        placeholder={meta.feePlaceholder}
                        value={form.fee_range || ''}
                        onChange={(e) => setForm({ ...form, fee_range: e.target.value })}
                    />
                </div>
            </div>

            {/* 2. CATEGORY-SPECIFIC ACADEMIC DETAILS */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                <i className="bi bi-mortarboard-fill text-primary"></i>
                <span>
                    2.{' '}
                    {form.institution_type === 'coaching_institute'
                        ? 'Coaching Institute Details (Exams, Batches & Results)'
                        : form.institution_type === 'school'
                        ? 'School Academics (Board, Grades & Medium)'
                        : form.institution_type === 'college'
                        ? 'College Academics (Affiliation, Accreditation & Placements)'
                        : 'University Academics (Approvals, Faculties & Rankings)'}
                </span>
            </h5>

            <div className="p-3 p-md-4 bg-light rounded-4 border mb-4">
                {/* COACHING INSTITUTE FIELDS */}
                {form.institution_type === 'coaching_institute' && (
                    <div className="row g-3">
                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary d-block">Target Exams &amp; Categories</label>
                            <div className="d-flex flex-wrap gap-2">
                                {COACHING_EXAMS.map((exam) => {
                                    const active = (details.target_exams || []).includes(exam);
                                    return (
                                        <button
                                            key={exam}
                                            type="button"
                                            onClick={() => toggleDetailArray('target_exams', exam)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-primary text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {active && <i className="bi bi-check2 me-1"></i>}
                                            {exam}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary d-block">Batch Modes</label>
                            <div className="d-flex flex-wrap gap-2">
                                {BATCH_MODES.map((mode) => {
                                    const active = (details.batch_modes || []).includes(mode);
                                    return (
                                        <button
                                            key={mode}
                                            type="button"
                                            onClick={() => toggleDetailArray('batch_modes', mode)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-success text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {mode}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Demo Class Availability</label>
                            <select
                                className="form-select"
                                value={details.demo_class_available ? 'yes' : 'no'}
                                onChange={(e) => setDetail('demo_class_available', e.target.value === 'yes')}
                            >
                                <option value="yes">Yes — Free Demo / Trial Class Available</option>
                                <option value="no">No Demo Class</option>
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Batch Timings</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Morning 7AM-10AM, Evening 4PM-8PM"
                                value={details.batch_timings || ''}
                                onChange={(e) => setDetail('batch_timings', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Average Batch Size</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 25–30 students per batch"
                                value={details.batch_size || ''}
                                onChange={(e) => setDetail('batch_size', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Faculty Strength</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 15+ IIT/NIT/PhD Educators"
                                value={details.faculty_count || ''}
                                onChange={(e) => setDetail('faculty_count', e.target.value)}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary">Past Results &amp; Rank Highlights</label>
                            <RichTextEditor
                                value={details.past_results || ''}
                                onChange={(val) => setDetail('past_results', val)}
                                placeholder="Highlight top ranks, selection ratios, board toppers..."
                                minHeight="130px"
                            />
                        </div>
                    </div>
                )}

                {/* SCHOOL FIELDS */}
                {form.institution_type === 'school' && (
                    <div className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Affiliated Board *</label>
                            <select
                                className="form-select"
                                value={details.affiliated_board || ''}
                                onChange={(e) => setDetail('affiliated_board', e.target.value)}
                            >
                                <option value="">Select Board</option>
                                {SCHOOL_BOARDS.map((b) => (
                                    <option key={b} value={b}>{b}</option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Grade / Class Range</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Nursery – Class 12 (Science/Comm/Arts)"
                                value={details.grade_range || ''}
                                onChange={(e) => setDetail('grade_range', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Medium of Instruction</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. English / Bengali / Bilingual"
                                value={details.medium || ''}
                                onChange={(e) => setDetail('medium', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Co-ed / Gender Type</label>
                            <select
                                className="form-select"
                                value={details.school_gender_type || 'Co-educational'}
                                onChange={(e) => setDetail('school_gender_type', e.target.value)}
                            >
                                <option value="Co-educational">Co-educational</option>
                                <option value="Boys Only">Boys Only</option>
                                <option value="Girls Only">Girls Only</option>
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Day / Boarding Type</label>
                            <select
                                className="form-select"
                                value={details.school_residential_type || 'Day School'}
                                onChange={(e) => setDetail('school_residential_type', e.target.value)}
                            >
                                <option value="Day School">Day School</option>
                                <option value="Boarding School">Boarding School</option>
                                <option value="Day-cum-Boarding">Day-cum-Boarding</option>
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Student-Teacher Ratio</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 20:1"
                                value={details.student_teacher_ratio || ''}
                                onChange={(e) => setDetail('student_teacher_ratio', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Affiliation No. / School Code</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. CBSE Affiliation No. / UDISE Code"
                                value={details.affiliation_number || ''}
                                onChange={(e) => setDetail('affiliation_number', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">School Timings</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 8:00 AM – 2:30 PM (Mon–Fri)"
                                value={details.school_timings || ''}
                                onChange={(e) => setDetail('school_timings', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Campus Area</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 5 Acres Campus with Playground"
                                value={details.campus_area || ''}
                                onChange={(e) => setDetail('campus_area', e.target.value)}
                            />
                        </div>
                    </div>
                )}

                {/* COLLEGE FIELDS */}
                {form.institution_type === 'college' && (
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Affiliated University</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. University of Calcutta / MAKAUT / Delhi University"
                                value={details.affiliated_university || ''}
                                onChange={(e) => setDetail('affiliated_university', e.target.value)}
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Accreditation &amp; Approvals</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. NAAC A+, UGC Recognized, AICTE Approved"
                                value={details.accreditation || ''}
                                onChange={(e) => setDetail('accreditation', e.target.value)}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary d-block">Academic Streams</label>
                            <div className="d-flex flex-wrap gap-2">
                                {COLLEGE_STREAMS.map((st) => {
                                    const active = (details.streams || []).includes(st);
                                    return (
                                        <button
                                            key={st}
                                            type="button"
                                            onClick={() => toggleDetailArray('streams', st)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-primary text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {st}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary d-block">Degree Levels</label>
                            <div className="d-flex flex-wrap gap-2">
                                {DEGREE_LEVELS.map((lvl) => {
                                    const active = (details.degree_levels || []).includes(lvl);
                                    return (
                                        <button
                                            key={lvl}
                                            type="button"
                                            onClick={() => toggleDetailArray('degree_levels', lvl)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-info text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {lvl}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label small fw-semibold text-secondary">Total Seat Intake</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 1,200 seats / year"
                                value={details.seat_intake || ''}
                                onChange={(e) => setDetail('seat_intake', e.target.value)}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label small fw-semibold text-secondary">Eligibility Criteria</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 10+2 with 60% / WBJEE"
                                value={details.eligibility_criteria || ''}
                                onChange={(e) => setDetail('eligibility_criteria', e.target.value)}
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Average Placement Package</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. ₹6.5 LPA"
                                value={details.average_package || ''}
                                onChange={(e) => setDetail('average_package', e.target.value)}
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Highest Placement Package</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. ₹28 LPA"
                                value={details.highest_package || ''}
                                onChange={(e) => setDetail('highest_package', e.target.value)}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary">Placement Highlights &amp; Top Recruiters</label>
                            <RichTextEditor
                                value={details.placement_highlights || ''}
                                onChange={(val) => setDetail('placement_highlights', val)}
                                placeholder="List placement percentage, top recruiting companies, internship support..."
                                minHeight="130px"
                            />
                        </div>
                    </div>
                )}

                {/* UNIVERSITY FIELDS */}
                {form.institution_type === 'university' && (
                    <div className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">University Type</label>
                            <select
                                className="form-select"
                                value={details.university_type || ''}
                                onChange={(e) => setDetail('university_type', e.target.value)}
                            >
                                <option value="">Select Type</option>
                                <option value="Central University">Central University</option>
                                <option value="State University">State University</option>
                                <option value="Deemed University">Deemed University</option>
                                <option value="Private University">Private University</option>
                                <option value="Institute of National Importance">Institute of National Importance</option>
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">NIRF / National Ranking</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. NIRF Top 50 Overall / NAAC A++"
                                value={details.nirf_ranking || ''}
                                onChange={(e) => setDetail('nirf_ranking', e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label small fw-semibold text-secondary">Campus Area</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. 120 Acres Green Campus"
                                value={details.campus_area || ''}
                                onChange={(e) => setDetail('campus_area', e.target.value)}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary d-block">Approvals &amp; Accreditations</label>
                            <div className="d-flex flex-wrap gap-2">
                                {UNI_APPROVALS.map((app) => {
                                    const active = (details.approvals || []).includes(app);
                                    return (
                                        <button
                                            key={app}
                                            type="button"
                                            onClick={() => toggleDetailArray('approvals', app)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-primary text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {app}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary d-block">Program Levels Offered</label>
                            <div className="d-flex flex-wrap gap-2">
                                {DEGREE_LEVELS.map((lvl) => {
                                    const active = (details.program_levels || []).includes(lvl);
                                    return (
                                        <button
                                            key={lvl}
                                            type="button"
                                            onClick={() => toggleDetailArray('program_levels', lvl)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-success text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {lvl}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary d-block">Entrance Exams Accepted</label>
                            <div className="d-flex flex-wrap gap-2">
                                {ENTRANCE_EXAMS.map((ex) => {
                                    const active = (details.entrance_exams || []).includes(ex);
                                    return (
                                        <button
                                            key={ex}
                                            type="button"
                                            onClick={() => toggleDetailArray('entrance_exams', ex)}
                                            className={`btn btn-sm rounded-pill px-3 ${active ? 'btn-danger text-white' : 'btn-white bg-white border text-secondary'}`}
                                        >
                                            {ex}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="col-12">
                            <label className="form-label small fw-semibold text-secondary">Departments / Faculties</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Faculty of Engineering, School of Management, Law, Life Sciences, Humanities"
                                value={details.departments || ''}
                                onChange={(e) => setDetail('departments', e.target.value)}
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Scholarships &amp; Financial Aid</label>
                            <RichTextEditor
                                value={details.scholarships || ''}
                                onChange={(val) => setDetail('scholarships', val)}
                                placeholder="Merit scholarships, government aid, fee waivers..."
                                minHeight="120px"
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label small fw-semibold text-secondary">Placement Stats &amp; Research</label>
                            <RichTextEditor
                                value={details.placement_stats || ''}
                                onChange={(val) => setDetail('placement_stats', val)}
                                placeholder="Median package, global recruiters, research centers..."
                                minHeight="120px"
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* 3. CAMPUS FACILITIES */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                <i className="bi bi-stars text-warning"></i>
                <span>3. Campus Facilities &amp; Infrastructure</span>
            </h5>
            <div className="d-flex flex-wrap gap-2 mb-4">
                {activeFacilitiesList.map((fac) => {
                    const active = facilities.includes(fac);
                    return (
                        <button
                            key={fac}
                            type="button"
                            onClick={() => toggleFacility(fac)}
                            className={`btn btn-sm rounded-pill px-3 py-1 border ${
                                active ? 'btn-primary text-white' : 'btn-light text-secondary'
                            }`}
                        >
                            <i className={`bi ${active ? 'bi-check-circle-fill' : 'bi-plus-circle'} me-1`}></i>
                            {fac}
                        </button>
                    );
                })}
            </div>

            {/* 4. OVERVIEW & ADMISSION PROCESS */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                <i className="bi bi-file-text-fill text-primary"></i>
                <span>4. Overview &amp; Admission Process</span>
            </h5>
            <div className="row g-3 mb-4">
                <div className="col-12">
                    <label className="form-label small fw-semibold text-secondary">{meta.overviewLabel}</label>
                    <RichTextEditor
                        value={form.overview || ''}
                        onChange={(val) => setForm({ ...form, overview: val })}
                        placeholder={meta.overviewPlaceholder}
                        minHeight="160px"
                    />
                </div>
                <div className="col-12">
                    <label className="form-label small fw-semibold text-secondary">Admission Process &amp; Key Dates</label>
                    <RichTextEditor
                        value={form.admission_process || ''}
                        onChange={(val) => setForm({ ...form, admission_process: val })}
                        placeholder={meta.admissionPlaceholder}
                        minHeight="130px"
                    />
                </div>
            </div>

            {/* 5. COURSES / PROGRAMS & FEE STRUCTURE */}
            <div className="d-flex align-items-center justify-content-between border-bottom pb-2 mb-3 mt-4">
                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                    <i className="bi bi-journal-bookmark-fill text-success"></i>
                    <span>{meta.programsTitle}</span>
                </h5>
                <button type="button" onClick={addProgram} className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-semibold">
                    <i className="bi bi-plus-lg me-1"></i>{meta.addProgramLabel}
                </button>
            </div>

            {programs.length === 0 ? (
                <div className="p-4 bg-light rounded-4 border text-center text-muted small mb-4">
                    No entries added yet. Click <strong>&ldquo;{meta.addProgramLabel}&rdquo;</strong> to list your offerings and fee structure.
                </div>
            ) : (
                <div className="d-flex flex-column gap-3 mb-4">
                    {programs.map((prog, idx) => (
                        <div key={idx} className="p-3 bg-light rounded-4 border position-relative">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="badge bg-primary-subtle text-primary rounded-pill">{meta.programBadge} #{idx + 1}</span>
                                <button
                                    type="button"
                                    onClick={() => removeProgram(idx)}
                                    className="btn btn-sm btn-outline-danger rounded-pill px-2 py-0"
                                >
                                    <i className="bi bi-trash me-1"></i>Remove
                                </button>
                            </div>
                            <div className="row g-2">
                                <div className="col-md-5">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programTitlePlaceholder}
                                        value={prog.title || ''}
                                        onChange={(e) => updateProgram(idx, 'title', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-3">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programLevelPlaceholder}
                                        value={prog.level || ''}
                                        onChange={(e) => updateProgram(idx, 'level', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-2">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programDurationPlaceholder}
                                        value={prog.duration || ''}
                                        onChange={(e) => updateProgram(idx, 'duration', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-2">
                                    <select
                                        className="form-select form-select-sm"
                                        value={prog.mode || 'Offline'}
                                        onChange={(e) => updateProgram(idx, 'mode', e.target.value)}
                                    >
                                        <option value="Offline">Offline</option>
                                        <option value="Online">Online</option>
                                        <option value="Hybrid">Hybrid</option>
                                        <option value="Full-Time">Full-Time</option>
                                    </select>
                                </div>
                                <div className="col-md-4">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programFeePlaceholder}
                                        value={prog.fee_amount || ''}
                                        onChange={(e) => updateProgram(idx, 'fee_amount', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-3">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programSeatPlaceholder}
                                        value={prog.seat_intake || ''}
                                        onChange={(e) => updateProgram(idx, 'seat_intake', e.target.value)}
                                    />
                                </div>
                                <div className="col-md-5">
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder={meta.programEligibilityPlaceholder}
                                        value={prog.eligibility || ''}
                                        onChange={(e) => updateProgram(idx, 'eligibility', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* 6. MEDIA & BROCHURE */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                <i className="bi bi-image-fill text-info"></i>
                <span>6. Logo, Cover Banner &amp; Brochure PDF</span>
            </h5>
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">{meta.logoLabel}</label>
                    <input
                        type="file"
                        accept="image/*"
                        className="form-control form-control-sm"
                        onChange={(e) => setFiles((prev) => ({ ...prev, logo: e.target.files[0] }))}
                    />
                    {form.logo && (
                        <img src={form.logo} alt="Logo" className="mt-2 rounded-3 border" style={{ height: '54px', objectFit: 'contain' }} />
                    )}
                </div>
                <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">{meta.coverLabel}</label>
                    <input
                        type="file"
                        accept="image/*"
                        className="form-control form-control-sm"
                        onChange={(e) => setFiles((prev) => ({ ...prev, cover_image: e.target.files[0] }))}
                    />
                    {form.cover_image && (
                        <img src={form.cover_image} alt="Cover" className="mt-2 rounded-3 border" style={{ height: '54px', width: '100px', objectFit: 'cover' }} />
                    )}
                </div>
                <div className="col-md-4">
                    <label className="form-label small fw-semibold text-secondary">{meta.brochureLabel}</label>
                    <input
                        type="file"
                        accept="application/pdf"
                        className="form-control form-control-sm"
                        onChange={(e) => setFiles((prev) => ({ ...prev, brochure_pdf: e.target.files[0] }))}
                    />
                    {form.brochure_pdf && (
                        <a href={form.brochure_pdf} target="_blank" rel="noopener noreferrer" className="btn btn-link btn-sm px-0 mt-1 text-decoration-none">
                            <i className="bi bi-file-earmark-pdf-fill text-danger me-1"></i>View Uploaded Brochure
                        </a>
                    )}
                </div>
            </div>

            {/* 7. LOCATION & GOOGLE MAPS RADIUS COORDINATES */}
            <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                <i className="bi bi-geo-alt-fill text-danger"></i>
                <span>{meta.addressTitle}</span>
            </h5>
            <div className="p-3 p-md-4 bg-light rounded-4 border mb-4">
                <div className="mb-3">
                    <label className="form-label small fw-semibold text-secondary">
                        Street / Campus Address
                    </label>
                    <input
                        type="text"
                        className={`form-control ${errors.address ? 'is-invalid' : ''}`}
                        placeholder={meta.streetPlaceholder}
                        value={form.address || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                    />
                    {errors.address && <div className="invalid-feedback">{errors.address}</div>}
                </div>

                <IndiaLocationSelector
                    stateValue={form.state || ''}
                    cityValue={form.city || ''}
                    areaValue={form.area || ''}
                    pincodeValue={form.pincode || ''}
                    onStateChange={(st) => setForm((prev) => ({ ...prev, state: st, city: '' }))}
                    onCityChange={(ct) => setForm((prev) => ({ ...prev, city: ct, district: ct }))}
                    onAreaChange={(ar) => setForm((prev) => ({ ...prev, area: ar }))}
                    onPincodeChange={(pin) => setForm((prev) => ({ ...prev, pincode: pin }))}
                    stateLabel="State / Union Territory"
                    cityLabel="City / District"
                    areaLabel="Area / Locality"
                    pincodeLabel="PIN Code (6 digits)"
                />
                {errors.pincode && <div className="text-danger small mt-1">{errors.pincode}</div>}

                <div className="mt-4 pt-3 border-top">
                    <MapLocationPicker
                        latitude={form.latitude}
                        longitude={form.longitude}
                        onChange={({ lat, lng, area, pincode }) => {
                            setForm((prev) => ({
                                ...prev,
                                latitude: lat,
                                longitude: lng,
                                ...(area && !prev.area ? { area } : {}),
                                ...(area && !prev.address ? { address: area } : {}),
                                ...(pincode && !prev.pincode ? { pincode } : {}),
                            }));
                        }}
                        stateName={form.state}
                        cityName={form.city}
                        areaName={form.area || form.address}
                        pincode={form.pincode}
                        height="340px"
                    />
                </div>
            </div>

            {/* 8. ADMIN-ONLY OWNERSHIP & APPROVAL CONTROLS */}
            {isAdmin && (
                <>
                    <h5 className="fw-bold text-dark border-bottom pb-2 mb-3 mt-4 d-flex align-items-center gap-2">
                        <i className="bi bi-shield-lock-fill text-danger"></i>
                        <span>8. Admin Verification, Status &amp; Account Ownership</span>
                    </h5>
                    <div className="p-3 p-md-4 bg-primary-subtle bg-opacity-25 rounded-4 border border-primary-subtle mb-4">
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label small fw-semibold text-secondary">Verification Status</label>
                                <select
                                    className="form-select"
                                    value={form.verification_status || 'approved'}
                                    onChange={(e) => setForm({ ...form, verification_status: e.target.value })}
                                >
                                    <option value="pending">Pending Review</option>
                                    <option value="approved">Approved (Publicly Visible)</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>

                            <div className="col-md-4">
                                <label className="form-label small fw-semibold text-secondary">Link User Account (Optional)</label>
                                <select
                                    className="form-select"
                                    value={form.user_id || ''}
                                    onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                                >
                                    <option value="">-- Admin-Managed (No Linked Account) --</option>
                                    {users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            #{u.id} — {u.name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-md-4 d-flex align-items-end gap-4 pb-2">
                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="instActiveToggle"
                                        checked={Boolean(form.is_active)}
                                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                    />
                                    <label className="form-check-label small fw-semibold" htmlFor="instActiveToggle">
                                        Active Listing
                                    </label>
                                </div>

                                <div className="form-check form-switch">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="instVerifiedToggle"
                                        checked={Boolean(form.verified_badge)}
                                        onChange={(e) => setForm({ ...form, verified_badge: e.target.checked })}
                                    />
                                    <label className="form-check-label small fw-semibold" htmlFor="instVerifiedToggle">
                                        Verified Badge
                                    </label>
                                </div>
                            </div>

                            <div className="col-12">
                                <label className="form-label small fw-semibold text-secondary">Internal Admin Notes</label>
                                <textarea
                                    rows="2"
                                    className="form-control"
                                    placeholder="Optional verification notes or rejection reason..."
                                    value={form.admin_notes || ''}
                                    onChange={(e) => setForm({ ...form, admin_notes: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
