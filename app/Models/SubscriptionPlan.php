<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug',
        'name',
        'price',
        'currency',
        'duration_days',
        'monthly_demo_limit',
        'features',
        'is_active',
    ];

    protected $casts = [
        'price'              => 'float',
        'duration_days'      => 'integer',
        'monthly_demo_limit' => 'integer',
        'features'           => 'array',
        'is_active'          => 'boolean',
    ];

    public function subscriptions()
    {
        return $this->hasMany(TeacherSubscription::class, 'plan_id');
    }
}
