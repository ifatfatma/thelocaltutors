<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class PreventBackHistory
{
    /**
     * Apply strict no-cache headers so browsers (including Chrome bfcache)
     * cannot display stale authenticated pages when pressing the Back button.
     *
     * Usage:
     *  - 'prevent.back'         -> always applies no-cache headers (for auth/admin route groups)
     *  - 'prevent.back:if_auth' -> applies no-cache headers whenever a user is authenticated
     *                              (prevents bfcache on public pages showing the logged-in header)
     */
    public function handle(Request $request, Closure $next, ?string $mode = null): Response
    {
        $wasAuthenticated = Auth::check();
        $response = $next($request);

        if ($mode === 'if_auth' && !$wasAuthenticated && !Auth::check()) {
            return $response;
        }

        return self::applyHeaders($response);
    }

    public static function applyHeaders(Response $response): Response
    {
        $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', 'Sat, 01 Jan 2000 00:00:00 GMT');

        return $response;
    }
}
