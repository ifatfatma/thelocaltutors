<?php

namespace App\Http\Controllers;

use App\Models\FcmToken;
use App\Models\PushNotification;
use App\Models\User;
use App\Services\FirebasePushService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;

class PushNotificationController extends Controller
{
    /**
     * Serve the Firebase Cloud Messaging Service Worker dynamically hydrated with .env config.
     * Route: GET /firebase-messaging-sw.js
     */
    public function serviceWorker()
    {
        $cfg = FirebasePushService::getPublicWebConfig();
        $firebaseConfigJson = json_encode([
            'apiKey'            => $cfg['apiKey'],
            'authDomain'        => $cfg['authDomain'],
            'projectId'         => $cfg['projectId'],
            'storageBucket'     => $cfg['storageBucket'],
            'messagingSenderId' => $cfg['messagingSenderId'],
            'appId'             => $cfg['appId'],
        ], JSON_UNESCAPED_SLASHES);

        $defaultIcon = rtrim((string) config('app.url', ''), '/') . '/front/img/core-img/logo.png';
        $appName = addslashes((string) config('app.name', 'The Local Tutors'));

        $script = <<<JS
/* Firebase Cloud Messaging Service Worker — auto-generated from Laravel config */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const firebaseConfig = {$firebaseConfigJson};

if (firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId && firebaseConfig.appId) {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }

    const messaging = firebase.messaging();

    messaging.onBackgroundMessage(function (payload) {
        const notification = payload.notification || {};
        const data = payload.data || {};
        const title = notification.title || data.title || '{$appName}';
        const options = {
            body: notification.body || data.body || '',
            icon: notification.icon || '{$defaultIcon}',
            badge: '{$defaultIcon}',
            data: {
                click_url: data.click_url || (payload.fcmOptions && payload.fcmOptions.link) || '/',
            },
        };

        return self.registration.showNotification(title, options);
    });
}

self.addEventListener('notificationclick', function (event) {
    event.notification.close();
    const targetUrl = (event.notification && event.notification.data && event.notification.data.click_url) || '/';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url === targetUrl && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
JS;

        return response($script, 200, [
            'Content-Type'           => 'application/javascript; charset=utf-8',
            'Service-Worker-Allowed' => '/',
            'Cache-Control'          => 'no-store, no-cache, must-revalidate, max-age=0',
        ]);
    }

    /**
     * Save or refresh a browser's FCM device token.
     */
    public function storeToken(Request $request)
    {
        $validated = $request->validate([
            'token'       => 'required|string|min:20|max:512',
            'device_type' => 'nullable|string|in:web,android,ios',
            'browser'     => 'nullable|string|max:120',
        ]);

        if (!Schema::hasTable('fcm_tokens')) {
            return response()->json(['success' => false, 'message' => 'Push notifications table not ready.'], 503);
        }

        $token = trim($validated['token']);
        $hash = hash('sha256', $token);
        $userId = Auth::id();
        $browser = trim((string) ($validated['browser'] ?? '')) ?: Str::limit((string) $request->userAgent(), 120, '');

        $existing = FcmToken::where('token_hash', $hash)->first();
        if ($existing) {
            $existing->token        = $token;
            $existing->device_type  = $validated['device_type'] ?? $existing->device_type ?? 'web';
            $existing->browser      = $browser;
            $existing->is_active    = true;
            $existing->last_used_at = now();
            if ($userId) {
                $existing->user_id = $userId;
            }
            $existing->save();
        } else {
            FcmToken::create([
                'user_id'      => $userId,
                'token'        => $token,
                'token_hash'   => $hash,
                'device_type'  => $validated['device_type'] ?? 'web',
                'browser'      => $browser,
                'is_active'    => true,
                'last_used_at' => now(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Push notifications enabled on this device.',
        ]);
    }

    /**
     * Deactivate a browser's FCM device token.
     */
    public function removeToken(Request $request)
    {
        $validated = $request->validate([
            'token' => 'required|string|min:10|max:512',
        ]);

        if (Schema::hasTable('fcm_tokens')) {
            FcmToken::where('token_hash', hash('sha256', trim($validated['token'])))
                ->update(['is_active' => false]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Push notifications disabled on this device.',
        ]);
    }

    /**
     * Admin Push Notifications Center.
     */
    public function adminIndex()
    {
        $configStatus = FirebasePushService::getConfigStatus();

        $stats = [
            'total_active' => 0,
            'students'     => 0,
            'teachers'     => 0,
            'institutions' => 0,
            'guests'       => 0,
            'my_devices'   => 0,
        ];

        $history = [];
        $subscribedUsers = [];

        if (Schema::hasTable('fcm_tokens')) {
            $stats['total_active'] = FcmToken::where('is_active', true)->count();
            $stats['guests'] = FcmToken::where('is_active', true)->whereNull('user_id')->count();
            $stats['my_devices'] = FcmToken::where('is_active', true)->where('user_id', Auth::id())->count();

            $stats['students'] = FcmToken::where('is_active', true)
                ->whereHas('user', fn ($q) => $q->where('type', 'student'))
                ->count();
            $stats['teachers'] = FcmToken::where('is_active', true)
                ->whereHas('user', fn ($q) => $q->where('type', 'teacher'))
                ->count();
            $stats['institutions'] = FcmToken::where('is_active', true)
                ->whereHas('user', fn ($q) => $q->whereIn('type', ['coaching_institute', 'school', 'college', 'university']))
                ->count();

            $subscribedUserIds = FcmToken::where('is_active', true)
                ->whereNotNull('user_id')
                ->distinct()
                ->pluck('user_id');

            $subscribedUsers = User::whereIn('id', $subscribedUserIds)
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'type'])
                ->map(fn ($u) => [
                    'id'    => $u->id,
                    'name'  => $u->name ?: $u->email,
                    'email' => $u->email,
                    'type'  => $u->type ?: 'user',
                ])
                ->values()
                ->all();
        }

        if (Schema::hasTable('push_notifications')) {
            $history = PushNotification::with(['sender:id,name', 'targetUser:id,name,email'])
                ->latest()
                ->limit(50)
                ->get()
                ->map(fn ($item) => [
                    'id'              => $item->id,
                    'title'           => $item->title,
                    'body'            => $item->body,
                    'click_url'       => $item->click_url,
                    'target_audience' => $item->target_audience,
                    'target_user'     => $item->targetUser ? ($item->targetUser->name . ' (' . $item->targetUser->email . ')') : null,
                    'sent_by'         => $item->sender?->name ?? 'System',
                    'total_tokens'    => $item->total_tokens,
                    'sent_count'      => $item->sent_count,
                    'failed_count'    => $item->failed_count,
                    'status'          => $item->status,
                    'error_summary'   => $item->error_summary,
                    'created_at'      => $item->created_at?->format('d M Y, h:i A'),
                ])
                ->values()
                ->all();
        }

        return Inertia::render('Admin/PushNotifications/Index', [
            'configStatus'    => $configStatus,
            'stats'           => $stats,
            'subscribedUsers' => $subscribedUsers,
            'history'         => $history,
        ]);
    }

    /**
     * Send a push notification from the Admin Panel.
     */
    public function adminSend(Request $request)
    {
        $validated = $request->validate([
            'target_audience' => 'required|string|in:all,students,teachers,institutions,user',
            'target_user_id'  => 'nullable|integer|exists:users,id|required_if:target_audience,user',
            'title'           => 'required|string|max:150',
            'body'            => 'required|string|max:500',
            'click_url'       => 'nullable|string|max:500',
        ]);

        $record = FirebasePushService::sendToAudience(
            $validated['target_audience'],
            trim($validated['title']),
            trim($validated['body']),
            $validated['click_url'] ? trim($validated['click_url']) : '/',
            !empty($validated['target_user_id']) ? (int) $validated['target_user_id'] : null,
            Auth::id()
        );

        if ($record->sent_count > 0) {
            return redirect()
                ->route('admin.push_notifications.index')
                ->with('success', "Push notification delivered to {$record->sent_count} of {$record->total_tokens} device(s).");
        }

        return redirect()
            ->route('admin.push_notifications.index')
            ->with('error', $record->error_summary ?: 'Push notification could not be delivered.');
    }

    /**
     * Send a test push notification to the currently signed-in admin's devices.
     */
    public function adminSendTest()
    {
        $user = Auth::user();
        $result = FirebasePushService::sendToUser(
            (int) $user->id,
            'Test Push Notification — ' . config('app.name', 'The Local Tutors'),
            'Firebase Cloud Messaging (HTTP v1) is connected and working on your browser!',
            '/admin/push-notifications',
            ['type' => 'admin_test'],
            (int) $user->id,
            true
        );

        if ($result['sent'] > 0) {
            return redirect()
                ->route('admin.push_notifications.index')
                ->with('success', "Test notification sent to {$result['sent']} of your active device(s)!");
        }

        return redirect()
            ->route('admin.push_notifications.index')
            ->with('error', $result['error'] ?: 'No active devices registered for your admin account yet. Click "Enable Notifications" first.');
    }
}
