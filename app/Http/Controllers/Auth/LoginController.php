<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Foundation\Auth\AuthenticatesUsers;
use Illuminate\Http\Request;

class LoginController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Login Controller
    |--------------------------------------------------------------------------
    |
    | This controller handles authenticating users for the application and
    | redirecting them to your home screen. The controller uses a trait
    | to conveniently provide its functionality to your applications.
    |
    */

    use AuthenticatesUsers;

    /**
     * Where to redirect users after login.
     *
     * @var string
     */
    protected $redirectTo = '/admin/home';

    /**
     * Create a new controller instance.
     *
     * @return void
     */
    public function showLoginForm()
    {
        return \Inertia\Inertia::render('Auth/Login', [
            'isAdminLogin' => request()->is('admin/login'),
        ]);
    }

    public function __construct()
    {
        $this->middleware('guest')->except('logout');
        $this->middleware('auth')->only('logout');
    }

    public function logout(Request $request)
    {
        $flags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($request->user());
        $isAdmin = $flags['is_admin'] || $request->is('admin/logout');

        $this->guard()->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $targetRoute = $isAdmin ? route('admin.login') : route('front.login');
        $request->session()->flash('success', 'You have been logged out successfully.');

        $noCacheHeaders = [
            'Cache-Control' => 'no-cache, no-store, max-age=0, must-revalidate',
            'Pragma'        => 'no-cache',
            'Expires'       => 'Sat, 01 Jan 2000 00:00:00 GMT',
        ];

        if ($request->header('X-Inertia')) {
            return \Inertia\Inertia::location($targetRoute)->withHeaders($noCacheHeaders);
        }

        return redirect($targetRoute)->withHeaders($noCacheHeaders);
    }
}
