<?php

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureUserRole;
use App\Models\StudentTeacherUnlock;
use App\Models\Teacher;
use App\Services\StudentUnlockService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class StudentUnlockController extends Controller
{
    /**
     * Student-Only: Submit ₹9 UPI/QR payment proof (UTR + optional screenshot) to unlock a specific teacher.
     */
    public function submitUnlockPayment(Request $request)
    {
        $user = Auth::user();
        $flags = EnsureUserRole::resolveRoleFlags($user);

        if (!$flags['is_student']) {
            $msg = 'Contact & live location unlock is available exclusively for Student accounts.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 403);
            }
            abort(403, $msg);
        }

        $validated = $request->validate([
            'teacher_id'          => ['required', 'integer'],
            'transaction_id'      => ['required', 'string', 'min:6', 'max:120'],
            'payer_upi_or_mobile' => ['nullable', 'string', 'max:120'],
            'payment_screenshot'  => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:4096'],
        ], [
            'transaction_id.required'  => 'Please enter your UPI Transaction ID / UTR Number.',
            'transaction_id.min'       => 'UTR / Transaction ID must be at least 6 characters.',
            'payment_screenshot.image' => 'Payment screenshot must be a valid image (JPG, PNG, or WEBP).',
            'payment_screenshot.max'   => 'Payment screenshot must be 4 MB or smaller.',
        ]);

        // Resolve teacher record by teachers.id first, then fallback to teachers.user_id
        $teacher = Teacher::with('user')->where('id', $validated['teacher_id'])->first();
        if (!$teacher) {
            $teacher = Teacher::with('user')->where('user_id', $validated['teacher_id'])->first();
        }

        if (!$teacher) {
            $msg = 'Selected teacher profile could not be found.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 404);
            }
            return redirect()->back()->with('error', $msg);
        }

        // Prevent duplicate approved unlock
        $alreadyApproved = StudentTeacherUnlock::where('student_user_id', $user->id)
            ->where('teacher_id', $teacher->id)
            ->where('status', 'approved')
            ->exists();

        if ($alreadyApproved) {
            $msg = 'You have already unlocked this tutor\'s contact and live location.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        // Prevent duplicate pending submission
        $alreadyPending = StudentTeacherUnlock::where('student_user_id', $user->id)
            ->where('teacher_id', $teacher->id)
            ->where('status', 'pending')
            ->exists();

        if ($alreadyPending) {
            $msg = 'You already have a ₹9 payment request pending admin verification for this tutor.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        $screenshotPath = null;
        if ($request->hasFile('payment_screenshot')) {
            $screenshotPath = Storage::disk('public')->putFile('unlock_payments', $request->file('payment_screenshot'));
        }

        $unlock = StudentTeacherUnlock::create([
            'student_user_id'     => $user->id,
            'teacher_id'          => $teacher->id,
            'amount'              => StudentUnlockService::UNLOCK_AMOUNT,
            'payment_method'      => 'qr',
            'transaction_id'      => trim($validated['transaction_id']),
            'payer_upi_or_mobile' => trim((string) ($validated['payer_upi_or_mobile'] ?? '')) ?: null,
            'payment_screenshot'  => $screenshotPath,
            'status'              => 'pending',
        ]);

        $successMsg = 'Payment submitted! Your ₹9 unlock request is now Pending Admin Verification.';

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'success'        => true,
                'message'        => $successMsg,
                'unlock_status'  => 'pending',
                'unlock_request' => [
                    'id'             => $unlock->id,
                    'status'         => 'pending',
                    'transaction_id' => $unlock->transaction_id,
                    'amount'         => $unlock->amount,
                    'created_at'     => $unlock->created_at?->format('d M Y, h:i A'),
                ],
            ]);
        }

        return redirect()->back()->with('success', $successMsg);
    }

    /**
     * Super Admin: List all student ₹9 contact unlock requests with status filters.
     */
    public function adminIndex(Request $request)
    {
        $status = strtolower(trim((string) $request->query('status', 'all')));

        $query = StudentTeacherUnlock::with([
            'student:id,name,email,mobile',
            'teacher.user:id,name,email,mobile',
            'approver:id,name',
        ])->latest();

        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $query->where('status', $status);
        }

        $unlocks = $query->paginate(15)->withQueryString();

        $counts = [
            'all'      => StudentTeacherUnlock::count(),
            'pending'  => StudentTeacherUnlock::where('status', 'pending')->count(),
            'approved' => StudentTeacherUnlock::where('status', 'approved')->count(),
            'rejected' => StudentTeacherUnlock::where('status', 'rejected')->count(),
        ];

        return Inertia::render('Admin/UnlockRequests/Index', [
            'unlocks'       => $unlocks,
            'counts'        => $counts,
            'currentStatus' => $status,
        ]);
    }

    /**
     * Super Admin: Stream uploaded payment screenshot securely.
     */
    public function adminScreenshot($id)
    {
        $unlock = StudentTeacherUnlock::findOrFail($id);
        if (!$unlock->payment_screenshot || !Storage::disk('public')->exists($unlock->payment_screenshot)) {
            abort(404, 'Payment screenshot not found.');
        }

        return Storage::disk('public')->response($unlock->payment_screenshot);
    }

    /**
     * Super Admin: Approve a student's ₹9 unlock request (permanent lifetime unlock for that teacher).
     */
    public function adminApprove(Request $request, $id)
    {
        $unlock = StudentTeacherUnlock::with(['student', 'teacher.user'])->findOrFail($id);

        if ($unlock->status === 'approved') {
            return redirect()->back()->with('error', 'This unlock request is already approved.');
        }

        $unlock->update([
            'status'           => 'approved',
            'approved_by'      => Auth::id(),
            'approved_at'      => now(),
            'rejection_reason' => null,
        ]);

        $studentName = $unlock->student?->name ?? 'Student';
        $teacherName = $unlock->teacher?->user?->name ?? ($unlock->teacher?->name ?? 'Tutor');

        try {
            if ($unlock->student_user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $unlock->student_user_id,
                    'Tutor Contact & Location Unlocked!',
                    "Your ₹9 unlock for {$teacherName} has been approved. View their phone, WhatsApp & live map pin now.",
                    '/search?lookingfor=tutor',
                    ['type' => 'unlock_approved', 'teacher_id' => $unlock->teacher_id],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with(
            'success',
            "Approved! {$studentName} now has permanent access to {$teacherName}'s contact details and live location."
        );
    }

    /**
     * Super Admin: Reject a student's ₹9 unlock request with an optional reason.
     */
    public function adminReject(Request $request, $id)
    {
        $request->validate([
            'rejection_reason' => ['nullable', 'string', 'max:500'],
        ]);

        $unlock = StudentTeacherUnlock::with(['student', 'teacher.user'])->findOrFail($id);

        $unlock->update([
            'status'           => 'rejected',
            'approved_by'      => Auth::id(),
            'approved_at'      => now(),
            'rejection_reason' => trim((string) ($request->rejection_reason ?? '')) ?: 'Payment could not be verified. Please re-check your UTR and resubmit.',
        ]);

        $studentName = $unlock->student?->name ?? 'Student';
        try {
            if ($unlock->student_user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $unlock->student_user_id,
                    'Unlock Payment Verification Update',
                    'Your ₹9 tutor unlock payment could not be verified: ' . $unlock->rejection_reason,
                    '/dashboard',
                    ['type' => 'unlock_rejected', 'teacher_id' => $unlock->teacher_id],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with('success', "Rejected {$studentName}'s ₹9 unlock request.");
    }
}
