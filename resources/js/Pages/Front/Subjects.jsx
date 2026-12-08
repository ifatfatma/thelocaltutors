import React, { useState, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import FrontLayout from '../../Layouts/FrontLayout';
import { stripHtml } from '../../utils/html';

export default function Subjects({ subjects = [], totalTeachers = 0 }) {
    const list = Array.isArray(subjects) ? subjects : [];
    const [searchQuery, setSearchQuery] = useState('');

    const filteredSubjects = useMemo(() => {
        if (!searchQuery.trim()) return list;
        const q = searchQuery.toLowerCase();
        return list.filter(
            (s) =>
                s.name.toLowerCase().includes(q) ||
                (s.description && s.description.toLowerCase().includes(q))
        );
    }, [list, searchQuery]);

    return (
        <FrontLayout>
            <Head>
                <title>Academic Subjects &amp; Tutors Directory - The Local Tutors</title>
                <meta
                    name="description"
                    content="Browse subjects taught by verified home tutors and online educators across Kolkata and India. Find expert mentors for Mathematics, Science, English, Physics, Chemistry, Biology, and more."
                />
            </Head>

            {/* Hero & Breadcrumb Section */}
            <div className="bg-white border-bottom py-5 hero-wrapper position-relative overflow-hidden">
                <div
                    className="position-absolute top-0 end-0 pointer-events-none opacity-25"
                    style={{
                        width: '350px',
                        height: '350px',
                        background: 'radial-gradient(circle, #38bdf8 0%, rgba(2, 132, 199, 0) 70%)',
                    }}
                />
                <div className="container text-center position-relative" style={{ zIndex: 1 }}>
                    <span className="badge badge-soft-primary text-primary px-3 py-2 rounded-pill fw-semibold mb-3 d-inline-flex align-items-center gap-2 shadow-2xs">
                        <i className="bi bi-mortarboard-fill text-primary"></i>
                        <span>Curriculum-Aligned Learning</span>
                    </span>
                    <h1 className="fw-bold display-6 text-dark mb-2">Explore Subjects &amp; Verified Tutors</h1>
                    <p className="text-secondary mx-auto mb-4" style={{ maxWidth: '680px' }}>
                        Browse qualified home tutors and online mentors by academic discipline. Every tutor listed under multiple subjects is dynamically counted and easily filtered with one click.
                    </p>

                    <nav aria-label="breadcrumb">
                        <ol className="breadcrumb justify-content-center mb-0 small">
                            <li className="breadcrumb-item">
                                <Link href="/" className="text-secondary text-decoration-none">
                                    Home
                                </Link>
                            </li>
                            <li className="breadcrumb-item active text-primary fw-semibold" aria-current="page">
                                Subjects
                            </li>
                        </ol>
                    </nav>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="container py-5 flex-grow-1">
                {/* Search & Stats Bar */}
                <div className="bg-white rounded-4 border p-3 p-md-4 mb-4 shadow-xs">
                    <div className="row g-3 align-items-center justify-content-between">
                        <div className="col-12 col-md-6 col-lg-5">
                            <div className="input-group">
                                <span className="input-group-text bg-light border-end-0 rounded-start-pill text-muted px-3">
                                    <i className="bi bi-search"></i>
                                </span>
                                <input
                                    type="text"
                                    className="form-control bg-light border-start-0 rounded-end-pill py-2"
                                    placeholder="Search subjects (e.g. Mathematics, Physics, English)..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="col-12 col-md-6 col-lg-6 text-md-end d-flex align-items-center justify-content-md-end gap-2 flex-wrap">
                            <span className="badge bg-light text-dark border rounded-pill px-3 py-2 fw-semibold">
                                <i className="bi bi-journal-check me-1 text-primary"></i>
                                {list.length} Subjects Listed
                            </span>
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2 fw-semibold">
                                <i className="bi bi-people-fill me-1"></i>
                                {totalTeachers} Active Educators
                            </span>
                        </div>
                    </div>
                </div>

                {/* Subjects Cards Grid */}
                {filteredSubjects.length === 0 ? (
                    <div className="text-center py-5 bg-white rounded-4 border p-5">
                        <div className="rounded-circle bg-light d-inline-flex p-4 mb-3 shadow-xs">
                            <i className="bi bi-search fs-1 text-muted"></i>
                        </div>
                        <h4 className="fw-bold text-dark">No Subjects Found</h4>
                        <p className="text-muted mx-auto mb-3" style={{ maxWidth: '420px' }}>
                            We couldn&apos;t find any subject matching &ldquo;{searchQuery}&rdquo;. Try another keyword or browse all subjects.
                        </p>
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="btn btn-outline-primary btn-sm rounded-pill px-4 fw-semibold"
                        >
                            Reset Search
                        </button>
                    </div>
                ) : (
                    <div className="row g-4">
                        {filteredSubjects.map((s) => {
                            const badgeColor = s.badge_color || '#0284c7';
                            const hasTeachers = Number(s.teacher_count) > 0;

                            return (
                                <div key={s.id} className="col-12 col-md-6 col-lg-4">
                                    <div
                                        className="card h-100 border-0 rounded-4 shadow-sm p-4 d-flex flex-column transition position-relative overflow-hidden bg-white"
                                        style={{
                                            border: '1.5px solid #e2e8f0',
                                            transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-4px)';
                                            e.currentTarget.style.boxShadow =
                                                '0 15px 30px -5px rgba(15, 23, 42, 0.1), 0 10px 15px -5px rgba(15, 23, 42, 0.04)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = '';
                                        }}
                                    >
                                        {/* Top Accent Strip */}
                                        <div
                                            className="position-absolute top-0 start-0 end-0"
                                            style={{
                                                height: '4px',
                                                backgroundColor: badgeColor,
                                            }}
                                        />

                                        {/* Header Row: Subject Icon + Live Teacher Count Badge */}
                                        <div className="d-flex align-items-start justify-content-between gap-3 mb-3 pt-1">
                                            <div
                                                className="rounded-4 d-flex align-items-center justify-content-center text-white flex-shrink-0 shadow-sm"
                                                style={{
                                                    width: '54px',
                                                    height: '54px',
                                                    backgroundColor: badgeColor,
                                                }}
                                            >
                                                <i className={`bi ${s.icon || 'bi-journal-bookmark-fill'} fs-4`}></i>
                                            </div>

                                            <span
                                                className={`badge rounded-pill fw-semibold px-3 py-2 d-inline-flex align-items-center gap-1 ${
                                                    hasTeachers
                                                        ? 'bg-success-subtle text-success border border-success-subtle'
                                                        : 'bg-light text-secondary border'
                                                }`}
                                                style={{ fontSize: '0.78rem' }}
                                            >
                                                <i
                                                    className={`bi ${
                                                        hasTeachers ? 'bi-patch-check-fill' : 'bi-clock-history'
                                                    }`}
                                                ></i>
                                                <span>
                                                    {s.teacher_count}{' '}
                                                    {Number(s.teacher_count) === 1 ? 'Teacher' : 'Teachers'} Available
                                                </span>
                                            </span>
                                        </div>

                                        {/* Subject Title */}
                                        <h4 className="fw-bold text-dark mb-2">{s.name}</h4>

                                        {/* Subject Description */}
                                        <p
                                            className="text-secondary small mb-3 flex-grow-1"
                                            style={{
                                                fontSize: '0.86rem',
                                                lineHeight: 1.5,
                                                minHeight: '48px',
                                            }}
                                        >
                                            {stripHtml(s.description)}
                                        </p>

                                        {/* Badges / Curricular Details */}
                                        <div className="bg-light rounded-3 p-2.5 mb-3 small d-flex flex-column gap-1">
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted fw-semibold" style={{ minWidth: '70px', fontSize: '0.78rem' }}>
                                                    Levels:
                                                </span>
                                                <span className="text-dark fw-medium text-truncate" style={{ fontSize: '0.80rem' }}>
                                                    {s.grades || 'Class 1 – 12'}
                                                </span>
                                            </div>
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="text-muted fw-semibold" style={{ minWidth: '70px', fontSize: '0.78rem' }}>
                                                    Boards:
                                                </span>
                                                <span className="text-dark text-truncate" style={{ fontSize: '0.80rem' }}>
                                                    {s.boards || 'CBSE, ICSE, WBBSE'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* CTA Link to Filtered Teacher Listing */}
                                        <div className="mt-auto pt-2">
                                            <Link
                                                href={`/team?subject=${s.id}`}
                                                className="btn btn-primary rounded-pill w-100 py-2 fw-semibold d-inline-flex align-items-center justify-content-center gap-2 shadow-xs"
                                                style={{
                                                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                                    border: 'none',
                                                    fontSize: '0.88rem',
                                                }}
                                            >
                                                <span>View Qualified Teachers</span>
                                                <i className="bi bi-arrow-right"></i>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Bottom Assistance Banner */}
                <div className="mt-5 p-4 p-md-5 rounded-4 bg-white border shadow-sm">
                    <div className="row align-items-center g-4">
                        <div className="col-12 col-lg-8">
                            <span className="badge badge-soft-primary text-primary px-3 py-1.5 rounded-pill fw-semibold mb-2">
                                Need Multi-Subject Tutoring?
                            </span>
                            <h3 className="fw-bold text-dark mb-2">
                                Looking for an all-subject mentor or combined batch?
                            </h3>
                            <p className="text-secondary mb-0 small" style={{ maxWidth: '620px' }}>
                                Our coordinators match students with background-verified tutors covering multiple subjects (e.g., Mathematics &amp; Science combined or all primary school subjects) with customized timings and home visits.
                            </p>
                        </div>
                        <div className="col-12 col-lg-4 text-lg-end">
                            <Link
                                href="/contact"
                                className="btn btn-dark rounded-pill px-4 py-2.5 fw-semibold shadow-xs me-2"
                            >
                                Request Callback
                            </Link>
                            <Link
                                href="/team"
                                className="btn btn-outline-secondary rounded-pill px-4 py-2.5 fw-semibold"
                            >
                                All Teachers
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </FrontLayout>
    );
}
