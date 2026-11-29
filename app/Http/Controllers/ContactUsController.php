<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\ContactUs;
use App\Models\TeacherDemo;
use App\Models\DemoShare;
use App\Models\User;

class ContactUsController extends Controller
{
    public function index(Request $request)
    {
        $message = ContactUs::orderby('id', 'desc')->paginate(15);
        $approvedDemos = TeacherDemo::with('user')->where('status', 'approved')->get();

        return Inertia::render('Admin/Messages/Index', compact('message', 'approvedDemos'));
    }

    public function view($id)
    {
        $messagesdetails = ContactUs::findOrFail($id);
        $messagesdetails->is_read = 1;
        $messagesdetails->save();

        $approvedDemos = TeacherDemo::with('user')->where('status', 'approved')->get();
        $shares = DemoShare::where('contact_id', $id)->with('teacherDemo.user')->latest()->get();

        $matchedStudent = null;
        $email = strtolower(trim((string)($messagesdetails->email ?? '')));
        $digits = preg_replace('/\D+/', '', (string)($messagesdetails->phone ?? ''));
        $phone10 = strlen($digits) >= 10 ? substr($digits, -10) : '';
        if ($email !== '' || $phone10 !== '') {
            $matchedStudent = User::with('studentProfile')
                ->where(function ($q) use ($email, $phone10, $digits) {
                    if ($email !== '') {
                        $q->where('email', $email);
                    }
                    if ($phone10 !== '') {
                        $q->orWhere('mobile', $phone10)->orWhere('mobile', $digits);
                    }
                })
                ->first();
        }

        return Inertia::render('Admin/Messages/View', compact('messagesdetails', 'approvedDemos', 'shares', 'matchedStudent'));
    }

    public function destroy($id)
    {
        $messagesdetails = ContactUs::findorfail($id);
        $messagesdetails->delete();

        return redirect()->back()->withSuccess('Record is deleted successfully.');
    }
}
