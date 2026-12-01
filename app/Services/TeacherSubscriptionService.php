<?php

namespace App\Services;

use App\Models\DemoShare;
use App\Models\SubscriptionPlan;
use App\Models\TeacherDemo;
use App\Models\TeacherSubscription;
use App\Models\User;
use Illuminate\Support\Facades\Schema;

class TeacherSubscriptionService
{
    public const BASIC_MONTHLY_DEMO_LIMIT = 3;

    /**
     * Mark any expired active subscriptions for a teacher as 'expired'.
     */
    public static function syncExpiredSubscriptions(?int $userId = null): void
    {
        if (!Schema::hasTable('teacher_subscriptions')) {
            return;
        }

        $query = TeacherSubscription::where('status', 'active')
            ->whereNotNull('ends_at')
            ->where('ends_at', '<', now());

        if ($userId !== null) {
            $query->where('user_id', $userId);
        }

        $query->update(['status' => 'expired']);
    }

    /**
     * Return a lookup map [user_id => true] for teachers with a currently active Premium subscription.
     */
    public static function getActivePremiumUserIds(array $userIds = []): array
    {
        if (!Schema::hasTable('teacher_subscriptions') || !Schema::hasTable('subscription_plans')) {
            return [];
        }

        self::syncExpiredSubscriptions();

        $query = TeacherSubscription::query()
            ->join('subscription_plans', 'subscription_plans.id', '=', 'teacher_subscriptions.plan_id')
            ->where('subscription_plans.slug', 'premium')
            ->where('teacher_subscriptions.status', 'active')
            ->where(function ($q) {
                $q->whereNull('teacher_subscriptions.ends_at')
                  ->orWhere('teacher_subscriptions.ends_at', '>=', now());
            });

        if (!empty($userIds)) {
            $query->whereIn('teacher_subscriptions.user_id', $userIds);
        }

        $ids = $query->distinct()->pluck('teacher_subscriptions.user_id')->all();

        $map = [];
        foreach ($ids as $id) {
            $map[(int) $id] = true;
        }
        return $map;
    }

    /**
     * Safe SQL boolean expression (0 or 1) indicating whether the given user_id column
     * currently has an active Premium subscription. Used to prioritize Premium teachers first
     * while keeping Basic teachers included as fallback/default.
     */
    public static function hasPremiumTables(): bool
    {
        return Schema::hasTable('teacher_subscriptions') && Schema::hasTable('subscription_plans');
    }

    public static function premiumPriorityExpression(string $userIdColumn = 'users.id'): string
    {
        if (!self::hasPremiumTables()) {
            return '0';
        }

        return "EXISTS (
            SELECT 1
            FROM teacher_subscriptions ts
            INNER JOIN subscription_plans sp ON sp.id = ts.plan_id
            WHERE ts.user_id = {$userIdColumn}
              AND sp.slug = 'premium'
              AND ts.status = 'active'
              AND (ts.ends_at IS NULL OR ts.ends_at >= NOW())
        )";
    }

    /**
     * Count demo requests for a teacher in the current calendar month.
     */
    public static function getMonthlyDemoRequestCount(int $teacherUserId): int
    {
        if (!Schema::hasTable('teacher_demos') || !Schema::hasTable('demo_shares')) {
            return 0;
        }

        $demoIds = TeacherDemo::where('user_id', $teacherUserId)->pluck('id');
        if ($demoIds->isEmpty()) {
            return 0;
        }

        return DemoShare::whereIn('teacher_demo_id', $demoIds)
            ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->count();
    }

    /**
     * Check whether a teacher can accept another demo request in the current calendar month.
     */
    public static function canAcceptDemoRequest(int $teacherUserId, ?int $excludeShareId = null): array
    {
        self::syncExpiredSubscriptions($teacherUserId);

        $activeSub = Schema::hasTable('teacher_subscriptions')
            ? TeacherSubscription::with('plan')
                ->where('user_id', $teacherUserId)
                ->where('status', 'active')
                ->where(function ($q) {
                    $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
                })
                ->latest('ends_at')
                ->first()
            : null;

        $isPremium = $activeSub && $activeSub->plan && $activeSub->plan->slug === 'premium';

        if ($isPremium) {
            return [
                'allowed'    => true,
                'is_premium' => true,
                'used'       => self::getMonthlyDemoRequestCount($teacherUserId),
                'limit'      => null,
                'message'    => null,
            ];
        }

        $basicPlan = Schema::hasTable('subscription_plans')
            ? SubscriptionPlan::where('slug', 'basic')->first()
            : null;
        $limit = $basicPlan && $basicPlan->monthly_demo_limit !== null
            ? (int) $basicPlan->monthly_demo_limit
            : self::BASIC_MONTHLY_DEMO_LIMIT;

        $demoIds = Schema::hasTable('teacher_demos')
            ? TeacherDemo::where('user_id', $teacherUserId)->pluck('id')
            : collect();

        $used = 0;
        if ($demoIds->isNotEmpty() && Schema::hasTable('demo_shares')) {
            $q = DemoShare::whereIn('teacher_demo_id', $demoIds)
                ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()]);
            if ($excludeShareId !== null) {
                $q->where('id', '!=', $excludeShareId);
            }
            $used = $q->count();
        }

        $allowed = $used < $limit;

        return [
            'allowed'    => $allowed,
            'is_premium' => false,
            'used'       => $used,
            'limit'      => $limit,
            'message'    => $allowed
                ? null
                : "Monthly Basic plan demo limit reached ({$used}/{$limit} this month). Upgrade to Premium for unlimited monthly demo requests.",
        ];
    }

    /**
     * Build the full subscription summary payload for the Teacher Dashboard.
     */
    public static function getTeacherPlanSummary(User $user): array
    {
        self::syncExpiredSubscriptions($user->id);

        $plans = Schema::hasTable('subscription_plans')
            ? SubscriptionPlan::where('is_active', true)->orderBy('price', 'asc')->get()
            : collect();

        $basicPlan = $plans->firstWhere('slug', 'basic');
        $premiumPlan = $plans->firstWhere('slug', 'premium');

        $activeSub = Schema::hasTable('teacher_subscriptions')
            ? TeacherSubscription::with('plan')
                ->where('user_id', $user->id)
                ->where('status', 'active')
                ->where(function ($q) {
                    $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
                })
                ->latest('ends_at')
                ->first()
            : null;

        $pendingSub = Schema::hasTable('teacher_subscriptions')
            ? TeacherSubscription::with('plan')
                ->where('user_id', $user->id)
                ->where('status', 'pending')
                ->latest()
                ->first()
            : null;

        $latestSub = Schema::hasTable('teacher_subscriptions')
            ? TeacherSubscription::with('plan')
                ->where('user_id', $user->id)
                ->latest()
                ->first()
            : null;

        $isPremium = (bool) ($activeSub && $activeSub->plan && $activeSub->plan->slug === 'premium');
        $monthlyLimit = $isPremium
            ? null
            : ($basicPlan && $basicPlan->monthly_demo_limit !== null
                ? (int) $basicPlan->monthly_demo_limit
                : self::BASIC_MONTHLY_DEMO_LIMIT);
        $monthlyUsed = self::getMonthlyDemoRequestCount($user->id);
        $limitReached = !$isPremium && $monthlyUsed >= $monthlyLimit;

        $upiId = trim((string) config('services.upi.id', 'thelocaltutors@upi'));
        $upiPayee = trim((string) config('services.upi.payee_name', config('app.name', 'The Local Tutors')));
        $upiQrPath = trim((string) config('services.upi.qr_image_path', ''));
        $upiQrUrl = null;
        if ($upiQrPath !== '') {
            if (str_starts_with($upiQrPath, 'http://') || str_starts_with($upiQrPath, 'https://') || str_starts_with($upiQrPath, '/')) {
                $upiQrUrl = $upiQrPath;
            } else {
                $upiQrUrl = '/' . ltrim($upiQrPath, '/');
            }
        }

        return [
            'current_plan'         => $isPremium ? 'premium' : 'basic',
            'current_plan_name'    => $isPremium ? ($activeSub->plan->name ?? 'Premium') : ($basicPlan->name ?? 'Basic (Free)'),
            'is_premium'           => $isPremium,
            'monthly_demo_limit'   => $monthlyLimit,
            'monthly_demos_used'   => $monthlyUsed,
            'remaining_demos'      => $isPremium ? null : max(0, $monthlyLimit - $monthlyUsed),
            'limit_reached'        => $limitReached,
            'active_subscription'  => $activeSub ? [
                'id'        => $activeSub->id,
                'status'    => $activeSub->status,
                'starts_at' => $activeSub->starts_at?->format('d M Y'),
                'ends_at'   => $activeSub->ends_at?->format('d M Y'),
                'plan_name' => $activeSub->plan?->name ?? 'Premium',
            ] : null,
            'pending_subscription' => $pendingSub ? [
                'id'          => $pendingSub->id,
                'status'      => $pendingSub->status,
                'utr_number'  => $pendingSub->utr_number,
                'amount_paid' => $pendingSub->amount_paid,
                'created_at'  => $pendingSub->created_at?->format('d M Y, h:i A'),
                'plan_name'   => $pendingSub->plan?->name ?? 'Premium',
            ] : null,
            'latest_rejected'      => ($latestSub && $latestSub->status === 'rejected' && !$pendingSub && !$isPremium) ? [
                'id'               => $latestSub->id,
                'utr_number'       => $latestSub->utr_number,
                'rejection_reason' => $latestSub->rejection_reason,
                'updated_at'       => $latestSub->updated_at?->format('d M Y, h:i A'),
            ] : null,
            'plans'                => [
                'basic'   => $basicPlan,
                'premium' => $premiumPlan,
            ],
            'upi'                  => [
                'upi_id'        => $upiId,
                'payee_name'    => $upiPayee,
                'qr_image_url'  => $upiQrUrl,
            ],
        ];
    }
}
