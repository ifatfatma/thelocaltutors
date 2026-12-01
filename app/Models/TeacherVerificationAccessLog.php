<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TeacherVerificationAccessLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'teacher_verification_id',
        'doc_type',
        'viewed_by',
        'ip_address',
        'user_agent',
        'viewed_at',
    ];

    protected $casts = [
        'viewed_at' => 'datetime',
    ];

    public function verification()
    {
        return $this->belongsTo(TeacherVerification::class, 'teacher_verification_id', 'id');
    }

    public function viewer()
    {
        return $this->belongsTo(User::class, 'viewed_by', 'id');
    }
}
