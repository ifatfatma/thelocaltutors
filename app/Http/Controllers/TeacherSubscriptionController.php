<?php

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureUserRole;
use App\Models\SubscriptionPlan;
use App\Models\TeacherSubscription;
use App\Services\TeacherSubscriptionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class TeacherSubscriptionController extends Controller
{
    /**
     * Teacher-Only: Submit UPI Transaction ID (UTR) and payment screenshot for Premium upgrade.
     */
    public function submitUpiPayment(Request $request)
    {
        $user = Auth::user();
        $flags = EnsureUserRole::resolveRoleFlags($user);

        if (!$flags['is_teacher'] && !$flags['is_admin']) {
            abort(403, 'Subscription plans are available only for Teacher/Tutor accounts.');
        }

        $validated = $request->validate([
            'plan_id'             => ['required', 'integer', 'exists:subscription_plans,id'],
            'utr_number'          => ['required', 'string', 'min:6', 'max:120'],
            'payer_upi_or_mobile' => ['nullable', 'string', 'max:120'],
            'payment_screenshot'  => ['required', 'image', 'mimes:jpeg,jpg,png,webp', 'max:4096'],
        ], [
            'utr_number.required'         => 'Please enter your UPI Transaction ID / UTR Number.',
            'utr_number.min'              => 'UTR / Transaction ID must be at least 6 characters.',
            'payment_screenshot.required' => 'Please upload a screenshot of your UPI payment confirmation.',
            'payment_screenshot.image'    => 'Payment screenshot must be a valid image (JPG, PNG, or WEBP).',
            'payment_screenshot.max'      => 'Payment screenshot must be 4 MB or smaller.',
        ]);

        $plan = SubscriptionPlan::where('id', $validated['plan_id'])
            ->where('slug', 'premium')
            ->where('is_active', true)
            ->firstOrFail();

        TeacherSubscriptionService::syncExpiredSubscriptions($user->id);

        // Prevent duplicate pending submission
        $alreadyPending = TeacherSubscription::where('user_id', $user->id)
            ->where('status', 'pending')
            ->exists();

        if ($alreadyPending) {
            return redirect()->back()->with('error', 'You already have a Premium payment request pending admin verification.');
        }

        // Prevent duplicate active Premium
        $alreadyActive = TeacherSubscription::where('user_id', $user->id)
            ->where('plan_id', $plan->id)
            ->where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhere('ends_at', '>=', now());
            })
            ->exists();

        if ($alreadyActive) {
            return redirect()->back()->with('error', 'Your Premium plan is already active.');
        }

        $path = Storage::disk('public')->putFile('subscription_payments', $request->file('payment_screenshot'));

        TeacherSubscription::create([
            'user_id'             => $user->id,
            'plan_id'             => $plan->id,
            'status'              => 'pending',
            'amount_paid'         => $plan->price,
            'payment_method'      => 'upi',
            'utr_number'          => trim($validated['utr_number']),
            'payer_upi_or_mobile' => trim((string) ($validated['payer_upi_or_mobile'] ?? '')) ?: null,
            'payment_screenshot'  => $path,
        ]);

        return redirect()->back()->with(
            'success',
            'UPI payment details submitted! Your Premium upgrade is now Pending Admin Verification.'
        );
    }

    /**
     * Super Admin: List all teacher subscription requests with status filters.
     */
    public function adminIndex(Request $request)
    {
        TeacherSubscriptionService::syncExpiredSubscriptions();

        $status = strtolower(trim((string) $request->query('status', 'all')));
        $query = TeacherSubscription::with(['user:id,name,email,mobile', 'plan', 'approver:id,name'])
            ->latest();

        if (in_array($status, ['pending', 'active', 'expired', 'rejected'], true)) {
            $query->where('status', $status);
        }

        $subscriptions = $query->paginate(15)->withQueryString();

        $counts = [
            'all'      => TeacherSubscription::count(),
            'pending'  => TeacherSubscription::where('status', 'pending')->count(),
            'active'   => TeacherSubscription::where('status', 'active')->count(),
            'expired'  => TeacherSubscription::where('status', 'expired')->count(),
            'rejected' => TeacherSubscription::where('status', 'rejected')->count(),
        ];

        return Inertia::render('Admin/Subscriptions/Index', [
            'subscriptions' => $subscriptions,
            'counts'        => $counts,
            'currentStatus' => $status,
        ]);
    }

    /**
     * Super Admin: Stream uploaded payment screenshot securely.
     */
    public function adminScreenshot($id)
    {
        $sub = TeacherSubscription::findOrFail($id);
        if (!$sub->payment_screenshot || !Storage::disk('public')->exists($sub->payment_screenshot)) {
            abort(404, 'Payment screenshot not found.');
        }

        return Storage::disk('public')->response($sub->payment_screenshot);
    }

    /**
     * Super Admin: Approve a pending subscription and activate Premium for duration_days.
     */
    public function adminApprove(Request $request, $id)
    {
        $sub = TeacherSubscription::with(['plan', 'user'])->findOrFail($id);

        if ($sub->status === 'active') {
            return redirect()->back()->with('error', 'This subscription is already active.');
        }

        $durationDays = max(1, (int) ($sub->plan?->duration_days ?? 30));

        // Expire any older active subscriptions for this teacher
        TeacherSubscription::where('user_id', $sub->user_id)
            ->where('id', '!=', $sub->id)
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        $startsAt = now();
        $endsAt = now()->addDays($durationDays);

        $sub->update([
            'status'           => 'active',
            'starts_at'        => $startsAt,
            'ends_at'          => $endsAt,
            'approved_by'      => Auth::id(),
            'approved_at'      => now(),
            'rejection_reason' => null,
        ]);

        $teacherName = $sub->user?->name ?? 'Teacher';
        try {
            if ($sub->user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $sub->user_id,
                    'Premium Subscription Activated!',
                    "Congratulations! Your Premium Tutor subscription is now active until {$endsAt->format('d M Y')}.",
                    '/dashboard',
                    ['type' => 'subscription_approved'],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with(
            'success',
            "Approved! {$teacherName}'s Premium subscription is now active until {$endsAt->format('d M Y')}."
        );
    }

    /**
     * Super Admin: Reject a pending subscription with an optional reason.
     */
    public function adminReject(Request $request, $id)
    {
        $request->validate([
            'rejection_reason' => ['nullable', 'string', 'max:500'],
        ]);

        $sub = TeacherSubscription::with('user')->findOrFail($id);

        $sub->update([
            'status'           => 'rejected',
            'approved_by'      => Auth::id(),
            'approved_at'      => now(),
            'rejection_reason' => trim((string) ($request->rejection_reason ?? '')) ?: 'Payment could not be verified. Please re-check your UTR and resubmit.',
        ]);

        $teacherName = $sub->user?->name ?? 'Teacher';
        try {
            if ($sub->user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $sub->user_id,
                    'Subscription Payment Update',
                    'Your subscription payment could not be verified: ' . $sub->rejection_reason,
                    '/dashboard',
                    ['type' => 'subscription_rejected'],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with('success', "Rejected {$teacherName}'s subscription request.");
    }
}
