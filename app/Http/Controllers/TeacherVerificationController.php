<?php

namespace App\Http\Controllers;

use App\Http\Middleware\EnsureUserRole;
use App\Models\Teacher;
use App\Models\TeacherVerification;
use App\Services\TeacherVerificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class TeacherVerificationController extends Controller
{
    /**
     * Teacher-Only: Upload (or re-upload) encrypted ID proof & qualification certificate.
     */
    public function submit(Request $request)
    {
        $user = Auth::user();
        $flags = EnsureUserRole::resolveRoleFlags($user);

        if (!$flags['is_teacher'] && !$flags['is_admin']) {
            $msg = 'Document verification is available only for Teacher/Tutor accounts.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 403);
            }
            abort(403, $msg);
        }

        $teacher = Teacher::firstOrCreate(
            ['user_id' => $user->id],
            ['name' => $user->name, 'email' => $user->email, 'mobile' => $user->mobile]
        );

        $existing = TeacherVerification::where('teacher_id', $teacher->id)->first();
        $needsIdDoc = !$existing || empty($existing->id_doc_path);
        $needsQualDoc = !$existing || empty($existing->qual_doc_path);

        if ($existing && $existing->status === 'approved') {
            $msg = 'Your verification documents are already approved.';
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $msg], 422);
            }
            return redirect()->back()->with('error', $msg);
        }

        $validated = $request->validate([
            'id_doc_type' => ['required', 'string', Rule::in(TeacherVerificationService::ID_DOC_TYPES)],
            'id_doc'      => [
                $needsIdDoc ? 'required' : 'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:' . TeacherVerificationService::MAX_FILE_KB,
            ],
            'qual_doc'    => [
                $needsQualDoc ? 'required' : 'nullable',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:' . TeacherVerificationService::MAX_FILE_KB,
            ],
        ], [
            'id_doc_type.required' => 'Please select your Government ID proof type.',
            'id_doc.required'      => 'Please upload your Government ID proof (PDF, JPG, or PNG).',
            'id_doc.mimes'         => 'ID proof must be a PDF, JPG, or PNG file.',
            'id_doc.max'           => 'ID proof must be 5 MB or smaller.',
            'qual_doc.required'    => 'Please upload your Qualification / Degree certificate (PDF, JPG, or PNG).',
            'qual_doc.mimes'       => 'Qualification document must be a PDF, JPG, or PNG file.',
            'qual_doc.max'         => 'Qualification document must be 5 MB or smaller.',
        ]);

        $verification = $existing ?? new TeacherVerification([
            'teacher_id' => $teacher->id,
            'user_id'    => $user->id,
        ]);

        try {
            if ($request->hasFile('id_doc')) {
                $oldIdPath = $verification->id_doc_path;
                $storedId = TeacherVerificationService::storeEncryptedDocument($request->file('id_doc'));
                $verification->id_doc_path = $storedId['path'];
                $verification->id_doc_mime = $storedId['mime'];
                if ($oldIdPath) {
                    TeacherVerificationService::deleteEncryptedDocument($oldIdPath);
                }
            }

            if ($request->hasFile('qual_doc')) {
                $oldQualPath = $verification->qual_doc_path;
                $storedQual = TeacherVerificationService::storeEncryptedDocument($request->file('qual_doc'));
                $verification->qual_doc_path = $storedQual['path'];
                $verification->qual_doc_mime = $storedQual['mime'];
                if ($oldQualPath) {
                    TeacherVerificationService::deleteEncryptedDocument($oldQualPath);
                }
            }
        } catch (\InvalidArgumentException $e) {
            if ($request->wantsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }
            return redirect()->back()->with('error', $e->getMessage());
        }

        $verification->id_doc_type = $validated['id_doc_type'];
        $verification->status = 'pending';
        $verification->rejection_reason = null;
        $verification->submitted_at = now();
        $verification->reviewed_at = null;
        $verification->reviewed_by = null;
        $verification->save();

        $summary = TeacherVerificationService::getTeacherVerificationSummary($user);
        $successMsg = 'Documents encrypted and submitted securely! Your verification is now Pending Admin Review.';

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'success'      => true,
                'message'      => $successMsg,
                'verification' => $summary,
            ]);
        }

        return redirect()->back()->with('success', $successMsg);
    }

    /**
     * Strictly Protected Stream: ONLY authenticated Admin OR owning Teacher can view/download.
     * Decrypts in memory with no-store private headers and records an audit log entry.
     */
    public function viewDocument(Request $request, $id, string $docType)
    {
        if (!in_array($docType, ['id_doc', 'qual_doc'], true)) {
            abort(404, 'Invalid document type.');
        }

        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        $verification = TeacherVerification::findOrFail($id);
        $flags = EnsureUserRole::resolveRoleFlags($user);

        $isAuthorized = $flags['is_admin'] || ((int) $verification->user_id === (int) $user->id);
        if (!$isAuthorized) {
            abort(403, 'Unauthorized. Verification documents are strictly private and restricted to Admins and the document owner.');
        }

        return TeacherVerificationService::streamDecryptedDocument($verification, $docType, $user, $request);
    }

    /**
     * Super Admin: Review queue for all Teacher Document Verifications.
     */
    public function adminIndex(Request $request)
    {
        $status = strtolower(trim((string) $request->query('status', 'all')));

        $query = TeacherVerification::with([
            'user:id,name,email,mobile',
            'teacher:id,user_id,qualification,specialization,teaching_credentials,city,state',
            'reviewer:id,name',
        ])
            ->withCount('accessLogs')
            ->latest('submitted_at')
            ->latest('id');

        if (in_array($status, ['pending', 'approved', 'rejected', 'not_submitted'], true)) {
            $query->where('status', $status);
        }

        $verifications = $query->paginate(15)->withQueryString();
        $verifications->getCollection()->transform(function (TeacherVerification $v) {
            $v->has_id_doc = !empty($v->id_doc_path);
            $v->has_qual_doc = !empty($v->qual_doc_path);
            $v->id_doc_url = $v->has_id_doc ? route('verification.document.view', ['id' => $v->id, 'docType' => 'id_doc']) : null;
            $v->qual_doc_url = $v->has_qual_doc ? route('verification.document.view', ['id' => $v->id, 'docType' => 'qual_doc']) : null;
            return $v;
        });

        $counts = [
            'all'      => TeacherVerification::count(),
            'pending'  => TeacherVerification::where('status', 'pending')->count(),
            'approved' => TeacherVerification::where('status', 'approved')->count(),
            'rejected' => TeacherVerification::where('status', 'rejected')->count(),
        ];

        return Inertia::render('Admin/TeacherVerifications/Index', [
            'verifications' => $verifications,
            'counts'        => $counts,
            'currentStatus' => $status,
        ]);
    }

    /**
     * Super Admin: Approve teacher document verification.
     */
    public function adminApprove($id)
    {
        $verification = TeacherVerification::with('user')->findOrFail($id);

        if ($verification->status === 'approved') {
            return redirect()->back()->with('error', 'This teacher verification is already approved.');
        }

        $verification->update([
            'status'           => 'approved',
            'reviewed_at'      => now(),
            'reviewed_by'      => Auth::id(),
            'rejection_reason' => null,
        ]);

        $teacherName = $verification->user?->name ?? 'Teacher';
        try {
            if ($verification->user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $verification->user_id,
                    'Documents Verified! Badge Activated',
                    'Your ID and qualification documents have been approved. Your Verified Educator badge is now live!',
                    '/editprofile',
                    ['type' => 'verification_approved'],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with('success', "Approved! {$teacherName} is now a Document-Verified Educator.");
    }

    /**
     * Super Admin: Reject teacher document verification (mandatory rejection reason).
     */
    public function adminReject(Request $request, $id)
    {
        $validated = $request->validate([
            'rejection_reason' => ['required', 'string', 'min:5', 'max:1000'],
        ], [
            'rejection_reason.required' => 'Please provide a clear reason for rejecting the verification documents.',
            'rejection_reason.min'      => 'Rejection reason must be at least 5 characters.',
        ]);

        $verification = TeacherVerification::with('user')->findOrFail($id);

        $verification->update([
            'status'           => 'rejected',
            'reviewed_at'      => now(),
            'reviewed_by'      => Auth::id(),
            'rejection_reason' => trim($validated['rejection_reason']),
        ]);

        $teacherName = $verification->user?->name ?? 'Teacher';
        try {
            if ($verification->user_id) {
                \App\Services\FirebasePushService::sendToUser(
                    (int) $verification->user_id,
                    'Document Verification Action Required',
                    'Your verification documents need attention: ' . $verification->rejection_reason,
                    '/editprofile',
                    ['type' => 'verification_rejected'],
                    Auth::id()
                );
            }
        } catch (\Throwable $e) {
            // Non-blocking push notification
        }

        return redirect()->back()->with('success', "Rejected {$teacherName}'s document verification request.");
    }
}
