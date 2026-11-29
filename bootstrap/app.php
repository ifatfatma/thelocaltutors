<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Symfony\Component\HttpKernel\Exception\HttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->validateCsrfTokens(except: [
            'install/*',
            'contactpost',
        ]);
        $middleware->web(append: [
            \App\Http\Middleware\CheckInstalled::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
            \App\Http\Middleware\PreventBackHistory::class . ':if_auth',
        ]);
        $middleware->redirectGuestsTo(function (Request $request) {
            $isAdminArea = $request->is('admin') || $request->is('admin/*');
            if ($request->hasSession()) {
                $request->session()->flash(
                    'error',
                    $isAdminArea
                        ? 'Your admin session has expired. Please sign in again.'
                        : 'Your session has expired. Please sign in again.'
                );
            }
            return $isAdminArea ? route('admin.login') : route('front.login');
        });
        $middleware->alias([
            'role' => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission' => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
            'user_role' => \App\Http\Middleware\EnsureUserRole::class,
            'prevent.back' => \App\Http\Middleware\PreventBackHistory::class,
            'address.complete' => \App\Http\Middleware\EnsureAddressIsComplete::class,
            //'Common'=>App\Http\Controllers\Common::class,
            'guest' => App\Http\Middleware\RedirectIfAuthenticated::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $handleExpiredSession = function (Request $request) {
            $isAdminArea = $request->is('admin') || $request->is('admin/*');
            $target = $isAdminArea ? route('admin.login') : route('front.login');
            $message = $isAdminArea
                ? 'Your admin session has expired. Please sign in again.'
                : 'Your session has expired. Please sign in again.';

            if ($request->expectsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'message'  => $message,
                    'redirect' => $target,
                ], 419);
            }

            if ($request->hasSession()) {
                $request->session()->flash('error', $message);
            }

            return redirect($target);
        };

        $exceptions->render(function (TokenMismatchException $e, Request $request) use ($handleExpiredSession) {
            return $handleExpiredSession($request);
        });

        $exceptions->render(function (HttpException $e, Request $request) use ($handleExpiredSession) {
            if ($e->getStatusCode() === 419) {
                return $handleExpiredSession($request);
            }
            return null;
        });
    })->create();
