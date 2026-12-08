<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PushNotification extends Model
{
    protected $fillable = [
        'sent_by',
        'target_audience',
        'target_user_id',
        'title',
        'body',
        'click_url',
        'icon',
        'total_tokens',
        'sent_count',
        'failed_count',
        'status',
        'error_summary',
    ];

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by');
    }

    public function targetUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'target_user_id');
    }
}
