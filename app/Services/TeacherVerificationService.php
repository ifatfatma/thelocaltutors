<?php

namespace App\Services;

use App\Models\TeacherVerification;
use App\Models\TeacherVerificationAccessLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class TeacherVerificationService
{
    public const PRIVATE_DIR = 'app/private/teacher_verifications';
    public const MAX_FILE_KB = 5120; // 5 MB

    public const ALLOWED_MIMES = [
        'application/pdf' => 'pdf',
        'image/jpeg'      => 'jpg',
        'image/png'       => 'png',
    ];

    public const ID_DOC_TYPES = [
        'Aadhaar Card',
        'PAN Card',
        'Passport',
        'Voter ID',
        'Driving License',
    ];

    /**
     * Strictly validate real MIME type + file magic bytes signature,
     * encrypt contents with AES-256-CBC (Laravel Crypt), and store on non-public private storage
     * with a randomized filename.
     *
     * @return array{path: string, mime: string}
     */
    public static function storeEncryptedDocument(UploadedFile $file): array
    {
        $realMime = strtolower((string) $file->getMimeType());
        if (!array_key_exists($realMime, self::ALLOWED_MIMES)) {
            throw new \InvalidArgumentException('Only genuine PDF, JPG, or PNG documents are allowed.');
        }

        $rawBytes = file_get_contents($file->getRealPath());
        if ($rawBytes === false || strlen($rawBytes) === 0) {
            throw new \InvalidArgumentException('Uploaded file is empty or unreadable.');
        }

        if (!self::matchesFileSignature($rawBytes, $realMime)) {
            throw new \InvalidArgumentException('File content signature does not match its declared PDF/JPG/PNG format.');
        }

        // Encrypt at rest using Laravel Crypt (OpenSSL AES-256-CBC + HMAC)
        $encryptedPayload = Crypt::encryptString(base64_encode($rawBytes));

        $privateDir = storage_path(self::PRIVATE_DIR);
        File::ensureDirectoryExists($privateDir, 0750, true);

        // Randomized opaque filename — never preserve user-supplied filename on disk
        $randomFilename = Str::uuid()->toString() . '-' . Str::random(16) . '.enc';
        $fullPath = $privateDir . DIRECTORY_SEPARATOR . $randomFilename;

        file_put_contents($fullPath, $encryptedPayload, LOCK_EX);

        return [
            'path' => $randomFilename,
            'mime' => $realMime,
        ];
    }

    /**
     * Delete a previously stored encrypted private file safely.
     */
    public static function deleteEncryptedDocument(?string $filename): void
    {
        if (!$filename) {
            return;
        }
        $safeName = basename($filename);
        $fullPath = storage_path(self::PRIVATE_DIR . DIRECTORY_SEPARATOR . $safeName);
        if (File::exists($fullPath)) {
            @File::delete($fullPath);
        }
    }

    /**
     * Decrypt in memory and stream the document with strict no-cache private headers,
     * logging the access for auditability.
     */
    public static function streamDecryptedDocument(
        TeacherVerification $verification,
        string $docType,
        User $viewer,
        Request $request
    ): Response {
        $filename = $docType === 'id_doc' ? $verification->id_doc_path : $verification->qual_doc_path;
        $mime = $docType === 'id_doc' ? $verification->id_doc_mime : $verification->qual_doc_mime;

        if (!$filename) {
            abort(404, 'Verification document not found.');
        }

        $safeName = basename($filename);
        $fullPath = storage_path(self::PRIVATE_DIR . DIRECTORY_SEPARATOR . $safeName);
        if (!File::exists($fullPath)) {
            abort(404, 'Encrypted verification document is missing from private storage.');
        }

        $encryptedPayload = file_get_contents($fullPath);
        if ($encryptedPayload === false) {
            abort(500, 'Unable to read verification document.');
        }

        try {
            $decodedBase64 = Crypt::decryptString($encryptedPayload);
            $rawBytes = base64_decode($decodedBase64, true);
            if ($rawBytes === false) {
                abort(500, 'Corrupted verification document payload.');
            }
        } catch (\Throwable $e) {
            abort(500, 'Unable to decrypt verification document.');
        }

        // Audit log every authorized document view/download
        if (Schema::hasTable('teacher_verification_access_logs')) {
            TeacherVerificationAccessLog::create([
                'teacher_verification_id' => $verification->id,
                'doc_type'                => $docType,
                'viewed_by'               => $viewer->id,
                'ip_address'              => $request->ip(),
                'user_agent'              => Str::limit((string) $request->userAgent(), 250, ''),
                'viewed_at'               => now(),
            ]);
        }

        $safeMime = array_key_exists((string) $mime, self::ALLOWED_MIMES) ? (string) $mime : 'application/octet-stream';
        $ext = self::ALLOWED_MIMES[$safeMime] ?? 'bin';
        $downloadName = ($docType === 'id_doc' ? 'id-proof' : 'qualification-certificate') . '.' . $ext;

        return response($rawBytes, 200, [
            'Content-Type'           => $safeMime,
            'Content-Disposition'    => 'inline; filename="' . $downloadName . '"',
            'Cache-Control'          => 'no-store, no-cache, must-revalidate, private, max-age=0',
            'Pragma'                 => 'no-cache',
            'Expires'                => '0',
            'X-Content-Type-Options' => 'nosniff',
            'X-Frame-Options'        => 'SAMEORIGIN',
        ]);
    }

    /**
     * Build a safe status summary payload for the owning Teacher (never includes raw disk paths).
     */
    public static function getTeacherVerificationSummary(User $user): array
    {
        if (!Schema::hasTable('teacher_verifications')) {
            return [
                'id'               => null,
                'status'           => 'not_submitted',
                'id_doc_type'      => '',
                'has_id_doc'       => false,
                'has_qual_doc'     => false,
                'rejection_reason' => null,
                'submitted_at'     => null,
                'reviewed_at'      => null,
                'id_doc_url'       => null,
                'qual_doc_url'     => null,
                'id_doc_types'     => self::ID_DOC_TYPES,
            ];
        }

        $verif = TeacherVerification::where('user_id', $user->id)->first();
        if (!$verif) {
            return [
                'id'               => null,
                'status'           => 'not_submitted',
                'id_doc_type'      => '',
                'has_id_doc'       => false,
                'has_qual_doc'     => false,
                'rejection_reason' => null,
                'submitted_at'     => null,
                'reviewed_at'      => null,
                'id_doc_url'       => null,
                'qual_doc_url'     => null,
                'id_doc_types'     => self::ID_DOC_TYPES,
            ];
        }

        return [
            'id'               => $verif->id,
            'status'           => $verif->status ?: 'not_submitted',
            'id_doc_type'      => $verif->id_doc_type ?: '',
            'has_id_doc'       => !empty($verif->id_doc_path),
            'has_qual_doc'     => !empty($verif->qual_doc_path),
            'rejection_reason' => $verif->rejection_reason,
            'submitted_at'     => $verif->submitted_at?->format('d M Y, h:i A'),
            'reviewed_at'      => $verif->reviewed_at?->format('d M Y, h:i A'),
            'id_doc_url'       => !empty($verif->id_doc_path) ? route('verification.document.view', ['id' => $verif->id, 'docType' => 'id_doc']) : null,
            'qual_doc_url'     => !empty($verif->qual_doc_path) ? route('verification.document.view', ['id' => $verif->id, 'docType' => 'qual_doc']) : null,
            'id_doc_types'     => self::ID_DOC_TYPES,
        ];
    }

    /**
     * Batch map [user_id => true] for teachers whose verification documents are approved.
     * Used to display public trust badges without ever exposing any document details.
     */
    public static function getApprovedVerifiedUserIds(array $userIds = []): array
    {
        if (!Schema::hasTable('teacher_verifications')) {
            return [];
        }

        $q = TeacherVerification::where('status', 'approved');
        if (!empty($userIds)) {
            $q->whereIn('user_id', $userIds);
        }

        $ids = $q->pluck('user_id')->all();
        $map = [];
        foreach ($ids as $id) {
            $map[(int) $id] = true;
        }
        return $map;
    }

    /**
     * Verify real file signature (magic bytes) against declared MIME type.
     */
    private static function matchesFileSignature(string $bytes, string $mime): bool
    {
        if ($mime === 'application/pdf') {
            return str_starts_with($bytes, '%PDF-');
        }
        if ($mime === 'image/jpeg') {
            return str_starts_with($bytes, "\xFF\xD8\xFF");
        }
        if ($mime === 'image/png') {
            return str_starts_with($bytes, "\x89PNG\r\n\x1A\n");
        }
        return false;
    }
}
