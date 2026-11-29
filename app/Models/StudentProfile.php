<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'gender',
        'date_of_birth',
        'guardian_name',
        'guardian_phone',
        'school_college_name',
        'current_class_or_course',
        'board_or_university',
        'subjects_needed',
        'learning_goal',
        'preferred_mode',
        'preferred_timings',
        'preferred_tutor_gender',
        'hourly_budget',
        'learning_notes',
    ];

    protected $casts = [
        'date_of_birth' => 'date:Y-m-d',
        'hourly_budget' => 'float',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }
}
