<?php

namespace App\Http\Controllers\Front;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureAddressIsComplete;
use App\Http\Middleware\EnsureUserRole;
use App\Models\Institution;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    private const ALLOWED_REGISTER_TYPES = [
        'student',
        'teacher',
        'coaching_institute',
        'school',
        'college',
        'university',
    ];

    private const INSTITUTION_TYPES = [
        'coaching_institute',
        'school',
        'college',
        'university',
    ];

    /**
     * Redirect the user to Google's OAuth 2.0 consent screen.
     */
    public function redirect(Request $request)
    {
        $clientId = trim((string) config('services.google.client_id'));
        $clientSecret = trim((string) config('services.google.client_secret'));

        if ($clientId === '' || $clientSecret === '') {
            return redirect()
                ->route('front.login')
                ->with('error', 'Google Sign-In is not configured yet. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env file.');
        }

        $redirectUri = $this->resolveRedirectUri($request);

        // CSRF protection state token
        $state = Str::random(40);
        Session::put('google_oauth_state', $state);

        // Preserve optional role selection from Register page
        $requestedType = strtolower(trim((string) $request->query('usertype', '')));
        if (in_array($requestedType, self::ALLOWED_REGISTER_TYPES, true)) {
            Session::put('google_oauth_usertype', $requestedType);
        } else {
            Session::forget('google_oauth_usertype');
        }

        $institutionName = trim((string) $request->query('institution_name', ''));
        if ($institutionName !== '') {
            Session::put('google_oauth_institution_name', Str::limit($institutionName, 190, ''));
        } else {
            Session::forget('google_oauth_institution_name');
        }

        $query = http_build_query([
            'client_id'     => $clientId,
            'redirect_uri'  => $redirectUri,
            'response_type' => 'code',
            'scope'         => 'openid email profile',
            'state'         => $state,
            'prompt'        => 'select_account',
            'access_type'   => 'online',
        ], '', '&', PHP_QUERY_RFC3986);

        return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?' . $query);
    }

    /**
     * Handle the OAuth 2.0 callback from Google.
     */
    public function callback(Request $request)
    {
        if ($request->filled('error')) {
            $errorDesc = $request->query('error') === 'access_denied'
                ? 'Google sign-in was cancelled. You can try again anytime.'
                : 'Google sign-in failed: ' . $request->query('error');

            return redirect()->route('front.login')->with('error', $errorDesc);
        }

        $expectedState = (string) Session::pull('google_oauth_state', '');
        $returnedState = (string) $request->query('state', '');

        if ($expectedState === '' || $returnedState === '' || !hash_equals($expectedState, $returnedState)) {
            return redirect()
                ->route('front.login')
                ->with('error', 'Your Google sign-in session expired. Please try again.');
        }

        $code = trim((string) $request->query('code', ''));
        if ($code === '') {
            return redirect()
                ->route('front.login')
                ->with('error', 'Missing authorization code from Google. Please try again.');
        }

        $clientId = trim((string) config('services.google.client_id'));
        $clientSecret = trim((string) config('services.google.client_secret'));
        $redirectUri = $this->resolveRedirectUri($request);

        if ($clientId === '' || $clientSecret === '') {
            return redirect()
                ->route('front.login')
                ->with('error', 'Google Sign-In is not configured properly.');
        }

        try {
            // 1. Exchange authorization code for access token
            $tokenResponse = Http::asForm()
                ->timeout(15)
                ->post('https://oauth2.googleapis.com/token', [
                    'code'          => $code,
                    'client_id'     => $clientId,
                    'client_secret' => $clientSecret,
                    'redirect_uri'  => $redirectUri,
                    'grant_type'    => 'authorization_code',
                ]);

            if (!$tokenResponse->successful()) {
                Log::warning('Google OAuth token exchange failed', [
                    'status' => $tokenResponse->status(),
                    'body'   => $tokenResponse->body(),
                ]);

                return redirect()
                    ->route('front.login')
                    ->with('error', 'Unable to verify Google login. Please check your Google OAuth credentials and redirect URI.');
            }

            $accessToken = (string) ($tokenResponse->json('access_token') ?? '');
            if ($accessToken === '') {
                return redirect()
                    ->route('front.login')
                    ->with('error', 'Google did not return an access token. Please try again.');
            }

            // 2. Fetch verified Google user profile
            $profileResponse = Http::withToken($accessToken)
                ->timeout(15)
                ->get('https://openidconnect.googleapis.com/v1/userinfo');

            if (!$profileResponse->successful()) {
                Log::warning('Google OAuth userinfo fetch failed', [
                    'status' => $profileResponse->status(),
                    'body'   => $profileResponse->body(),
                ]);

                return redirect()
                    ->route('front.login')
                    ->with('error', 'Could not retrieve your Google profile details. Please try again.');
            }

            $googleProfile = $profileResponse->json();
            $googleId = trim((string) ($googleProfile['sub'] ?? ''));
            $email = strtolower(trim((string) ($googleProfile['email'] ?? '')));
            $emailVerified = (bool) ($googleProfile['email_verified'] ?? false);
            $name = trim((string) ($googleProfile['name'] ?? ''));

            if ($googleId === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                return redirect()
                    ->route('front.login')
                    ->with('error', 'Google did not provide a valid email address for your account.');
            }

            if (!$emailVerified) {
                return redirect()
                    ->route('front.login')
                    ->with('error', 'Your Google email address is not verified. Please verify it with Google first.');
            }

            if ($name === '') {
                $name = Str::title(str_replace(['.', '_', '-'], ' ', Str::before($email, '@')));
            }

            $registerType = (string) Session::pull('google_oauth_usertype', 'student');
            if (!in_array($registerType, self::ALLOWED_REGISTER_TYPES, true)) {
                $registerType = 'student';
            }
            $institutionName = trim((string) Session::pull('google_oauth_institution_name', ''));

            // 3. Match existing user by google_id or email (including soft-deleted rows to avoid unique email collisions)
            $user = User::withTrashed()->where('google_id', $googleId)->first();
            if (!$user) {
                $user = User::withTrashed()->where('email', $email)->first();
            }

            $isNewUser = false;

            if ($user) {
                // If this email belonged to a soft-deleted record (e.g. rolled-back unverified signup), restore it cleanly
                if (method_exists($user, 'trashed') && $user->trashed()) {
                    $user->restore();
                    $isNewUser = true;
                }

                // Link google_id and activate if previously unverified (preserve existing role/type!)
                $dirty = false;
                if (empty($user->google_id)) {
                    $user->google_id = $googleId;
                    $dirty = true;
                }
                if ((int) ($user->is_active ?? 0) === 0) {
                    $user->is_active = 1;
                    $dirty = true;
                }
                if (empty($user->email_verified_at)) {
                    $user->email_verified_at = now();
                    $dirty = true;
                }
                if (empty($user->name) && $name !== '') {
                    $user->name = $name;
                    $dirty = true;
                }
                if (empty($user->type)) {
                    $user->type = $registerType;
                    $dirty = true;
                }
                if ($dirty) {
                    $user->save();
                }

                // Ensure role profile exists if a previously soft-deleted account was restored
                if ($isNewUser && $user->type === 'teacher') {
                    Teacher::firstOrCreate(['user_id' => $user->id]);
                }
            } else {
                $isNewUser = true;

                // Ensure unique username
                $username = $email;
                if (User::withTrashed()->where('username', $username)->exists()) {
                    $username = Str::before($email, '@') . '_' . Str::lower(Str::random(6));
                }

                $user = new User();
                $user->name              = $name;
                $user->email             = $email;
                $user->google_id         = $googleId;
                $user->username          = $username;
                $user->mobile            = null;
                $user->password          = Hash::make(Str::random(32));
                $user->type              = $registerType;
                $user->is_active         = 1;
                $user->email_verified_at = now();
                $user->save();

                // Initialize role-specific profile record if applicable
                if ($user->type === 'teacher') {
                    Teacher::firstOrCreate(['user_id' => $user->id]);
                }

                if (in_array($user->type, self::INSTITUTION_TYPES, true)) {
                    $instName = $institutionName !== '' ? $institutionName : $user->name;
                    $baseSlug = Str::slug($instName) ?: 'institution';
                    $slug = $baseSlug;
                    $counter = 1;
                    while (Institution::withTrashed()->where('slug', $slug)->exists()) {
                        $slug = $baseSlug . '-' . $counter++;
                    }

                    Institution::firstOrCreate(
                        ['user_id' => $user->id],
                        [
                            'institution_type'    => $user->type,
                            'name'                => $instName,
                            'slug'                => $slug,
                            'email'               => $user->email,
                            'phone'               => '',
                            'verification_status' => 'pending',
                            'is_active'           => true,
                        ]
                    );
                }
            }

            // 4. Authenticate session
            Auth::login($user, true);
            $request->session()->regenerate();

            $flags = EnsureUserRole::resolveRoleFlags($user);
            if ($flags['is_admin']) {
                return redirect('/admin/home')->with('success', 'Signed in with Google successfully!');
            }

            $needsAddress = EnsureAddressIsComplete::requiresAddressCompletion($user);
            if ($needsAddress) {
                return redirect('/editprofile')->with(
                    'success',
                    $isNewUser
                        ? 'Welcome! Your Google account is connected. Please complete your profile & address to continue.'
                        : 'Signed in with Google! Please complete your full address to continue.'
                );
            }

            return redirect('/dashboard')->with(
                'success',
                $isNewUser
                    ? 'Welcome! Your account has been created with Google.'
                    : 'Signed in with Google successfully!'
            );
        } catch (\Throwable $e) {
            Log::error('Google OAuth callback exception: ' . $e->getMessage(), [
                'exception' => $e,
            ]);

            return redirect()
                ->route('front.login')
                ->with('error', 'Something went wrong during Google Sign-In. Please try again.');
        }
    }

    private function resolveRedirectUri(?Request $request = null): string
    {
        $configured = trim((string) config('services.google.redirect'));
        $currentCallback = url('/auth/google/callback');

        if ($configured === '') {
            return $currentCallback;
        }

        // If the configured redirect URI points to a different host than the current request
        // (e.g., live domain in .env while testing on 127.0.0.1 / localhost), use the active host's callback
        // so the OAuth CSRF state cookie matches on return.
        if ($request) {
            $configuredHost = strtolower((string) (parse_url($configured, PHP_URL_HOST) ?? ''));
            $requestHost = strtolower((string) $request->getHost());
            if ($configuredHost !== '' && $requestHost !== '' && $configuredHost !== $requestHost) {
                return $currentCallback;
            }
        }

        return $configured;
    }
}
