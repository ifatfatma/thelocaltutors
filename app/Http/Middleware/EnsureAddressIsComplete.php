<?php

namespace App\Http\Middleware;

use App\Models\Teacher;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAddressIsComplete
{
    public const INCOMPLETE_MESSAGE = 'Please complete your full address (Street Address, Area, City, State, and PIN Code) to continue.';

    /**
     * Route names exempt from the address completion redirect to prevent loops
     * and allow profile updates, OTP verification, location lookups, and logout.
     */
    private const ALLOWED_ROUTE_NAMES = [
        'front.editprofile',
        'front.EditProfilePost.post',
        'front.EditUserProfilePost.post',
        'front.profile_otp.send',
        'front.profile_otp.verify',
        'front.logout',
        'admin.logout',
        'logout',
        'auth.session_check',
        'front.get.states',
        'front.get.districts',
        'front.get.cities',
        'front.get.users',
        'front.ajax.get.district',
        'front.ajax.get.cities',
        'front.profile.ajax.get.district',
        'front.profile.ajax.get.cities',
        'front.savelatlong.save',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user || !self::requiresAddressCompletion($user)) {
            return $next($request);
        }

        // Allow exempt routes (Edit Profile, profile submission, OTP, logout, AJAX lookups)
        $routeName = $request->route()?->getName();
        if ($routeName && in_array($routeName, self::ALLOWED_ROUTE_NAMES, true)) {
            return $next($request);
        }

        if (
            $request->is('editprofile') ||
            $request->is('EditProfilePost') ||
            $request->is('EditUserProfilePost') ||
            $request->is('auth/profile-otp/*') ||
            $request->is('auth/session-check') ||
            $request->is('logout') ||
            $request->is('admin/logout') ||
            $request->is('get-*') ||
            $request->is('get*Ajax/*') ||
            $request->is('savelatlong/*')
        ) {
            return $next($request);
        }

        if ($request->expectsJson() && !$request->header('X-Inertia')) {
            return response()->json([
                'status'   => 422,
                'message'  => self::INCOMPLETE_MESSAGE,
                'redirect' => route('front.editprofile'),
            ], 422);
        }

        return redirect()
            ->route('front.editprofile')
            ->with('error', self::INCOMPLETE_MESSAGE);
    }

    /**
     * Returns true if the given user is a Student or Teacher/Tutor whose full address
     * is missing or incomplete. Skips Admins, Institutions, and guests.
     */
    public static function requiresAddressCompletion($user): bool
    {
        if (!$user) {
            return false;
        }

        $flags = EnsureUserRole::resolveRoleFlags($user);
        if (!$flags['is_student'] && !$flags['is_teacher']) {
            return false;
        }

        return !self::isAddressComplete($user);
    }

    /**
     * Check whether all 5 required address fields (street address, area, city, state, 6-digit PIN)
     * are filled (non-null, non-empty, non-whitespace-only).
     */
    public static function isAddressComplete($user): bool
    {
        if (!$user) {
            return false;
        }

        $fields = self::resolveAddressFields($user);

        foreach (['address', 'area', 'city', 'state', 'pincode'] as $key) {
            if (trim((string) ($fields[$key] ?? '')) === '') {
                return false;
            }
        }

        return preg_match('/^\d{6}$/', trim((string) $fields['pincode'])) === 1;
    }

    /**
     * Resolve effective address fields from users table and (for teachers) teachers table.
     */
    public static function resolveAddressFields($user): array
    {
        $teacher = null;
        if (strtolower((string) ($user->type ?? '')) === 'teacher') {
            $teacher = $user->relationLoaded('teachermore')
                ? $user->getRelation('teachermore')
                : Teacher::where('user_id', $user->id)->first();
        }

        $firstNonEmpty = function (...$values): string {
            foreach ($values as $v) {
                $trimmed = trim((string) ($v ?? ''));
                if ($trimmed !== '' && $trimmed !== '0') {
                    return $trimmed;
                }
            }
            return '';
        };

        return [
            'address' => $firstNonEmpty($user->address ?? null, $teacher->address ?? null),
            'area'    => $firstNonEmpty($user->area ?? null, $teacher->block ?? null, $teacher->post_office ?? null, $teacher->street ?? null),
            'city'    => $firstNonEmpty($user->city ?? null, $teacher->city ?? null),
            'state'   => $firstNonEmpty($user->state ?? null, $teacher->state ?? null),
            'pincode' => $firstNonEmpty($user->pincode ?? null, $teacher->pincode ?? null),
        ];
    }
}
