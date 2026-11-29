<?php

namespace App\Http\Controllers\Front;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\CustomData;
use App\Models\Institution;
use App\Models\StudentProfile;
use App\Models\Teacher;
use App\Models\User;
use App\Services\InstitutionService;
use Auth;
use Intervention\Image\Laravel\Facades\Image;
use File;
use Str;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Session;
use App\Services\OtpService;

class FrontUserController extends Controller
{
    /**
     * Load the institution record for an institution-role user, auto-initializing
     * a draft University row if the user is a University user without one yet.
     */
    private function resolveInstitutionForUser(User $user, bool $autoCreateUniversity = false): ?Institution
    {
        $institution = Institution::where('user_id', $user->id)
            ->with(['programs', 'galleries'])
            ->first();

        if ($institution) {
            return $institution;
        }

        $rawType = strtolower(trim((string)($user->type ?? '')));
        if ($autoCreateUniversity && $rawType === 'university') {
            $name = trim((string)$user->name) ?: 'My University';
            $baseSlug = Str::slug($name) ?: 'university';
            $slug = $baseSlug . '-' . $user->id;
            $counter = 1;
            while (Institution::withTrashed()->where('slug', $slug)->exists()) {
                $slug = $baseSlug . '-' . $user->id . '-' . $counter++;
            }

            $institution = Institution::create([
                'user_id'             => $user->id,
                'institution_type'    => 'university',
                'name'                => $name,
                'slug'                => $slug,
                'email'               => $user->email ?: null,
                'phone'               => $user->mobile ?: null,
                'verification_status' => 'pending',
                'is_active'           => true,
            ]);
            $institution->load(['programs', 'galleries']);
            return $institution;
        }

        return null;
    }

    //edit profile for user
    public function editprofile(){
        
        $userdetails = User::where('id',Auth::user()->id)->first();
        $roleFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($userdetails);
        $isTeacher = $roleFlags['is_teacher'];
        $isStudent = $roleFlags['is_student'];
        $isInstitution = $roleFlags['is_institution'];
        $teacherdetails = $isTeacher ? Teacher::where('user_id', Auth::user()->id)->first() : null;
        $studentprofile = $isStudent ? StudentProfile::where('user_id', Auth::user()->id)->first() : null;
        $institutiondetails = $isInstitution ? $this->resolveInstitutionForUser($userdetails, true) : null;
        $institutionType = $institutiondetails?->institution_type
            ?? ($isInstitution && array_key_exists(strtolower((string)$userdetails->type), Institution::TYPES)
                ? strtolower((string)$userdetails->type)
                : null);
        $addressIncomplete = \App\Http\Middleware\EnsureAddressIsComplete::requiresAddressCompletion($userdetails);
        $resolvedAddress = \App\Http\Middleware\EnsureAddressIsComplete::resolveAddressFields($userdetails);
        $states = CustomData::where('key_name','state')->where('parent_id',0)->orderBy('name','asc')->get();
        $boards = CustomData::where('key_name','board')->orderBy('name','asc')->get();
        $subjects = CustomData::where('key_name','subject')->orderBy('name','asc')->get();
        $qualifications = CustomData::where('key_name','qualification')->orderBy('name','asc')->get();
        $modes = CustomData::where('key_name','teachmode')->orderBy('name','asc')->get();
        $days = CustomData::where('key_name','days')->orderBy('name','asc')->get();

        return Inertia::render('Dashboard/EditProfile', compact(
            'userdetails','teacherdetails','studentprofile','institutiondetails','institutionType','addressIncomplete','resolvedAddress','states','boards','subjects','qualifications','modes','days'
        ));
    }

    /**
     * Send 6-digit OTP to verify a new Email or Mobile change on Edit Profile.
     */
    public function sendProfileChangeOtp(Request $request)
    {
        $request->validate([
            'type'  => 'required|in:email,mobile',
            'value' => 'required|string|max:192',
        ]);

        $user = User::findOrFail(Auth::id());
        $type = $request->type;
        $value = $type === 'email' ? strtolower(trim($request->value)) : trim($request->value);

        if ($type === 'email') {
            if (!filter_var($value, FILTER_VALIDATE_EMAIL)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Please enter a valid email address.',
                ], 422);
            }
            if ($value === strtolower(trim((string)$user->email))) {
                return response()->json([
                    'success' => false,
                    'message' => 'This is already your current email address.',
                ], 422);
            }
            if (User::where('email', $value)->where('id', '!=', $user->id)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'This email address is already used by another account.',
                ], 422);
            }

            // Send OTP to the NEW email address to prove ownership
            $result = OtpService::generateAndSendOtp($value, 'verify_email');
            return response()->json($result, $result['status'] ?? 200);
        }

        // Mobile number change
        if (!preg_match('/^[0-9]{10}$/', $value)) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter a valid 10-digit mobile number.',
            ], 422);
        }
        if ($value === trim((string)$user->mobile)) {
            return response()->json([
                'success' => false,
                'message' => 'This is already your current mobile number.',
            ], 422);
        }
        if (User::where('mobile', $value)->where('id', '!=', $user->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This mobile number is already used by another account.',
            ], 422);
        }

        // Send OTP to user's verified email via Brevo to confirm the mobile change
        $targetEmail = strtolower(trim((string)$user->email));
        if (!filter_var($targetEmail, FILTER_VALIDATE_EMAIL)) {
            return response()->json([
                'success' => false,
                'message' => 'A valid email address on your account is required to receive the verification OTP.',
            ], 422);
        }

        $result = OtpService::generateAndSendOtp($targetEmail, 'verify_mobile', $value);
        if ($result['success'] ?? false) {
            $result['message'] = 'A 6-digit OTP to confirm mobile number ' . $value . ' has been sent to your email (' . OtpService::maskEmail($targetEmail) . ').';
        }

        return response()->json($result, $result['status'] ?? 200);
    }

    /**
     * Verify 6-digit OTP for Email or Mobile change and record session approval.
     */
    public function verifyProfileChangeOtp(Request $request)
    {
        $request->validate([
            'type'  => 'required|in:email,mobile',
            'value' => 'required|string|max:192',
            'otp'   => 'required|string|size:6',
        ]);

        $user = User::findOrFail(Auth::id());
        $type = $request->type;
        $value = $type === 'email' ? strtolower(trim($request->value)) : trim($request->value);
        $otp = trim($request->otp);

        if ($type === 'email') {
            $verify = OtpService::verifyOtp($value, $otp, 'verify_email', true);
            if (!$verify['success']) {
                return response()->json($verify, 422);
            }

            Session::put('verified_profile_email', [
                'user_id'     => $user->id,
                'value'       => $value,
                'verified_at' => now()->timestamp,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'New email address verified! Click "Save Profile" to apply your changes.',
            ]);
        }

        $targetEmail = strtolower(trim((string)$user->email));
        $verify = OtpService::verifyOtp($targetEmail, $otp, 'verify_mobile', true);
        if (!$verify['success']) {
            return response()->json($verify, 422);
        }

        Session::put('verified_profile_mobile', [
            'user_id'     => $user->id,
            'value'       => $value,
            'verified_at' => now()->timestamp,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'New mobile number verified! Click "Save Profile" to apply your changes.',
        ]);
    }

    public function EditProfilePost(Request $request)
    {
        $teacherbasic = User::findOrFail(Auth::user()->id);
        $wasIncomplete = \App\Http\Middleware\EnsureAddressIsComplete::requiresAddressCompletion($teacherbasic);
        $roleFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($teacherbasic);
        $mustCompleteAddress = $roleFlags['is_student'] || $roleFlags['is_teacher'];

        if ($mustCompleteAddress) {
            $request->validate([
                'name'    => ['required', 'string', 'max:255'],
                'address' => ['required', 'string', 'min:3', 'max:255'],
                'area'    => ['required', 'string', 'min:2', 'max:191'],
                'city'    => ['required', 'string', 'min:2', 'max:120'],
                'state'   => ['required', 'string', 'min:2', 'max:120'],
                'pincode' => ['required', 'regex:/^\d{6}$/'],
            ], [
                'name.required'    => 'Please enter your full name.',
                'address.required' => 'Please enter your street / full address.',
                'area.required'    => 'Please enter your area / locality.',
                'city.required'    => 'Please select or enter your city.',
                'state.required'   => 'Please select your state.',
                'pincode.required' => 'Please enter your 6-digit PIN code.',
                'pincode.regex'    => 'Please enter a valid 6-digit Indian PIN code.',
            ]);
        }

        if (strtolower((string)$teacherbasic->type) === 'teacher') {
            $request->validate([
                'hourly_rate'     => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
                'is_flying_tutor' => ['nullable', 'boolean'],
                'preferred_areas' => ['nullable', 'string', 'max:1000'],
            ], [
                'hourly_rate.numeric' => 'Hourly tuition fee must be a valid number.',
                'hourly_rate.min'     => 'Hourly tuition fee cannot be negative.',
            ]);
        }

        if ($roleFlags['is_student']) {
            $request->validate([
                'student_gender'          => ['nullable', 'in:Male,Female,Other'],
                'date_of_birth'           => ['nullable', 'date', 'before_or_equal:today'],
                'guardian_name'           => ['nullable', 'string', 'max:191'],
                'guardian_phone'          => ['nullable', 'string', 'max:30'],
                'school_college_name'     => ['nullable', 'string', 'max:255'],
                'current_class_or_course' => ['nullable', 'string', 'max:120'],
                'board_or_university'     => ['nullable', 'string', 'max:150'],
                'learning_goal'           => ['nullable', 'string', 'max:150'],
                'preferred_mode'          => ['nullable', 'string', 'max:80'],
                'preferred_timings'       => ['nullable', 'string', 'max:120'],
                'preferred_tutor_gender'  => ['nullable', 'in:Any,Male,Female'],
                'hourly_budget'           => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
                'learning_notes'          => ['nullable', 'string', 'max:2000'],
            ], [
                'date_of_birth.before_or_equal' => 'Date of birth cannot be in the future.',
                'hourly_budget.numeric'         => 'Hourly budget must be a valid number.',
                'hourly_budget.min'             => 'Hourly budget cannot be negative.',
            ]);
        }

        $existingInstitution = $roleFlags['is_institution']
            ? $this->resolveInstitutionForUser($teacherbasic, true)
            : null;
        $isUniversity = $roleFlags['is_institution'] && (
            ($existingInstitution && $existingInstitution->institution_type === 'university')
            || strtolower(trim((string)$teacherbasic->type)) === 'university'
        );

        if ($isUniversity) {
            $request->validate([
                'name'                  => ['required', 'string', 'max:255'],
                'inst_name'             => ['required', 'string', 'max:255'],
                'inst_email'            => ['nullable', 'email', 'max:191'],
                'inst_phone'            => ['nullable', 'string', 'max:40'],
                'inst_whatsapp'         => ['nullable', 'string', 'max:40'],
                'inst_website'          => ['nullable', 'string', 'max:255'],
                'inst_established_year' => ['nullable', 'integer', 'min:1800', 'max:' . date('Y')],
                'inst_admission_status' => ['nullable', 'in:open,closed,upcoming'],
                'inst_pincode'          => ['nullable', 'regex:/^\d{6}$/'],
                'logo'                  => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
                'cover_image'           => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
                'brochure_pdf'          => ['nullable', 'mimes:pdf', 'max:10240'],
            ], [
                'inst_name.required'    => 'Please enter the University Name.',
                'inst_email.email'      => 'Please enter a valid official university email address.',
                'inst_pincode.regex'    => 'Please enter a valid 6-digit Indian PIN code.',
            ]);
        }

        $newEmail = strtolower(trim((string)($request->email ?? $teacherbasic->email)));
        $currentEmail = strtolower(trim((string)$teacherbasic->email));
        $emailChanged = ($newEmail !== $currentEmail);

        $newMobile = trim((string)($request->mobile ?? $teacherbasic->mobile));
        $currentMobile = trim((string)$teacherbasic->mobile);
        $mobileChanged = ($newMobile !== $currentMobile);

        // Enforce OTP verification if Email was changed
        if ($emailChanged) {
            if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
                return response()->json([
                    'status'  => 422,
                    'message' => 'Please enter a valid email address.',
                ], 422);
            }
            if (User::where('email', $newEmail)->where('id', '!=', $teacherbasic->id)->exists()) {
                return response()->json([
                    'status'  => 422,
                    'message' => 'This email address is already registered to another account.',
                ], 422);
            }

            $verifiedEmail = Session::get('verified_profile_email');
            $isEmailVerified = $verifiedEmail
                && ($verifiedEmail['user_id'] ?? null) === $teacherbasic->id
                && ($verifiedEmail['value'] ?? null) === $newEmail
                && (now()->timestamp - ($verifiedEmail['verified_at'] ?? 0)) <= 1800;

            if (!$isEmailVerified) {
                return response()->json([
                    'status'       => 422,
                    'requires_otp' => true,
                    'field'        => 'email',
                    'message'      => 'You changed your email address. Please verify your new email via OTP before saving.',
                ], 422);
            }
        }

        // Enforce OTP verification if Mobile was changed
        if ($mobileChanged) {
            if (!preg_match('/^[0-9]{10}$/', $newMobile)) {
                return response()->json([
                    'status'  => 422,
                    'message' => 'Please enter a valid 10-digit mobile number.',
                ], 422);
            }
            if (User::where('mobile', $newMobile)->where('id', '!=', $teacherbasic->id)->exists()) {
                return response()->json([
                    'status'  => 422,
                    'message' => 'This mobile number is already registered to another account.',
                ], 422);
            }

            $verifiedMobile = Session::get('verified_profile_mobile');
            $isMobileVerified = $verifiedMobile
                && ($verifiedMobile['user_id'] ?? null) === $teacherbasic->id
                && ($verifiedMobile['value'] ?? null) === $newMobile
                && (now()->timestamp - ($verifiedMobile['verified_at'] ?? 0)) <= 1800;

            if (!$isMobileVerified) {
                return response()->json([
                    'status'       => 422,
                    'requires_otp' => true,
                    'field'        => 'mobile',
                    'message'      => 'You changed your mobile number. Please verify your new mobile number via OTP before saving.',
                ], 422);
            }
        }

        if ($request->hasFile('image')) {
            $request->validate([
                'image' => 'image|mimes:jpeg,png,jpg,webp|max:2048',
            ]);

            $file = $request->file('image');
            $allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
            $ext = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension());
            if (!in_array($ext, $allowedExts, true)) {
                return response()->json(['status' => 422, 'message' => 'Invalid image file format.'], 422);
            }

            $imageName = time() . '-' . \Illuminate\Support\Str::random(12) . '.' . $ext;
            $destinationPath = public_path('user/');
            $destinationPathThumbnail = public_path('user/thumbnail/');

            File::ensureDirectoryExists($destinationPath);
            File::ensureDirectoryExists($destinationPathThumbnail);

            try {
                $image = Image::read($file);
                $image->save($destinationPath . $imageName);

                $image->resize(100, 100);
                $image->save($destinationPathThumbnail . $imageName);
            } catch (\Throwable $e) {
                Log::warning('Intervention image processing failed: ' . $e->getMessage());
                return response()->json(['status' => 422, 'message' => 'Uploaded file could not be processed as a valid image.'], 422);
            }

            $teacherbasic->image = $imageName;
        }

        $cleanAddress = trim((string) ($request->address ?? ''));
        $cleanArea = trim((string) ($request->area ?? ''));
        $cleanCity = trim((string) ($request->city ?? ''));
        $cleanState = trim((string) ($request->state ?? ''));
        $cleanPincode = trim((string) ($request->pincode ?? ''));

        $teacherbasic->name = trim((string) ($request->name ?? $teacherbasic->name));
        $teacherbasic->mobile = $newMobile;
        $teacherbasic->email = $newEmail;
        if ($request->has('address')) {
            $teacherbasic->address = $cleanAddress;
        }
        if ($request->has('area')) {
            $teacherbasic->area = $cleanArea;
        }
        if ($request->has('city')) {
            $teacherbasic->city = $cleanCity;
        }
        if ($request->has('state')) {
            $teacherbasic->state = $cleanState;
        }
        if ($request->has('pincode')) {
            $teacherbasic->pincode = $cleanPincode;
        }
        if ($emailChanged) {
            $teacherbasic->username = $newEmail;
            $teacherbasic->email_verified_at = now();
            Session::forget('verified_profile_email');
        }
        if ($mobileChanged) {
            Session::forget('verified_profile_mobile');
        }
        $teacherbasic->save();

        // Strictly update Teacher profile ONLY for accounts with the teacher role (never auto-promote students/admins)
        if (strtolower((string)$teacherbasic->type) === 'teacher') {
            $teacher                = Teacher::firstOrNew(['user_id' => Auth::user()->id]);
            $teacher->gender        = $request->gender ?? 'Male';
            $teacher->user_id       = Auth::user()->id;
            $teacher->description   = \App\Helpers\HtmlSanitizer::clean($request->description);
            $teacher->whatsapp      = $request->whatsapp ?? '';
            $teacher->experience    = $request->experience ?? '';
            $teacher->qualification = !empty($request->qualification) ? (is_array($request->qualification) ? implode(',', $request->qualification) : $request->qualification) : null;
            $teacher->teaching_mode = !empty($request->teaching_mode) ? (is_array($request->teaching_mode) ? implode(',', $request->teaching_mode) : $request->teaching_mode) : null;
            $teacher->board         = !empty($request->board) ? (is_array($request->board) ? implode(',', $request->board) : $request->board) : null;
            $teacher->subjects      = !empty($request->subjects) ? (is_array($request->subjects) ? implode(',', $request->subjects) : $request->subjects) : null;
            $teacher->days          = !empty($request->days) ? (is_array($request->days) ? implode(',', $request->days) : $request->days) : null;
            $teacher->timings         = $request->timings ?? '';
            $teacher->hourly_rate     = $request->filled('hourly_rate') ? round((float)$request->hourly_rate, 2) : null;
            $teacher->is_flying_tutor = filter_var($request->input('is_flying_tutor', false), FILTER_VALIDATE_BOOLEAN);
            $rawPreferredAreas        = $request->input('preferred_areas', '');
            $areaItems                = is_array($rawPreferredAreas)
                ? $rawPreferredAreas
                : explode(',', (string)$rawPreferredAreas);
            $cleanAreas               = [];
            $seenAreas                = [];
            foreach ($areaItems as $areaItem) {
                $trimmed = trim((string)$areaItem);
                if ($trimmed === '') {
                    continue;
                }
                $key = mb_strtolower($trimmed);
                if (isset($seenAreas[$key])) {
                    continue;
                }
                $seenAreas[$key] = true;
                $cleanAreas[] = $trimmed;
            }
            $teacher->preferred_areas = !empty($cleanAreas) ? implode(', ', $cleanAreas) : null;
            $teacher->street        = $request->street ? trim((string)$request->street) : $cleanArea;
            $teacher->block         = $request->block ? trim((string)$request->block) : $cleanArea;
            $teacher->post_office   = $request->post_office ?? '';
            $teacher->police_station= $request->police_station ?? '';
            $teacher->address       = $cleanAddress;
            $teacher->district      = $request->district ? trim((string)$request->district) : '';
            $teacher->city          = $cleanCity;
            $teacher->state         = $cleanState;
            $teacher->pincode       = $cleanPincode;

            // Validate & sanitize latitude (-90 to 90) and longitude (-180 to 180)
            $lat = $request->filled('latitude') ? (float)trim((string)$request->latitude) : null;
            $lng = $request->filled('longitude') ? (float)trim((string)$request->longitude) : null;

            if ($lat !== null && $lng !== null && $lat >= -90.0 && $lat <= 90.0 && $lng >= -180.0 && $lng <= 180.0) {
                $teacher->latitude = number_format($lat, 7, '.', '');
                $teacher->longitude = number_format($lng, 7, '.', '');
                Session::put('latitude', $teacher->latitude);
                Session::put('longitude', $teacher->longitude);
            } else {
                $teacher->latitude = null;
                $teacher->longitude = null;
            }

            $teacher->save();
        }

        // Strictly update Student profile ONLY for accounts with the student role
        if ($roleFlags['is_student']) {
            $rawSubjects = $request->input('subjects_needed', '');
            $subjectItems = is_array($rawSubjects)
                ? $rawSubjects
                : explode(',', (string)$rawSubjects);
            $cleanSubjects = [];
            $seenSubjects = [];
            foreach ($subjectItems as $subItem) {
                $trimmed = trim((string)$subItem);
                if ($trimmed === '') {
                    continue;
                }
                $key = mb_strtolower($trimmed);
                if (isset($seenSubjects[$key])) {
                    continue;
                }
                $seenSubjects[$key] = true;
                $cleanSubjects[] = $trimmed;
            }

            StudentProfile::updateOrCreate(
                ['user_id' => $teacherbasic->id],
                [
                    'gender'                  => $request->filled('student_gender') ? trim((string)$request->student_gender) : null,
                    'date_of_birth'           => $request->filled('date_of_birth') ? trim((string)$request->date_of_birth) : null,
                    'guardian_name'           => $request->filled('guardian_name') ? trim((string)$request->guardian_name) : null,
                    'guardian_phone'          => $request->filled('guardian_phone') ? trim((string)$request->guardian_phone) : null,
                    'school_college_name'     => $request->filled('school_college_name') ? trim((string)$request->school_college_name) : null,
                    'current_class_or_course' => $request->filled('current_class_or_course') ? trim((string)$request->current_class_or_course) : null,
                    'board_or_university'     => $request->filled('board_or_university') ? trim((string)$request->board_or_university) : null,
                    'subjects_needed'         => !empty($cleanSubjects) ? implode(', ', $cleanSubjects) : null,
                    'learning_goal'           => $request->filled('learning_goal') ? trim((string)$request->learning_goal) : null,
                    'preferred_mode'          => $request->filled('preferred_mode') ? trim((string)$request->preferred_mode) : null,
                    'preferred_timings'       => $request->filled('preferred_timings') ? trim((string)$request->preferred_timings) : null,
                    'preferred_tutor_gender'  => $request->filled('preferred_tutor_gender') ? trim((string)$request->preferred_tutor_gender) : null,
                    'hourly_budget'           => $request->filled('hourly_budget') ? round((float)$request->hourly_budget, 2) : null,
                    'learning_notes'          => $request->filled('learning_notes') ? trim((string)$request->learning_notes) : null,
                ]
            );
        }

        // Strictly update University Institution profile ONLY for University accounts
        $savedInstitution = null;
        if ($isUniversity) {
            $institution = $existingInstitution ?? $this->resolveInstitutionForUser($teacherbasic, true);
            if ($institution) {
                $instPayload = [
                    'institution_type'  => 'university',
                    'name'              => trim((string)$request->input('inst_name', $institution->name ?: $teacherbasic->name)),
                    'tagline'           => $request->input('inst_tagline', ''),
                    'established_year'  => $request->input('inst_established_year', ''),
                    'ownership_type'    => $request->input('inst_ownership_type', ''),
                    'phone'             => $request->input('inst_phone', ''),
                    'whatsapp'          => $request->input('inst_whatsapp', ''),
                    'email'             => $request->input('inst_email', ''),
                    'website'           => $request->input('inst_website', ''),
                    'admission_status'  => $request->input('inst_admission_status', 'open'),
                    'admission_process' => $request->input('inst_admission_process', ''),
                    'fee_range'         => $request->input('inst_fee_range', ''),
                    'overview'          => $request->input('inst_overview', ''),
                    'address'           => $request->input('inst_address', ''),
                    'area'              => $request->input('inst_area', ''),
                    'city'              => $request->input('inst_city', ''),
                    'district'          => $request->input('inst_district', ''),
                    'state'             => $request->input('inst_state', ''),
                    'pincode'           => $request->input('inst_pincode', ''),
                    'latitude'          => $request->input('inst_latitude', ''),
                    'longitude'         => $request->input('inst_longitude', ''),
                    'facilities'        => $request->input('inst_facilities', '[]'),
                    'details'           => $request->input('inst_details', '{}'),
                    'programs'          => $request->input('inst_programs', '[]'),
                ];

                $instFiles = [];
                foreach (['logo', 'cover_image', 'brochure_pdf'] as $fileKey) {
                    if ($request->hasFile($fileKey)) {
                        $instFiles[$fileKey] = $request->file($fileKey);
                    }
                }

                $instRequest = Request::create('/EditProfilePost', 'POST', $instPayload, [], $instFiles);
                $savedInstitution = InstitutionService::saveInstitution($institution, $instRequest, false);
            }
        }

        $redirectUrl = ($wasIncomplete && \App\Http\Middleware\EnsureAddressIsComplete::isAddressComplete($teacherbasic))
            ? '/dashboard'
            : null;

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json([
                'status'           => 200,
                'message'          => $isUniversity
                    ? 'University profile updated successfully!'
                    : ($redirectUrl
                        ? 'Profile & full address saved! Redirecting you to your Dashboard...'
                        : 'Information Updated Successfully'),
                'image'            => $teacherbasic->image,
                'user'             => $teacherbasic,
                'institution'      => $savedInstitution,
                'address_complete' => \App\Http\Middleware\EnsureAddressIsComplete::isAddressComplete($teacherbasic),
                'redirect_url'     => $redirectUrl,
            ]);
        }

        if ($redirectUrl) {
            return redirect($redirectUrl)->with('success', 'Profile & full address saved successfully!');
        }

        return back()->with(['status' => 200, 'message' => 'Information Updated Successfully']);
    }

     public function EditUserProfilePost(Request $request){
        $edituserprofile = Auth::user();
        if (!$edituserprofile) {
            abort(401);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $edituserprofile->name = $validated['name'];
        $edituserprofile->save();
        return ["status"=>200,"message"=>"Information Updated Successfully"];
    } 

    //ajax get states
    public function getStates(){
    $data = CustomData::where('key_name','state')->where('parent_id',0)->orderBy('name','asc')->get();
    return response()->json($data);
    }
    //ajax get districts
    public function getDistricts(Request $request){ 
        $stateId = $request->state_id ?? $request->id;
        $data = CustomData::where('key_name','state')->where('parent_id', $stateId)->orderBy('name','asc')->get();
        return response()->json($data);
    }
    //ajax get cities
    public function getCities(Request $request){ 
        $districtId = $request->district_id ?? $request->id;
        Log::info('district = ' . $districtId);
        $data = CustomData::where('key_name','state')->where('parent_id', $districtId)->orderBy('name','asc')->get();
        return response()->json($data);
    }

    //ajax get user details
    public function getUsersDetails(){
        $data = auth()->user();
        return response()->json($data);
    }
}
