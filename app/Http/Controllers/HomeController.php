<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use App\Models\User;
use App\Models\Teacher;
use App\Models\Course;
use App\Models\Blog;
use App\Models\ContactUs;
use App\Models\TeacherReview;

class HomeController extends Controller
{
    /**
     * Create a new controller instance.
     *
     * @return void
     */
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Show the application dashboard.
     *
     * @return \Inertia\Response
     */
    public function index()
    {
        $counts = [
            'users' => User::count(),
            'teachers' => Teacher::count(),
            'courses' => Course::count(),
            'blogs' => Blog::count(),
            'messages' => ContactUs::count(),
            'reviews' => TeacherReview::count(),
        ];

        return Inertia::render('Admin/Dashboard', compact('counts'));
    }

    /**
     * Show the Change Password page for Admin / Super Admin.
     */
    public function changePassword()
    {
        return Inertia::render('Admin/ChangePassword');
    }

    /**
     * Update the authenticated Admin / Super Admin password.
     */
    public function updatePassword(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ], [
            'password.different' => 'New password must be different from your current password.',
        ]);

        $user = Auth::user();

        if (!Hash::check($request->current_password, $user->password)) {
            return back()->withErrors([
                'current_password' => 'The current password you entered is incorrect.',
            ]);
        }

        $user->password = Hash::make($request->password);
        $user->save();

        return redirect()->route('admin.change_password')
            ->with('success', 'Password updated successfully.');
    }
}
