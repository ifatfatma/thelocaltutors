<?php

namespace App\Services;

use App\Http\Middleware\EnsureUserRole;
use App\Models\StudentTeacherUnlock;
use App\Models\User;
use Illuminate\Support\Facades\Schema;

class StudentUnlockService
{
    public const UNLOCK_AMOUNT = 9.00;

    /**
     * Reuse the exact same UPI / QR configuration used by Teacher Subscriptions.
     */
    public static function getUpiConfig(): array
    {
        $upiId = trim((string) config('services.upi.id', 'thelocaltutors@upi'));
        $upiPayee = trim((string) config('services.upi.payee_name', config('app.name', 'The Local Tutors')));
        $upiQrPath = trim((string) config('services.upi.qr_image_path', ''));
        $upiQrUrl = null;

        if ($upiQrPath !== '') {
            if (
                str_starts_with($upiQrPath, 'http://') ||
                str_starts_with($upiQrPath, 'https://') ||
                str_starts_with($upiQrPath, '/')
            ) {
                $upiQrUrl = $upiQrPath;
            } else {
                $upiQrUrl = '/' . ltrim($upiQrPath, '/');
            }
        }

        return [
            'upi_id'       => $upiId,
            'payee_name'   => $upiPayee,
            'qr_image_url' => $upiQrUrl,
            'amount'       => self::UNLOCK_AMOUNT,
        ];
    }

    /**
     * Determine whether the viewer can see full contact & live coordinates for a specific teacher.
     */
    public static function getUnlockStatusForViewer(?User $viewer, ?int $teacherId, ?int $teacherUserId = null): array
    {
        if (!$viewer) {
            return [
                'is_unlocked'    => false,
                'status'         => 'guest_locked',
                'unlock_request' => null,
            ];
        }

        $flags = EnsureUserRole::resolveRoleFlags($viewer);

        // Admin or the teacher (non-student) viewing their own profile always sees full details
        if ($flags['is_admin'] || (!$flags['is_student'] && $teacherUserId !== null && (int) $viewer->id === (int) $teacherUserId)) {
            return [
                'is_unlocked'    => true,
                'status'         => 'owner_or_admin',
                'unlock_request' => null,
            ];
        }

        // Teachers & Institutions never see the ₹9 student unlock prompt
        if (!$flags['is_student']) {
            return [
                'is_unlocked'    => false,
                'status'         => 'non_student',
                'unlock_request' => null,
            ];
        }

        if (!$teacherId || !Schema::hasTable('student_teacher_unlocks')) {
            return [
                'is_unlocked'    => false,
                'status'         => 'locked',
                'unlock_request' => null,
            ];
        }

        // Check for permanent approved unlock first
        $approved = StudentTeacherUnlock::where('student_user_id', $viewer->id)
            ->where('teacher_id', $teacherId)
            ->where('status', 'approved')
            ->latest('approved_at')
            ->first();

        if ($approved) {
            return [
                'is_unlocked'    => true,
                'status'         => 'approved',
                'unlock_request' => [
                    'id'             => $approved->id,
                    'status'         => 'approved',
                    'transaction_id' => $approved->transaction_id,
                    'approved_at'    => $approved->approved_at?->format('d M Y, h:i A'),
                ],
            ];
        }

        // Check for pending verification
        $pending = StudentTeacherUnlock::where('student_user_id', $viewer->id)
            ->where('teacher_id', $teacherId)
            ->where('status', 'pending')
            ->latest()
            ->first();

        if ($pending) {
            return [
                'is_unlocked'    => false,
                'status'         => 'pending',
                'unlock_request' => [
                    'id'             => $pending->id,
                    'status'         => 'pending',
                    'transaction_id' => $pending->transaction_id,
                    'amount'         => $pending->amount,
                    'created_at'     => $pending->created_at?->format('d M Y, h:i A'),
                ],
            ];
        }

        // Check for latest rejected attempt
        $rejected = StudentTeacherUnlock::where('student_user_id', $viewer->id)
            ->where('teacher_id', $teacherId)
            ->where('status', 'rejected')
            ->latest()
            ->first();

        if ($rejected) {
            return [
                'is_unlocked'    => false,
                'status'         => 'rejected',
                'unlock_request' => [
                    'id'               => $rejected->id,
                    'status'           => 'rejected',
                    'transaction_id'   => $rejected->transaction_id,
                    'rejection_reason' => $rejected->rejection_reason,
                    'updated_at'       => $rejected->updated_at?->format('d M Y, h:i A'),
                ],
            ];
        }

        return [
            'is_unlocked'    => false,
            'status'         => 'locked',
            'unlock_request' => null,
        ];
    }

    /**
     * Batch map of teacher_id => true for approved unlocks of the given student.
     */
    public static function getApprovedTeacherIdMap(?User $viewer): array
    {
        if (!$viewer || !Schema::hasTable('student_teacher_unlocks')) {
            return [];
        }

        $flags = EnsureUserRole::resolveRoleFlags($viewer);
        if (!$flags['is_student']) {
            return [];
        }

        $ids = StudentTeacherUnlock::where('student_user_id', $viewer->id)
            ->where('status', 'approved')
            ->pluck('teacher_id')
            ->all();

        $map = [];
        foreach ($ids as $id) {
            $map[(int) $id] = true;
        }
        return $map;
    }

    /**
     * Batch map of teacher_id => true for pending unlock requests of the given student.
     */
    public static function getPendingTeacherIdMap(?User $viewer): array
    {
        if (!$viewer || !Schema::hasTable('student_teacher_unlocks')) {
            return [];
        }

        $flags = EnsureUserRole::resolveRoleFlags($viewer);
        if (!$flags['is_student']) {
            return [];
        }

        $ids = StudentTeacherUnlock::where('student_user_id', $viewer->id)
            ->where('status', 'pending')
            ->pluck('teacher_id')
            ->all();

        $map = [];
        foreach ($ids as $id) {
            $map[(int) $id] = true;
        }
        return $map;
    }

    /**
     * Build the Student Dashboard "Unlocked Tutors" list.
     * Exposes full contact/address/directions ONLY for approved rows.
     */
    public static function getStudentUnlocksList(User $student): array
    {
        if (!Schema::hasTable('student_teacher_unlocks')) {
            return [];
        }

        $rows = StudentTeacherUnlock::with(['teacher.user'])
            ->where('student_user_id', $student->id)
            ->latest()
            ->get();

        return $rows->map(function (StudentTeacherUnlock $unlock) {
            $teacher = $unlock->teacher;
            $tUser = $teacher?->user;
            $isApproved = $unlock->status === 'approved';

            $fullAddressParts = array_filter([
                $teacher?->address,
                $teacher?->street,
                $teacher?->block,
                $teacher?->city,
                $teacher?->state,
                $teacher?->pincode,
            ], fn ($v) => !empty(trim((string) $v)) && trim((string) $v) !== '0');

            $lat = $isApproved && !empty($teacher?->latitude) ? (string) $teacher->latitude : null;
            $lng = $isApproved && !empty($teacher?->longitude) ? (string) $teacher->longitude : null;
            $directionsUrl = ($lat && $lng)
                ? "https://www.google.com/maps/dir/?api=1&destination={$lat},{$lng}"
                : (!empty($fullAddressParts) && $isApproved
                    ? 'https://www.google.com/maps/search/?api=1&query=' . urlencode(implode(', ', $fullAddressParts))
                    : null);

            return [
                'id'               => $unlock->id,
                'teacher_id'       => $unlock->teacher_id,
                'teacher_user_id'  => $teacher?->user_id,
                'teacher_name'     => $tUser?->name ?? ($teacher?->name ?? 'Verified Educator'),
                'teacher_image'    => $tUser?->image ?: ($teacher?->image ?: null),
                'teacher_subjects' => $teacher?->subject_names ?: '',
                'teacher_city'     => $teacher?->city ?: '',
                'teacher_state'    => $teacher?->state ?: '',
                'amount'           => $unlock->amount,
                'transaction_id'   => $unlock->transaction_id,
                'status'           => $unlock->status,
                'rejection_reason' => $unlock->rejection_reason,
                'created_at'       => $unlock->created_at?->format('d M Y, h:i A'),
                'approved_at'      => $unlock->approved_at?->format('d M Y, h:i A'),
                // Strictly gated behind approved status
                'mobile'           => $isApproved ? ($tUser?->mobile ?: ($teacher?->mobile ?: null)) : null,
                'whatsapp'         => $isApproved ? ($teacher?->whatsapp ?: ($tUser?->mobile ?: null)) : null,
                'email'            => $isApproved ? ($tUser?->email ?: ($teacher?->email ?: null)) : null,
                'full_address'     => $isApproved && !empty($fullAddressParts) ? implode(', ', array_unique($fullAddressParts)) : null,
                'latitude'         => $lat,
                'longitude'        => $lng,
                'directions_url'   => $directionsUrl,
            ];
        })->values()->all();
    }
}
