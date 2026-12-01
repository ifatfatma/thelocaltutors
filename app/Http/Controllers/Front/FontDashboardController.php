<?php

namespace App\Http\Controllers\Front;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Http\Requests\ChangePasswordRequest;
use Illuminate\Support\Facades\Hash;
use App\Models\SinglePage;
use Inertia\Inertia;

use Auth;
use App\Models\User;

class FontDashboardController extends Controller
{

    public function logout(Request $request){
        $flags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($request->user());
        $isAdmin = $flags['is_admin'];

        Auth::guard('web')->logout();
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
            return Inertia::location($targetRoute)->withHeaders($noCacheHeaders);
        }

        return redirect($targetRoute)->withHeaders($noCacheHeaders);
    }
    public function __construct()
    {
        $this->middleware('auth');
    }


    public function index(){
        $user = Auth::user();
        $flags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($user);
        if ($flags['is_admin']) {
            return redirect()->route('home');
        }
        $pageData = SinglePage::where('id',5)->first();
        // Subscription summary is strictly Teacher/Tutor-only (never exposed to Students or Institutions)
        $subscriptionSummary = $flags['is_teacher']
            ? \App\Services\TeacherSubscriptionService::getTeacherPlanSummary($user)
            : null;

        // Document verification summary is strictly Teacher/Tutor-only
        $teacherVerification = $flags['is_teacher']
            ? \App\Services\TeacherVerificationService::getTeacherVerificationSummary($user)
            : null;

        // Unlocked tutors list is strictly Student-only
        $studentUnlocks = $flags['is_student']
            ? \App\Services\StudentUnlockService::getStudentUnlocksList($user)
            : [];

        return Inertia::render('Dashboard/Index', compact('pageData', 'subscriptionSummary', 'teacherVerification', 'studentUnlocks'));
    }

 
    //change password
    public function ChangePasswordPost(ChangePasswordRequest $request){

        $currentPasswordStatus = Hash::check($request->current_password, auth()->user()->password);
        if($currentPasswordStatus){
            User::findOrFail(Auth::user()->id)->update([
                'password' => Hash::make($request->new_password),
            ]);

            return response()->json(['message' => 'Current password has been updated successfully']);

        }else{

            return response()->json(['message' => 'Invalid current password'],422);
        }
    }
}
