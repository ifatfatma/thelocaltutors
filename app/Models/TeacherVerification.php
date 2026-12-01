<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TeacherVerification extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_id',
        'user_id',
        'id_doc_type',
        'id_doc_path',
        'id_doc_mime',
        'qual_doc_path',
        'qual_doc_mime',
        'status',
        'rejection_reason',
        'submitted_at',
        'reviewed_at',
        'reviewed_by',
    ];

    // Never leak internal storage paths in JSON/Inertia serialization
    protected $hidden = [
        'id_doc_path',
        'qual_doc_path',
    ];

    protected $casts = [
        'submitted_at' => 'datetime',
        'reviewed_at'  => 'datetime',
    ];

    public function teacher()
    {
        return $this->belongsTo(Teacher::class, 'teacher_id', 'id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'id');
    }

    public function accessLogs()
    {
        return $this->hasMany(TeacherVerificationAccessLog::class, 'teacher_verification_id', 'id')->latest('viewed_at');
    }
}
