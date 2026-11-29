import React, { useState } from 'react';

function parseAreas(value) {
    if (!value) return [];
    const list = Array.isArray(value) ? value : String(value).split(',');
    const seen = new Set();
    const cleaned = [];
    for (const raw of list) {
        const item = String(raw || '').trim();
        if (!item) continue;
        const key = item.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        cleaned.push(item);
    }
    return cleaned;
}

export default function PreferredAreasInput({
    value = '',
    onChange,
    placeholder = 'e.g. Park Circus, Ballygunge, Salt Lake, New Town',
    error = null,
    id = 'preferred-areas-input',
}) {
    const [draft, setDraft] = useState('');
    const areas = parseAreas(value);

    const commitDraft = (rawText) => {
        const incoming = parseAreas(rawText);
        if (incoming.length === 0) {
            setDraft('');
            return;
        }
        const merged = parseAreas([...areas, ...incoming]);
        onChange(merged.join(', '));
        setDraft('');
    };

    const handleRemove = (areaToRemove) => {
        const next = areas.filter((a) => a.toLowerCase() !== areaToRemove.toLowerCase());
        onChange(next.join(', '));
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            if (draft.trim()) {
                commitDraft(draft);
            }
        } else if (e.key === 'Backspace' && !draft && areas.length > 0) {
            handleRemove(areas[areas.length - 1]);
        }
    };

    const handleChange = (e) => {
        const val = e.target.value;
        if (val.includes(',')) {
            commitDraft(val);
        } else {
            setDraft(val);
        }
    };

    const handleBlur = () => {
        if (draft.trim()) {
            commitDraft(draft);
        }
    };

    return (
        <div>
            <div className="input-group">
                <span className="input-group-text bg-white text-primary">
                    <i className="bi bi-geo-alt"></i>
                </span>
                <input
                    id={id}
                    type="text"
                    className={`form-control ${error ? 'is-invalid' : ''}`}
                    placeholder={placeholder}
                    value={draft}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onBlur={handleBlur}
                />
                <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => commitDraft(draft)}
                    disabled={!draft.trim()}
                >
                    <i className="bi bi-plus-lg me-1"></i>Add Area
                </button>
            </div>

            {areas.length > 0 && (
                <div className="d-flex flex-wrap gap-2 mt-2">
                    {areas.map((area) => (
                        <span
                            key={area}
                            className="badge rounded-pill bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 d-inline-flex align-items-center gap-2 fw-semibold"
                            style={{ fontSize: '0.8rem' }}
                        >
                            <i className="bi bi-pin-map-fill"></i>
                            <span>{area}</span>
                            <button
                                type="button"
                                className="btn-close"
                                style={{ fontSize: '0.55rem' }}
                                aria-label={`Remove ${area}`}
                                onClick={() => handleRemove(area)}
                            />
                        </span>
                    ))}
                </div>
            )}

            <div className="form-text small text-muted">
                Type a locality and press <kbd>Enter</kbd> or comma (or paste a comma-separated list like <em>Park Circus, Ballygunge, Salt Lake</em>).
            </div>

            {error && <div className="invalid-feedback d-block">{Array.isArray(error) ? error[0] : error}</div>}
        </div>
    );
}
