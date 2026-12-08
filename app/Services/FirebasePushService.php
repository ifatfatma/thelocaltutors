<?php

namespace App\Services;

use App\Models\FcmToken;
use App\Models\PushNotification;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class FirebasePushService
{
    private const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
    private const TOKEN_URI = 'https://oauth2.googleapis.com/token';

    /**
     * Public Firebase Web SDK configuration (safe to pass to Inertia / browser).
     */
    public static function getPublicWebConfig(): array
    {
        $cfg = config('services.firebase', []);
        $apiKey            = trim((string) ($cfg['api_key'] ?? ''));
        $authDomain        = trim((string) ($cfg['auth_domain'] ?? ''));
        $projectId         = trim((string) ($cfg['project_id'] ?? ''));
        $storageBucket     = trim((string) ($cfg['storage_bucket'] ?? ''));
        $messagingSenderId = trim((string) ($cfg['messaging_sender_id'] ?? ''));
        $appId             = trim((string) ($cfg['app_id'] ?? ''));
        $vapidKey          = trim((string) ($cfg['vapid_key'] ?? ''));

        $enabled = $apiKey !== ''
            && $projectId !== ''
            && $messagingSenderId !== ''
            && $appId !== ''
            && $vapidKey !== '';

        return [
            'enabled'           => $enabled,
            'apiKey'            => $apiKey,
            'authDomain'        => $authDomain,
            'projectId'         => $projectId,
            'storageBucket'     => $storageBucket,
            'messagingSenderId' => $messagingSenderId,
            'appId'             => $appId,
            'vapidKey'          => $vapidKey,
        ];
    }

    /**
     * Diagnostic configuration status for the Admin panel.
     */
    public static function getConfigStatus(): array
    {
        $web = self::getPublicWebConfig();
        $sa = self::resolveServiceAccount();

        return [
            'web_configured'     => (bool) $web['enabled'],
            'server_configured'  => $sa !== null,
            'project_id'         => $sa['project_id'] ?? ($web['projectId'] ?: null),
            'credentials_source' => $sa['source'] ?? null,
        ];
    }

    /**
     * Resolve Firebase Service Account credentials from JSON file or .env variables.
     */
    private static function resolveServiceAccount(): ?array
    {
        $cfg = config('services.firebase', []);
        $rawPath = trim((string) ($cfg['credentials_path'] ?? ''));

        if ($rawPath !== '') {
            $candidatePaths = [$rawPath];
            if (!preg_match('/^([a-zA-Z]:[\\\\\/]|\/)/', $rawPath)) {
                $candidatePaths[] = base_path($rawPath);
            }

            foreach ($candidatePaths as $path) {
                if (is_file($path) && is_readable($path)) {
                    $json = json_decode((string) file_get_contents($path), true);
                    if (
                        is_array($json)
                        && !empty($json['client_email'])
                        && !empty($json['private_key'])
                    ) {
                        $projectId = trim((string) ($json['project_id'] ?? $cfg['project_id'] ?? ''));
                        if ($projectId !== '') {
                            return [
                                'project_id'   => $projectId,
                                'client_email' => trim((string) $json['client_email']),
                                'private_key'  => str_replace('\\n', "\n", (string) $json['private_key']),
                                'token_uri'    => trim((string) ($json['token_uri'] ?? self::TOKEN_URI)) ?: self::TOKEN_URI,
                                'source'       => 'service_account_json',
                            ];
                        }
                    }
                }
            }
        }

        $clientEmail = trim((string) ($cfg['client_email'] ?? ''));
        $privateKey  = trim((string) ($cfg['private_key'] ?? ''));
        $projectId   = trim((string) ($cfg['project_id'] ?? ''));

        if ($clientEmail !== '' && $privateKey !== '' && $projectId !== '') {
            return [
                'project_id'   => $projectId,
                'client_email' => $clientEmail,
                'private_key'  => str_replace('\\n', "\n", $privateKey),
                'token_uri'    => self::TOKEN_URI,
                'source'       => 'env_variables',
            ];
        }

        return null;
    }

    /**
     * Mint & cache an OAuth 2.0 Bearer token for FCM HTTP v1 using Service Account JWT (RS256).
     */
    private static function getAccessToken(array $sa): ?string
    {
        $cacheKey = 'fcm_v1_access_token_' . md5($sa['project_id'] . '|' . $sa['client_email']);

        return Cache::remember($cacheKey, now()->addMinutes(50), function () use ($sa) {
            if (!function_exists('openssl_sign')) {
                Log::error('FirebasePushService: OpenSSL extension is required for FCM HTTP v1.');
                return null;
            }

            $now = time();
            $header = self::base64UrlEncode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
            $claimSet = self::base64UrlEncode(json_encode([
                'iss'   => $sa['client_email'],
                'scope' => self::FCM_SCOPE,
                'aud'   => $sa['token_uri'],
                'iat'   => $now,
                'exp'   => $now + 3600,
            ]));

            $signingInput = $header . '.' . $claimSet;
            $signature = '';
            $signed = @openssl_sign($signingInput, $signature, $sa['private_key'], OPENSSL_ALGO_SHA256);

            if (!$signed) {
                Log::error('FirebasePushService: Failed to sign JWT with Firebase private key.');
                return null;
            }

            $jwt = $signingInput . '.' . self::base64UrlEncode($signature);

            try {
                $response = Http::asForm()
                    ->timeout(15)
                    ->post($sa['token_uri'], [
                        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                        'assertion'  => $jwt,
                    ]);

                if (!$response->successful()) {
                    Log::error('FirebasePushService: OAuth token exchange failed', [
                        'status' => $response->status(),
                        'body'   => $response->body(),
                    ]);
                    return null;
                }

                return (string) ($response->json('access_token') ?? '') ?: null;
            } catch (\Throwable $e) {
                Log::error('FirebasePushService: OAuth token request exception: ' . $e->getMessage());
                return null;
            }
        });
    }

    /**
     * Send a push notification to a single user (all their active devices).
     */
    public static function sendToUser(
        int $userId,
        string $title,
        string $body,
        ?string $clickUrl = null,
        array $data = [],
        ?int $sentBy = null,
        bool $logRecord = true
    ): array {
        if (!Schema::hasTable('fcm_tokens')) {
            return ['success' => false, 'sent' => 0, 'failed' => 0, 'total' => 0, 'error' => 'fcm_tokens table not migrated.'];
        }

        $tokens = FcmToken::where('user_id', $userId)
            ->where('is_active', true)
            ->pluck('token')
            ->unique()
            ->values()
            ->all();

        $result = self::sendToTokens($tokens, $title, $body, $clickUrl, $data);

        if ($logRecord && Schema::hasTable('push_notifications')) {
            PushNotification::create([
                'sent_by'         => $sentBy,
                'target_audience' => 'user',
                'target_user_id'  => $userId,
                'title'           => $title,
                'body'            => $body,
                'click_url'       => $clickUrl,
                'total_tokens'    => $result['total'],
                'sent_count'      => $result['sent'],
                'failed_count'    => $result['failed'],
                'status'          => self::resolveStatus($result),
                'error_summary'   => $result['error'] ?? null,
            ]);
        }

        return $result;
    }

    /**
     * Send a push notification to an audience ('all', 'students', 'teachers', 'institutions', 'user')
     * and record the broadcast in push_notifications.
     */
    public static function sendToAudience(
        string $audience,
        string $title,
        string $body,
        ?string $clickUrl = null,
        ?int $targetUserId = null,
        ?int $sentBy = null,
        array $data = []
    ): PushNotification {
        $query = FcmToken::query()->where('is_active', true);

        if ($audience === 'user' && $targetUserId) {
            $query->where('user_id', $targetUserId);
        } elseif ($audience === 'students') {
            $studentIds = User::where('type', 'student')->pluck('id');
            $query->whereIn('user_id', $studentIds);
        } elseif ($audience === 'teachers') {
            $teacherIds = User::where('type', 'teacher')->pluck('id');
            $query->whereIn('user_id', $teacherIds);
        } elseif ($audience === 'institutions') {
            $instIds = User::whereIn('type', ['coaching_institute', 'school', 'college', 'university'])->pluck('id');
            $query->whereIn('user_id', $instIds);
        }

        $tokens = $query->pluck('token')->unique()->values()->all();
        $result = self::sendToTokens($tokens, $title, $body, $clickUrl, $data);

        return PushNotification::create([
            'sent_by'         => $sentBy,
            'target_audience' => $audience,
            'target_user_id'  => $audience === 'user' ? $targetUserId : null,
            'title'           => $title,
            'body'            => $body,
            'click_url'       => $clickUrl,
            'total_tokens'    => $result['total'],
            'sent_count'      => $result['sent'],
            'failed_count'    => $result['failed'],
            'status'          => self::resolveStatus($result),
            'error_summary'   => $result['error'] ?? null,
        ]);
    }

    /**
     * Send a notification to an array of FCM device tokens via FCM HTTP v1 API.
     */
    public static function sendToTokens(
        array $tokens,
        string $title,
        string $body,
        ?string $clickUrl = null,
        array $data = []
    ): array {
        $tokens = array_values(array_unique(array_filter(array_map('trim', $tokens))));
        $total = count($tokens);

        if ($total === 0) {
            return [
                'success' => false,
                'total'   => 0,
                'sent'    => 0,
                'failed'  => 0,
                'error'   => 'No active subscribed devices found for the selected audience.',
            ];
        }

        $sa = self::resolveServiceAccount();
        if (!$sa) {
            return [
                'success' => false,
                'total'   => $total,
                'sent'    => 0,
                'failed'  => $total,
                'error'   => 'Firebase server credentials are not configured. Place your Service Account JSON at storage/app/firebase-credentials.json or set FIREBASE_CLIENT_EMAIL & FIREBASE_PRIVATE_KEY in .env.',
            ];
        }

        $accessToken = self::getAccessToken($sa);
        if (!$accessToken) {
            return [
                'success' => false,
                'total'   => $total,
                'sent'    => 0,
                'failed'  => $total,
                'error'   => 'Could not obtain Google OAuth access token for FCM. Check your Firebase Service Account credentials.',
            ];
        }

        $endpoint = sprintf('https://fcm.googleapis.com/v1/projects/%s/messages:send', $sa['project_id']);
        $resolvedClickUrl = self::normalizeClickUrl($clickUrl);
        $iconUrl = rtrim((string) config('app.url', ''), '/') . '/front/img/core-img/logo.png';

        $stringData = [];
        foreach ($data as $k => $v) {
            $stringData[(string) $k] = is_scalar($v) ? (string) $v : json_encode($v);
        }
        $stringData['click_url'] = $resolvedClickUrl;
        $stringData['title']     = $title;
        $stringData['body']      = $body;

        $sent = 0;
        $failed = 0;
        $errors = [];

        foreach ($tokens as $token) {
            $payload = [
                'message' => [
                    'token'        => $token,
                    'notification' => [
                        'title' => $title,
                        'body'  => $body,
                    ],
                    'webpush' => [
                        'notification' => [
                            'title' => $title,
                            'body'  => $body,
                            'icon'  => $iconUrl,
                        ],
                        'fcm_options' => [
                            'link' => $resolvedClickUrl,
                        ],
                    ],
                    'data' => $stringData,
                ],
            ];

            try {
                $res = Http::withToken($accessToken)
                    ->timeout(12)
                    ->post($endpoint, $payload);

                if ($res->successful()) {
                    $sent++;
                    FcmToken::where('token_hash', hash('sha256', $token))
                        ->update(['last_used_at' => now()]);
                } else {
                    $failed++;
                    $errBody = $res->json();
                    $errCode = strtoupper((string) (
                        $errBody['error']['details'][0]['errorCode']
                        ?? $errBody['error']['status']
                        ?? 'HTTP_' . $res->status()
                    ));
                    $errMsg = (string) ($errBody['error']['message'] ?? 'FCM request failed');

                    if (in_array($errCode, ['UNREGISTERED', 'NOT_FOUND', 'INVALID_ARGUMENT'], true)) {
                        FcmToken::where('token_hash', hash('sha256', $token))
                            ->update(['is_active' => false]);
                    }

                    if (count($errors) < 3) {
                        $errors[] = "{$errCode}: {$errMsg}";
                    }
                }
            } catch (\Throwable $e) {
                $failed++;
                if (count($errors) < 3) {
                    $errors[] = $e->getMessage();
                }
            }
        }

        return [
            'success' => $sent > 0,
            'total'   => $total,
            'sent'    => $sent,
            'failed'  => $failed,
            'error'   => !empty($errors) ? implode(' | ', $errors) : null,
        ];
    }

    private static function normalizeClickUrl(?string $clickUrl): string
    {
        $base = rtrim((string) config('app.url', 'http://localhost'), '/');
        $raw = trim((string) $clickUrl);
        if ($raw === '') {
            return $base . '/';
        }
        if (preg_match('/^https?:\/\//i', $raw)) {
            return $raw;
        }
        return $base . '/' . ltrim($raw, '/');
    }

    private static function resolveStatus(array $result): string
    {
        if ($result['total'] === 0 || ($result['sent'] === 0 && $result['failed'] > 0)) {
            return 'failed';
        }
        if ($result['failed'] > 0 && $result['sent'] > 0) {
            return 'partial';
        }
        return 'sent';
    }

    private static function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
