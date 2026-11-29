<?php
namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\Middleware\RedirectIfAuthenticated as RedirectIfAuthenticatedTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class RedirectIfAuthenticated extends RedirectIfAuthenticatedTemplate
{
    public function handle(Request $request, Closure $next, string ...$guards): Response
    {
        $guards = empty($guards) ? [null] : $guards;

        foreach ($guards as $guard) {
            if (Auth::guard($guard)->check()) {
                if ($request->expectsJson() && !$request->header('X-Inertia')) {
                    return response()->json(['message' => __('Authenticated.')]);
                }
                $flags = EnsureUserRole::resolveRoleFlags(Auth::guard($guard)->user());
                return redirect($flags['is_admin'] ? route('home') : route('front.dashboard.index'));
            }
        }

        return $next($request);
    }
}