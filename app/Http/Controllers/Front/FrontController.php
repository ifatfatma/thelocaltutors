<?php

namespace App\Http\Controllers\Front;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\Facades\Cookie;
use App\Models\Course;
use App\Models\CourseCategory;
use App\Models\CourseFeedback;
use App\Models\BlogFeedback;
use App\Models\CourseFavourite;
use App\Models\ContactUs;
use App\Models\SinglePage;
use App\Models\enrollCourse;
use App\Models\CustomData;
use App\Models\TeacherReview;
use App\Models\Blog;
use App\Models\Search;
use App\Models\Faq;
use App\Models\FavouriteCourse;
use App\Models\PlatformFeedback;



use App\Http\Controllers\Common;
use Auth;

use App\Models\User;
use App\Models\Teacher;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Mail;

class FrontController extends Controller
{
    public function getTeacherDetailsAjax($id, Request $request = null){
        $user = null;
        $teacher = null;

        // 1. Priority 1: Match by User ID directly (prevents collisions between users.id and teachers.id)
        $userCandidate = User::with('teachermore')->where('id', $id)->first();
        if ($userCandidate && $userCandidate->type === 'teacher') {
            $user = $userCandidate;
            $teacher = $userCandidate->teachermore;
        }

        // 2. Priority 2: Match by Teacher table's user_id
        if (!$teacher) {
            $teacherCandidate = Teacher::with('user')->where('user_id', $id)->first();
            if ($teacherCandidate) {
                $teacher = $teacherCandidate;
                $user = $teacherCandidate->user;
            }
        }

        // 3. Priority 3: Fallback match by Teacher table's primary key `id`
        if (!$teacher) {
            $teacherCandidate = Teacher::with('user')->where('id', $id)->first();
            if ($teacherCandidate) {
                $teacher = $teacherCandidate;
                $user = $teacherCandidate->user;
            }
        }

        if (!$teacher && !$user) {
            return response()->json(['status' => 404, 'message' => 'Educator not found']);
        }

        $teacherUser = $user ?? ($teacher?->user ?? null);
        $name = $teacherUser?->name ?? ($teacher?->name ?? 'Verified Educator');
        $img = Common::profileimage(($teacher?->image ?: null) ?? ($teacherUser?->image ?? ''));
        $rawGender = trim((string) (($teacher?->gender ?: null) ?? ($teacherUser?->teachermore?->gender ?? '')));
        $gender = in_array(strtolower($rawGender), ['male', 'female', 'other'], true) ? ucfirst(strtolower($rawGender)) : '';
        $exp = ($teacher?->experience ?: null) ?? ($teacherUser?->teachermore?->experience ?? '');
        $expText = $exp ? ($exp . ' Yrs Exp') : 'Experienced';

        $city = trim((string)($teacher?->city ?? $teacherUser?->teachermore?->city ?? ''));
        $state = trim((string)($teacher?->state ?? $teacherUser?->teachermore?->state ?? ''));
        $locParts = [];
        if (!empty($city) && $city !== '0') $locParts[] = $city;
        if (!empty($state) && $state !== '0') $locParts[] = $state;
        $locParts[] = 'India';
        $locationFormatted = implode(', ', $locParts);

        $qualification = ($teacher?->qualification_name ?: null) ?? (Common::tmodeName($teacherUser?->teachermore?->qualification ?? 0) ?: '');
        $subjects = ($teacher?->subject_names ?: null) ?? (Common::getSubjects($teacherUser?->teachermore?->subjects ?? '') ?: '');
        $boards = $teacher?->board_names ?: '';
        $teachingMode = $teacher?->teaching_mode_name ?: '';
        $timings = ($teacher?->timings ?: null) ?? ($teacherUser?->teachermore?->timings ?? '');
        $hourlyRate = $teacher?->hourly_rate ?? $teacherUser?->teachermore?->hourly_rate ?? null;
        $isFlyingTutor = (bool)($teacher?->is_flying_tutor ?? $teacherUser?->teachermore?->is_flying_tutor ?? false);
        $preferredAreas = ($teacher?->preferred_areas ?: null) ?? ($teacherUser?->teachermore?->preferred_areas ?? null);
        $description = ($teacher?->description ?: null) ?? ($teacherUser?->teachermore?->description ?? '');

        // Compute real review rating & count
        $reviewUserId = $teacherUser?->id ?? ($teacher?->user_id ?? 0);
        $reviewQuery = TeacherReview::where('teacher_id', $reviewUserId);
        if (Schema::hasColumn('teacher_reviews', 'is_active')) {
            $reviewQuery->where('is_active', 1);
        }
        $avgRating = $reviewQuery->avg('teacher_rating');
        $reviewCount = $reviewQuery->count();
        $realRating = ($avgRating && $reviewCount > 0) ? round((float)$avgRating, 1) : null;

        $teacherTableId = $teacher?->id ? (int) $teacher->id : null;
        $teacherUserId = $teacherUser?->id ?? ($teacher?->user_id ?? $user?->id);
        $unlockInfo = \App\Services\StudentUnlockService::getUnlockStatusForViewer(
            Auth::user(),
            $teacherTableId,
            $teacherUserId ? (int) $teacherUserId : null
        );
        $isUnlocked = (bool) $unlockInfo['is_unlocked'];

        $rawLat = ($teacher?->latitude ?: null) ?? ($teacherUser?->teachermore?->latitude ?? null);
        $rawLng = ($teacher?->longitude ?: null) ?? ($teacherUser?->teachermore?->longitude ?? null);
        $hasCoordinates = !empty($rawLat) && !empty($rawLng);

        $fullAddressParts = array_filter([
            $teacher?->address ?? null,
            $teacher?->street ?? null,
            $teacher?->block ?? null,
            $city ?: null,
            $state ?: null,
            $teacher?->pincode ?? null,
        ], fn ($v) => !empty(trim((string) $v)) && trim((string) $v) !== '0');
        $fullAddress = !empty($fullAddressParts) ? implode(', ', array_unique($fullAddressParts)) : null;

        $teacherData = [
            'id' => $teacher?->id ?? $user?->id,
            'teacher_id' => $teacherTableId,
            'user_id' => $teacherUserId,
            'name' => $name,
            'image' => $img,
            'gender' => $gender,
            'experience' => $exp,
            'exp_text' => $expText,
            'city' => $city,
            'state' => $state,
            'country' => 'India',
            'location_formatted' => $locationFormatted,
            'qualification' => $qualification,
            'qualification_name' => $qualification,
            'specialization' => ($teacher?->specialization ?: null) ?? ($teacherUser?->teachermore?->specialization ?? null),
            'teaching_credentials' => ($teacher?->teaching_credentials ?: null) ?? ($teacherUser?->teachermore?->teaching_credentials ?? null),
            'is_document_verified' => isset(\App\Services\TeacherVerificationService::getApprovedVerifiedUserIds([(int) $teacherUserId])[(int) $teacherUserId]),
            'subjects' => $subjects,
            'subject_names' => $subjects,
            'boards' => $boards,
            'board_names' => $boards,
            'teaching_mode' => $teachingMode,
            'teaching_mode_name' => $teachingMode,
            'timings' => $timings,
            'hourly_rate' => $hourlyRate !== null ? (float)$hourlyRate : null,
            'is_flying_tutor' => $isFlyingTutor,
            'preferred_areas' => $preferredAreas,
            'description' => $description,
            'rating' => $realRating,
            'review_count' => $reviewCount,
            // Contact & Live Location fields: STRICTLY masked unless unlocked/approved/admin/owner
            'is_unlocked' => $isUnlocked,
            'contact_unlocked' => $isUnlocked,
            'unlock_status' => $unlockInfo['status'],
            'unlock_request' => $unlockInfo['unlock_request'],
            'has_coordinates' => $hasCoordinates,
            'mobile' => $isUnlocked ? ($teacherUser?->mobile ?: ($teacher?->mobile ?: null)) : null,
            'whatsapp' => $isUnlocked ? ($teacher?->whatsapp ?: ($teacherUser?->mobile ?: null)) : null,
            'email' => $isUnlocked ? ($teacherUser?->email ?: ($teacher?->email ?: null)) : null,
            'full_address' => $isUnlocked ? $fullAddress : null,
            'latitude' => $isUnlocked ? $rawLat : null,
            'longitude' => $isUnlocked ? $rawLng : null,
            'upi_config' => !$isUnlocked ? \App\Services\StudentUnlockService::getUpiConfig() : null,
        ];

        return response()->json([
            'status' => 200,
            'teacher' => $teacherData,
            'message' => 'OK',
        ]);
    }

    public function getTeamTeacherDetailsAjax($id){ 
        return $this->getTeacherDetailsAjax($id);
    }

    /**
     * Strictly mask sensitive contact details, street address, and exact GPS coordinates
     * on Teacher Eloquent collections passed to public Inertia pages (/, /team) unless
     * the current viewer is Admin, the owning Teacher, or a Student with an approved ₹9 unlock.
     */
    private function sanitizePublicTeacherModels($teachers)
    {
        $viewer = Auth::user();
        $viewerFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($viewer);
        $approvedTeacherMap = \App\Services\StudentUnlockService::getApprovedTeacherIdMap($viewer);

        return $teachers->map(function ($teacher) use ($viewer, $viewerFlags, $approvedTeacherMap) {
            $tId = $teacher->id ? (int) $teacher->id : null;
            $ownerUserId = (int) ($teacher->user_id ?? 0);
            $isOwnerOrAdmin = $viewerFlags['is_admin']
                || (!$viewerFlags['is_student'] && $viewer && $ownerUserId > 0 && (int) $viewer->id === $ownerUserId);
            $isApprovedStudent = $viewerFlags['is_student'] && $tId !== null && isset($approvedTeacherMap[$tId]);
            $isUnlocked = $isOwnerOrAdmin || $isApprovedStudent;

            $teacher->is_unlocked = $isUnlocked;
            $teacher->contact_unlocked = $isUnlocked;

            if (!$isUnlocked) {
                $teacher->whatsapp = null;
                $teacher->address = null;
                $teacher->street = null;
                $teacher->block = null;
                $teacher->post_office = null;
                $teacher->police_station = null;
                $teacher->pincode = null;
                $teacher->latitude = null;
                $teacher->longitude = null;

                if ($teacher->relationLoaded('user') && $teacher->user) {
                    $teacher->user->makeHidden(['email', 'mobile', 'username', 'address', 'area', 'pincode', 'google_id']);
                }
            }

            return $teacher;
        })->values();
    }

        //get course video link
        public function getCourseVideoAjax($courseid){
            $tchtxt='';
            $course_details = Course::with('teacher','faq','feedback')->where('id',$courseid)->first();

            if(!empty($course_details->id) && !empty($course_details->youtube_url)){
                $tchtxt .= '<iframe src="' . e($course_details->youtube_url) . '"></iframe>';
            }
            return ['status'=>200,'message'=>$tchtxt];
            }


        public function postTeacherReviews(Request $request){
            if(empty($request->id)){
                return ['status'=>400,'message'=>'Invalid request'];
            }
            if(empty($request->teacher_rating)){
                return ['status'=>400,'message'=>'Please choose the rating'];
            }
            if(empty($request->teacher_review)){
                return ['status'=>400,'message'=>'Please write your feedback'];
            }
            if(empty(Auth::user()->id)){
                return ['status'=>400,'message'=>'Please login to access this'];
            }

            // Strictly disable self-reviews: only other users can review another user
            $currentUserId = Auth::id();
            
            // Resolve the target educator's User ID
            $targetTeacher = Teacher::where('id', $request->id)->orWhere('user_id', $request->id)->first();
            $targetUserId = null;
            if ($targetTeacher && !empty($targetTeacher->user_id)) {
                $targetUserId = (int)$targetTeacher->user_id;
            } else {
                $targetUser = User::find($request->id);
                $targetUserId = $targetUser ? (int)$targetUser->id : (int)$request->id;
            }

            // Check if user is attempting to review themselves
            if ($currentUserId === $targetUserId) {
                return ['status' => 400, 'message' => 'Self-reviews are disabled. You cannot review your own educator profile.'];
            }

            $review = TeacherReview::where('student_id', $currentUserId)->where('teacher_id', $targetUserId)->first();
            if(empty($review->id)){
                $reviewx = new TeacherReview;
                $reviewx->student_id = $currentUserId; 
                $reviewx->teacher_id = $targetUserId;
                $reviewx->teacher_rating = $request->teacher_rating??0;
                $reviewx->teacher_review = $request->teacher_review??'';
                if (Schema::hasColumn('teacher_reviews', 'is_active')) {
                    $reviewx->is_active = 0; // Requires administrator approval before public display
                }
                $reviewx->save();
                return ['status'=>200,'message'=>'Thank you! Your review has been submitted and will be displayed once approved by the administrator.'];
            }else{
                return ['status'=>400,'message'=>'You have already submitted a review for this educator.'];    
            }
        }
        public function index(Request $request){
            try {
                $pageData = SinglePage::where('id',5)->first();
                $popularCategories = Common::homecoursecategory();
                $courses = Course::with('category')->where('is_active',1)->latest('id')->take(6)->get();
                $blogs = Common::blogs();
                $teachers = $this->sanitizePublicTeacherModels(Common::teachers());
                $testimonialsQuery = TeacherReview::with([
                    'student:id,name,image',
                    'teacher:id,user_id,city,state',
                    'teacher.user:id,name,image',
                ]);
                if (Schema::hasColumn('teacher_reviews', 'is_active')) {
                    $testimonialsQuery->where('is_active', 1);
                }
                $testimonials = $testimonialsQuery->latest('id')->take(6)->get();
                $stats = [
                    'courses' => Common::coursecount(),
                    'teachers' => Common::teacherscount(),
                    'students' => User::where('type','student')->count(),
                ];
                $states = CustomData::where('key_name','state')->where('parent_id',0)->orderBy('name','asc')->get();
                $subjects = CustomData::where('key_name','subject')->orderBy('name','asc')->get();
                $boards = CustomData::where('key_name','board')->orderBy('name','asc')->get();

                $userLat = $request->latitude ?? $request->lat ?? $request->user_lat ?? Session::get('latitude') ?? Cookie::get('user_lat');
                $userLng = $request->longitude ?? $request->lng ?? $request->user_lng ?? Session::get('longitude') ?? Cookie::get('user_lng');

                // If user is authenticated, check their profile coordinates
                if ((empty($userLat) || empty($userLng)) && Auth::check()) {
                    $teacherProfile = Teacher::where('user_id', Auth::id())->first();
                    if ($teacherProfile && !empty($teacherProfile->latitude) && !empty($teacherProfile->longitude)) {
                        $userLat = $teacherProfile->latitude;
                        $userLng = $teacherProfile->longitude;
                    }
                }

                $showcaseData = $this->getShowcaseTeachersData($userLat, $userLng);
                $showcaseTeachers = $showcaseData['teachers'];
                $showcaseNearbyTeachers = $showcaseData['nearby_teachers'];
                $isShowcaseNearby = $showcaseData['is_nearby'];
                $userAreaName = $showcaseData['user_area'] ?? '';
                $showcaseCounts = [
                    'all' => $showcaseData['all_count'],
                    'near_me' => $showcaseData['nearby_count'],
                ];

                // Pass subscription summary strictly for logged-in Teacher accounts (null for Guests, Students, Institutions, Admins)
                $subscriptionSummary = null;
                if (Auth::check()) {
                    $roleFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags(Auth::user());
                    if ($roleFlags['is_teacher']) {
                        $subscriptionSummary = \App\Services\TeacherSubscriptionService::getTeacherPlanSummary(Auth::user());
                    }
                }
            } catch (\Throwable $e) {
                if (!file_exists(storage_path('installed'))) {
                    return redirect()->route('install.index');
                }
                throw $e;
            }

            return Inertia::render('Front/Home', compact(
                'pageData', 'popularCategories', 'courses', 'blogs', 'teachers', 'testimonials', 'stats', 'states', 'subjects', 'boards',
                'showcaseTeachers', 'showcaseNearbyTeachers', 'isShowcaseNearby', 'userAreaName', 'showcaseCounts', 'subscriptionSummary'
            ));
        }

        public function getNearbyShowcaseTeachersAjax(Request $request)
        {
            $lat = $request->lat ?? $request->latitude ?? Session::get('latitude') ?? Cookie::get('user_lat');
            $lng = $request->lng ?? $request->longitude ?? Session::get('longitude') ?? Cookie::get('user_lng');

            if (!empty($lat) && !empty($lng)) {
                Session::put('latitude', (string)$lat);
                Session::put('longitude', (string)$lng);
                Cookie::queue('user_lat', (string)$lat, 43200);
                Cookie::queue('user_lng', (string)$lng, 43200);
            }

            $data = $this->getShowcaseTeachersData($lat, $lng);
            return response()->json([
                'status' => 200,
                'is_nearby' => $data['is_nearby'],
                'teachers' => $data['teachers'],
                'nearby_teachers' => $data['nearby_teachers'],
                'all_count' => $data['all_count'],
                'nearby_count' => $data['nearby_count'],
                'count' => count($data['teachers']),
                'user_lat' => $data['user_lat'],
                'user_lng' => $data['user_lng'],
                'user_area' => $data['user_area'] ?? '',
            ]);
        }

        public function getShowcaseTeachersData($userLat = null, $userLng = null, $radius = null)
        {
            $isNearby = false;
            $userArea = '';

            // 1. Resolve coordinates if missing
            if (empty($userLat) || empty($userLng) || !is_numeric($userLat) || !is_numeric($userLng)) {
                $userLat = Session::get('latitude') ?? Cookie::get('user_lat');
                $userLng = Session::get('longitude') ?? Cookie::get('user_lng');
            }

            // 2. Check logged-in user profile
            if ((empty($userLat) || empty($userLng)) && Auth::check()) {
                $teacherProfile = Teacher::where('user_id', Auth::id())->first();
                if ($teacherProfile && !empty($teacherProfile->latitude) && !empty($teacherProfile->longitude)) {
                    $userLat = $teacherProfile->latitude;
                    $userLng = $teacherProfile->longitude;
                    $userArea = $teacherProfile->address ?: '';
                }
            }

            // 3. Fallback to public IP geolocation if available
            if (empty($userLat) || empty($userLng)) {
                $ip = request()->ip();
                if ($ip && $ip !== '127.0.0.1' && $ip !== '::1' && !str_starts_with($ip, '192.168.') && !str_starts_with($ip, '10.')) {
                    try {
                        $ctx = stream_context_create(['http' => ['timeout' => 1.5]]);
                        $geoJson = @file_get_contents("http://ip-api.com/json/{$ip}?fields=status,city,regionName,lat,lon", false, $ctx);
                        if ($geoJson) {
                            $geo = json_decode($geoJson, true);
                            if (!empty($geo['status']) && $geo['status'] === 'success' && !empty($geo['lat']) && !empty($geo['lon'])) {
                                $userLat = $geo['lat'];
                                $userLng = $geo['lon'];
                                $userArea = $geo['city'] ?? $geo['regionName'] ?? '';
                            }
                        }
                    } catch (\Throwable $e) {}
                }
            }

            // 4. Default regional coordinates: Garden Reach, Kolkata (22.531200, 88.301500)
            // Ensures visitors always see regional proximity sorted tutors immediately
            if (empty($userLat) || empty($userLng)) {
                $userLat = 22.531200;
                $userLng = 88.301500;
                $userArea = 'Garden Reach, Kolkata';
            }

            $haversine = "( 6371 * acos(
                least(1.0, greatest(-1.0,
                    cos( radians(?) ) *
                    cos( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) ) *
                    cos( radians( CAST(teachers.longitude AS DECIMAL(10,6)) ) - radians(?) ) +
                    sin( radians(?) ) *
                    sin( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) )
                ))
            ) )";

            $premiumExpr = \App\Services\TeacherSubscriptionService::premiumPriorityExpression('users.id');

            $allTeachersCollection = User::select(
                'users.id as user_id',
                'users.name',
                'users.email',
                'users.mobile',
                'users.image',
                'teachers.id as id',
                'teachers.qualification',
                'teachers.specialization',
                'teachers.teaching_credentials',
                'teachers.gender',
                'teachers.description',
                'teachers.state',
                'teachers.district',
                'teachers.city',
                'teachers.board',
                'teachers.subjects',
                'teachers.experience',
                'teachers.timings',
                'teachers.hourly_rate',
                'teachers.is_flying_tutor',
                'teachers.preferred_areas',
                'teachers.teaching_mode',
                'teachers.address',
                'teachers.latitude',
                'teachers.longitude'
            )
            ->leftJoin('teachers', 'users.id', '=', 'teachers.user_id')
            ->where('users.type', 'teacher')
            ->whereIn('users.is_active', ['1', 1])
            ->whereNull('users.deleted_at')
            ->whereNull('teachers.deleted_at')
            ->selectRaw("CASE WHEN teachers.latitude IS NOT NULL AND teachers.latitude != '' AND teachers.longitude IS NOT NULL AND teachers.longitude != '' THEN {$haversine} ELSE NULL END AS distance", [(float)$userLat, (float)$userLng, (float)$userLat])
            ->selectRaw("({$premiumExpr}) AS is_premium")
            ->orderByDesc('is_premium')
            ->orderByRaw('CASE WHEN distance IS NOT NULL AND distance <= 50 THEN 0 ELSE 1 END')
            ->orderByRaw('distance IS NULL ASC, distance ASC')
            ->orderBy('teachers.id', 'desc')
            ->take(16)
            ->get();

            if ($allTeachersCollection->isNotEmpty()) {
                $isNearby = true;
                if (empty($userArea)) {
                    $firstTeacher = $allTeachersCollection->first();
                    $parts = array_map('trim', explode(',', (string)$firstTeacher->address));
                    $userArea = count($parts) > 1 ? $parts[1] : ($parts[0] ?? 'Kolkata');
                }
            }

            // Filter subset of strictly nearby tutors (distance <= 50 km)
            $nearbyTeachersCollection = $allTeachersCollection->filter(function ($t) {
                return !is_null($t->distance) && (float)$t->distance <= 50;
            })->values();

            // If empty, take the closest 4 available
            if ($nearbyTeachersCollection->isEmpty()) {
                $nearbyTeachersCollection = $allTeachersCollection->take(4);
            }

            $formattedAll = $this->formatTeacherCollection($allTeachersCollection, $isNearby);
            $formattedNearby = $this->formatTeacherCollection($nearbyTeachersCollection, true);

            return [
                'teachers' => $formattedAll,
                'nearby_teachers' => $formattedNearby,
                'all_count' => count($formattedAll),
                'nearby_count' => count($formattedNearby),
                'is_nearby' => $isNearby,
                'user_lat' => (float)$userLat,
                'user_lng' => (float)$userLng,
                'user_area' => trim($userArea),
                'count' => count($formattedAll),
            ];
        }

        private function formatTeacherCollection($teachers, $isNearby = false)
        {
            $idsToLookup = [];
            $teacherUserIds = [];

            foreach ($teachers as $item) {
                if (!empty($item->user_id)) {
                    $teacherUserIds[] = $item->user_id;
                }
                if (!empty($item->qualification)) {
                    $idsToLookup = array_merge($idsToLookup, explode(',', (string)$item->qualification));
                }
                if (!empty($item->subjects)) {
                    $idsToLookup = array_merge($idsToLookup, explode(',', (string)$item->subjects));
                }
                if (!empty($item->board)) {
                    $idsToLookup = array_merge($idsToLookup, explode(',', (string)$item->board));
                }
                if (!empty($item->teaching_mode)) {
                    $idsToLookup = array_merge($idsToLookup, explode(',', (string)$item->teaching_mode));
                }
                if (!empty($item->city)) {
                    $idsToLookup[] = $item->city;
                }
                if (!empty($item->state)) {
                    $idsToLookup[] = $item->state;
                }
            }

            $idsToLookup = array_unique(array_filter(array_map('trim', $idsToLookup)));
            $lookup = !empty($idsToLookup)
                ? CustomData::whereIn('id', $idsToLookup)->pluck('name', 'id')->toArray()
                : [];

            $teacherUserIds = array_unique(array_filter($teacherUserIds));
            $premiumUserMap = \App\Services\TeacherSubscriptionService::getActivePremiumUserIds($teacherUserIds);
            $verifiedUserMap = \App\Services\TeacherVerificationService::getApprovedVerifiedUserIds($teacherUserIds);
            $ratingsStats = [];
            if (!empty($teacherUserIds)) {
                $ratingsQuery = TeacherReview::whereIn('teacher_id', $teacherUserIds);
                if (Schema::hasColumn('teacher_reviews', 'is_active')) {
                    $ratingsQuery->where('is_active', 1);
                }
                $ratingsStats = $ratingsQuery->selectRaw('teacher_id, AVG(teacher_rating) as avg_rating, COUNT(*) as review_count')
                    ->groupBy('teacher_id')
                    ->get()
                    ->keyBy('teacher_id');
            }

            $viewer = Auth::user();
            $viewerFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($viewer);
            $approvedTeacherMap = \App\Services\StudentUnlockService::getApprovedTeacherIdMap($viewer);
            $pendingTeacherMap = \App\Services\StudentUnlockService::getPendingTeacherIdMap($viewer);

            return $teachers->map(function ($item) use ($lookup, $ratingsStats, $isNearby, $premiumUserMap, $verifiedUserMap, $viewer, $viewerFlags, $approvedTeacherMap, $pendingTeacherMap) {
                if (!empty($item->qualification)) {
                    $qIds = array_filter(array_map('trim', explode(',', (string)$item->qualification)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $qIds));
                    $item->qualification_name = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->qualification_name = '';
                }

                if (!empty($item->subjects)) {
                    $subIds = array_filter(array_map('trim', explode(',', (string)$item->subjects)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $subIds));
                    $item->subject_names = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->subject_names = '';
                }

                if (!empty($item->board)) {
                    $bIds = array_filter(array_map('trim', explode(',', (string)$item->board)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $bIds));
                    $item->board_names = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->board_names = '';
                }

                if (!empty($item->teaching_mode)) {
                    $mIds = array_filter(array_map('trim', explode(',', (string)$item->teaching_mode)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $mIds));
                    $item->teaching_mode_name = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->teaching_mode_name = '';
                }

                $item->city_name = !empty($item->city) ? ($lookup[$item->city] ?? '') : '';
                $item->state_name = !empty($item->state) ? ($lookup[$item->state] ?? '') : '';
                $item->is_nearby = $isNearby;
                $item->distance = isset($item->distance) && !is_null($item->distance) ? round((float)$item->distance, 2) : null;

                $stat = $ratingsStats[$item->user_id] ?? null;
                $item->rating = ($stat && $stat->review_count > 0 && $stat->avg_rating) ? round((float)$stat->avg_rating, 1) : null;
                $item->review_count = $stat ? (int)$stat->review_count : 0;
                $item->is_premium = isset($premiumUserMap[(int) $item->user_id]);
                $item->is_document_verified = isset($verifiedUserMap[(int) $item->user_id]);

                $tId = $item->id ? (int) $item->id : null;
                $isOwnerOrAdmin = $viewerFlags['is_admin']
                    || (!$viewerFlags['is_student'] && $viewer && (int) $viewer->id === (int) $item->user_id);
                $isApprovedStudent = $viewerFlags['is_student'] && $tId !== null && isset($approvedTeacherMap[$tId]);
                $isUnlocked = $isOwnerOrAdmin || $isApprovedStudent;
                $item->teacher_id = $tId;
                $item->is_unlocked = $isUnlocked;
                $item->contact_unlocked = $isUnlocked;
                $item->unlock_status = $isOwnerOrAdmin
                    ? 'owner_or_admin'
                    : ($isApprovedStudent
                        ? 'approved'
                        : ($viewerFlags['is_student']
                            ? ($tId !== null && isset($pendingTeacherMap[$tId]) ? 'pending' : 'locked')
                            : ($viewer ? 'non_student' : 'guest_locked')));
                $item->has_coordinates = !empty($item->latitude) && !empty($item->longitude);
                if (!$isUnlocked) {
                    $item->email = null;
                    $item->mobile = null;
                    $item->whatsapp = null;
                    $item->address = null;
                    $item->latitude = null;
                    $item->longitude = null;
                }

                return $item;
            })->values()->toArray();
        }

        public function changepassword(){
            return Inertia::render('Dashboard/ChangePassword');
        }

        public function forgotpassword(){
            return Inertia::render('Auth/ForgotPassword');
        }

        public function register(){ 
            return Inertia::render('Auth/Register');
        }

        public function addteacher(){
            return Inertia::render('Front/AddTeacher');
        }

        public function all_course(){
            $courses = Course::with(['category', 'teacher.teachermore'])->where('is_active',1)->latest('id')->paginate(12);
            $categories = CourseCategory::where('is_active',1)->orderBy('title','asc')->get();
            return Inertia::render('Front/AllCourse', compact('courses', 'categories')); 
        }

        public function blog_details(Request $request, $blogid){
            $bloglist = Blog::orderBy('id','desc')->where('is_active',1)->take(5)->get();
            $blogdetails = Blog::where('id',$blogid)->where('is_active',1)->first();
            $feedbacklist = BlogFeedback::with('user')->where('blog_id',$blogid)->where('is_active',1)->orderBy('id','desc')->get();
            return Inertia::render('Front/BlogDetails',compact('bloglist','blogdetails','feedbacklist'));
        }

        //course feedback
        public function blog_feedback(Request $request)
        {
          
            $validator = Validator::make($request->all(), [
                'rating' => 'required',
                'blogfeedback' => 'required',
                'blog_id' => 'required'
                ]
            );
            if($validator->fails()) {
                return ["status"=>400,"message"=>$validator->errors()->first()];
            }

            if(empty(Auth::user()->id)){
                return ["status"=>400,"message"=>"Please login to access this feature."];
            }
            if(!empty($request->blog_id)){
            $blogfeedback = new BlogFeedback;
            $blogfeedback->blog_id       = $request->blog_id??0;
            $blogfeedback->user_id       = Auth::user()->id??0;
            $blogfeedback->rating        = !empty($request->rating)?$request->rating:0;
            $blogfeedback->blogfeedback  =!empty($request->blogfeedback)?$request->blogfeedback:'';
            $blogfeedback->is_active     = 0;
            $blogfeedback->save();
            return ["status"=>200,"message"=>"Your feedback has been posted."];
            }
            return ["status"=>400,"message"=>"Invalid Request"];
        }

        public function blog(){
            return redirect('/blogs');
        }

        public function blog_list(){
            $bloglist = Blog::orderBy('id','desc')->where('is_active',1)->paginate(12);
            return Inertia::render('Front/Blogs', compact('bloglist')); 
        }

        public function cart(){
            return redirect('/all_course');
        }

        public function checkout(){
            return redirect('/all_course');
        } 

        public function course_details(Request $request, $courseid){
            $course_details = Course::with('teacher','faq','feedback.user')->where('id',$courseid)->first();
            
            if ($course_details) {
                // Ensure Session Duration is properly set and does not show legacy '1' or '1 mins'
                if (empty($course_details->duration) || in_array(trim($course_details->duration), ['1', '1 mins', '1 min', '0'])) {
                    $course_details->duration = ($course_details->id == 2 || str_contains($course_details->name ?? '', 'AI Tools')) ? '40 Hours' : '60 mins / class';
                }

                // If Course 2 / AI Tools course has unformatted description, format and persist clean HTML
                if ($course_details->id == 2 || str_contains($course_details->name ?? '', 'AI Tools')) {
                    if (!str_contains($course_details->description ?? '', '<h4')) {
                        $aiHtml = '<p class="lead text-dark fw-normal mb-3">Discover the power of Artificial Intelligence and learn how to use modern AI tools to make your studies smarter, faster, and more creative. This practical course introduces students to popular AI tools that help with learning, research, assignments, presentations, graphic design, content creation, and productivity.</p>' .
                            '<h4 class="fw-bold text-dark mt-4 mb-3 d-flex align-items-center gap-2"><i class="bi bi-check-circle-fill text-primary fs-5"></i><span>What You Will Learn</span></h4>' .
                            '<ul class="list-unstyled d-flex flex-column gap-2 mb-3 ps-2">' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>ChatGPT</strong> – AI-powered learning and smart assistance</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>Google Gemini</strong> – Research and problem-solving</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>Microsoft Copilot</strong> – Smart productivity</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>Canva AI</strong> – Graphic design and presentations</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>AI Image Generation</strong> – Create images using text prompts</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>AI for Writing</strong> – Essays, reports, and content creation</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>AI for Research</strong> – Find, understand, and organize information</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span><strong>Prompt Engineering</strong> – Learn how to communicate effectively with AI</span></li>' .
                            '</ul>' .
                            '<h4 class="fw-bold text-dark mt-4 mb-3 d-flex align-items-center gap-2"><i class="bi bi-people-fill text-primary fs-5"></i><span>Who Can Join?</span></h4>' .
                            '<ul class="list-unstyled d-flex flex-column gap-2 mb-3 ps-2">' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>School and college students</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Graduates and job seekers</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Beginners interested in Artificial Intelligence</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Anyone who wants to improve digital skills</span></li>' .
                            '</ul>' .
                            '<h4 class="fw-bold text-dark mt-4 mb-3 d-flex align-items-center gap-2"><i class="bi bi-award-fill text-primary fs-5"></i><span>Course Benefits</span></h4>' .
                            '<ul class="list-unstyled d-flex flex-column gap-2 mb-3 ps-2">' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Practical hands-on training</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Real-world AI applications</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Improve creativity and productivity</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Learn responsible and ethical AI usage</span></li>' .
                            '<li class="d-flex align-items-start gap-2"><i class="bi bi-arrow-right-short text-primary fs-5 mt-n1 flex-shrink-0"></i><span>Certificate of Completion</span></li>' .
                            '</ul>';
                        $course_details->description = $aiHtml;

                        try {
                            \Illuminate\Support\Facades\DB::table('courses')
                                ->where('id', $course_details->id)
                                ->update([
                                    'description' => $aiHtml,
                                    'duration' => $course_details->duration ?: '40 Hours',
                                    'curriculum' => null,
                                    'target_level' => $course_details->target_level ?: 'Students, Beginners & Professionals',
                                    'educator_status' => $course_details->educator_status ?: 'Verified Educator',
                                    'teaching_mode' => $course_details->teaching_mode ?: 'Online, Private',
                                ]);
                        } catch (\Throwable $e) {}
                    }
                }
            }

            $coursecategories = CourseCategory::withcount('courses')->where('is_active',1)->orderBy('title','asc')->get();
            $feedbacklist = CourseFeedback::with('user')->where('course_id',$courseid)->where('is_active',1)->orderBy('id','desc')->get();
            return Inertia::render('Front/CourseDetails', compact('course_details','coursecategories','feedbacklist'));
        }

        public function course_list(Request $request,$catid){ 
            $coursecategory = CourseCategory::where('id',$catid)->first();
            $courselist = Course::with('teacher')->where('category_id',$catid)->paginate(30);
            return Inertia::render('Front/CourseList', compact('courselist','coursecategory'));
        }

        //save courses (fav course)
        public function addmyfavcourse(Request $request){
        
            if(empty(Auth::user()->id)){
                return ["status"=>400,"message"=>"Please login to access this feature."];
            }
            if(!empty($request->id)){
                $myfavcourse = CourseFavourite::where('course_id',$request->id)->where('user_id',Auth::user()->id)->first();
                if(!empty($myfavcourse->id)){
                $myfavcourse->forceDelete();
                return ["status"=>200,"message"=>"Removed from Favourites"]; 
                }else{
                $myfavcourse = new CourseFavourite;
                $myfavcourse->course_id = $request->id??0;
                $myfavcourse->user_id   = Auth::user()->id??0;
                $myfavcourse->save();
                return ["status"=>200,"message"=>"Saved to Favourites"];
                }
            }
            
        return ["status"=>400,"message"=>"Invalid Request!"];
        }

        public function myfavouritecourses(){
            $myfavcourselist = CourseFavourite::with('course.category','user')->where('user_id',Auth::user()->id)->paginate(30);
            return Inertia::render('Dashboard/FavouriteCourses',compact('myfavcourselist'));
        }

        public function mycourses(){
            $mycourselist = enrollCourse::with('course.category','user')->where('user_id',Auth::user()->id)->where(function($sq){
                $sq->where('status','accepted')->orwhere('status','completed');
                })->paginate(12);
            return Inertia::render('Dashboard/MyCourses',compact('mycourselist'));
        } 

        //enroll course
        public function enrollcourse(Request $request){
            if(empty(Auth::user()->id)){
                return ["status"=>401,"message"=>"Please log in to your student account to enroll in this course."];
            }

            if(empty($request->id)){
                return ["status"=>400,"message"=>"Invalid course request!"]; 
            }

            $course = Course::find($request->id);
            if(!$course){
                return ["status"=>404,"message"=>"Course not found!"];
            }

            $student = Auth::user();

            $existing = enrollCourse::where('course_id', $course->id)
                ->where('user_id', $student->id)
                ->where(function($sq){
                    $sq->where('status', 'accepted')
                       ->orWhere('status', 'pending')
                       ->orWhere('status', 'completed');
                })->first();

            if(!empty($existing->id)){
                return ["status"=>200, "message"=>"You are already enrolled in this course! The educator has your contact details."];   
            }

            $enrollcoursex = new enrollCourse;
            $enrollcoursex->course_id = $course->id;
            $enrollcoursex->user_id   = $student->id; 
            $enrollcoursex->status    = 'pending'; 
            $enrollcoursex->save();

            // Resolve teacher user account to send email notification
            $teacherUser = User::find($course->teacher_id);
            if (!$teacherUser) {
                $teacherProfile = Teacher::find($course->teacher_id);
                if ($teacherProfile && $teacherProfile->user_id) {
                    $teacherUser = User::find($teacherProfile->user_id);
                }
            }

            // Send Email Notification to the Teacher who listed the course
            if ($teacherUser && !empty($teacherUser->email)) {
                try {
                    $teacherName = $teacherUser->name ?: 'Educator';
                    $studentName = $student->name ?: 'A Student';
                    $studentEmail = $student->email ?: 'N/A';
                    $studentPhone = $student->mobile ?: 'N/A';
                    $courseName = $course->name;
                    $priceLabel = !empty($course->price) ? '₹' . number_format($course->price, 2) . ($course->price_type === 'per_month' ? ' / month' : ' (One-Time)') : 'Free';
                    $dateStr = now()->timezone('Asia/Kolkata')->format('d M Y, h:i A');

                    $htmlContent = "
                    <div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;'>
                        <div style='text-align: center; margin-bottom: 20px;'>
                            <h2 style='color: #0284c7; margin: 0; font-size: 24px;'>New Student Enrolled!</h2>
                            <p style='color: #64748b; font-size: 14px; margin-top: 5px;'>The Local Tutors - Course Notification</p>
                        </div>
                        <p style='color: #334155; font-size: 16px;'>Hello <strong>" . htmlspecialchars($teacherName) . "</strong>,</p>
                        <p style='color: #334155; font-size: 15px; line-height: 1.5;'>
                            Great news! A new student has just enrolled in your course: <strong style='color: #0284c7;'>" . htmlspecialchars($courseName) . "</strong>.
                        </p>
                        
                        <div style='background-color: #f0f7ff; border-left: 4px solid #0284c7; border-radius: 6px; padding: 16px; margin: 20px 0;'>
                            <h4 style='margin: 0 0 10px 0; color: #0f172a; font-size: 16px;'>Student Details:</h4>
                            <p style='margin: 6px 0; color: #334155;'><strong>Name:</strong> " . htmlspecialchars($studentName) . "</p>
                            <p style='margin: 6px 0; color: #334155;'><strong>Email:</strong> <a href='mailto:" . htmlspecialchars($studentEmail) . "' style='color: #0284c7; text-decoration: none;'>" . htmlspecialchars($studentEmail) . "</a></p>
                            <p style='margin: 6px 0; color: #334155;'><strong>Phone / WhatsApp:</strong> <a href='tel:" . htmlspecialchars($studentPhone) . "' style='color: #0284c7; text-decoration: none;'>" . htmlspecialchars($studentPhone) . "</a></p>
                            <p style='margin: 6px 0; color: #334155;'><strong>Course Fee:</strong> " . htmlspecialchars($priceLabel) . "</p>
                            <p style='margin: 6px 0; color: #334155;'><strong>Enrollment Time:</strong> " . htmlspecialchars($dateStr) . "</p>
                        </div>

                        <p style='color: #334155; font-size: 14px; line-height: 1.5;'>
                            Please log in to your <strong>Educator Dashboard</strong> to view this enrollment and get in touch with your new student.
                        </p>

                        <div style='text-align: center; margin: 25px 0;'>
                            <a href='" . url('/dashboard/courses') . "' style='background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 30px; font-weight: bold; font-size: 14px; display: inline-block;'>
                                View Enrolled Students
                            </a>
                        </div>

                        <hr style='border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;'>
                        <p style='color: #94a3b8; font-size: 12px; text-align: center; margin: 0;'>
                            The Local Tutors &bull; Kolkata & West Bengal<br>
                            <a href='" . url('/') . "' style='color: #0284c7; text-decoration: none;'>thelocaltutors.com</a>
                        </p>
                    </div>";

                    Mail::html($htmlContent, function ($message) use ($teacherUser, $courseName) {
                        $message->to($teacherUser->email, $teacherUser->name)
                                ->subject("New Student Enrolled in your Course: {$courseName} - The Local Tutors");
                    });
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Enrollment email notification error: " . $e->getMessage());
                }
            }

            $teacherDisplayName = $teacherUser ? $teacherUser->name : 'the course educator';
            return [
                "status" => 200,
                "message" => "You have successfully enrolled! {$teacherDisplayName} has been notified via email and will get in touch with you shortly."
            ];
        }
        //course feedback
        public function course_feedback(Request $request){
          
            $validator = Validator::make($request->all(), [
                'rating' => 'required',
                'feedback' => 'required',
                'course_id' => 'required'
                ]
            );
            if($validator->fails()) {
                return ["status"=>400,"message"=>$validator->errors()->first()];
            }

            if(empty(Auth::user()->id)){
                return ["status"=>400,"message"=>"Please login to access this feature."];
            }
            if(!empty($request->course_id)){
            $coursefeedback = new CourseFeedback;
            $coursefeedback->course_id = $request->course_id??0;
            $coursefeedback->user_id   = Auth::user()->id??0;
            $coursefeedback->rating    = !empty($request->rating)?$request->rating:0;
            $coursefeedback->feedback  =!empty($request->feedback)?$request->feedback:'';
            $coursefeedback->is_active = 0; // Requires administrator approval
            $coursefeedback->save();
            return ["status"=>200,"message"=>"Thank you! Your course feedback has been submitted successfully and will be displayed after administrator approval."];
        }
        return ["status"=>400,"message"=>"Invalid Request"];
    }

    /**
     * Submit General Website / Platform Feedback (Students, Parents, Teachers)
     */
    public function postPlatformFeedback(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'feedback' => 'required|string|min:5|max:2000',
            'rating' => 'nullable|integer|min:1|max:5',
            'role' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'name' => 'nullable|string|max:191',
            'email' => 'nullable|email|max:191',
        ], [
            'feedback.required' => 'Please share your feedback or experience message.',
            'feedback.min' => 'Feedback message should be at least 5 characters.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 400,
                'message' => $validator->errors()->first(),
            ]);
        }

        $userId = Auth::id();
        $userName = $request->name ?: (Auth::user() ? Auth::user()->name : 'Anonymous');
        $userEmail = $request->email ?: (Auth::user() ? Auth::user()->email : null);
        $userRole = $request->role ?: (Auth::user() ? (Auth::user()->type === 'teacher' ? 'Teacher' : 'Student') : 'Visitor');

        $feedback = new PlatformFeedback();
        $feedback->user_id = $userId;
        $feedback->name = $userName;
        $feedback->email = $userEmail;
        $feedback->phone = $request->phone ?? (Auth::user() ? Auth::user()->mobile : null);
        $feedback->role = $userRole;
        $feedback->category = $request->category ?: 'Platform Experience';
        $feedback->rating = (int)($request->rating ?: 5);
        $feedback->feedback = trim($request->feedback);
        $feedback->is_active = 0; // Requires admin approval to display publicly
        $feedback->save();

        return response()->json([
            'status' => 200,
            'message' => 'Thank you! Your feedback has been received and will be displayed publicly once approved by the administrator.',
        ]);
    }

    /**
     * Admin: List Platform Feedback Queue
     */
    public function adminPlatformFeedback(Request $request)
    {
        $query = PlatformFeedback::with('user')->latest('id');

        if ($request->has('status') && $request->status !== 'all' && $request->status !== '') {
            $query->where('is_active', $request->status === 'approved' ? 1 : 0);
        }

        $feedbacks = $query->paginate(50)->withQueryString();

        $stats = [
            'total' => PlatformFeedback::count(),
            'pending' => PlatformFeedback::where('is_active', 0)->count(),
            'approved' => PlatformFeedback::where('is_active', 1)->count(),
        ];

        return Inertia::render('Admin/Feedback/PlatformFeedback', [
            'feedbacks' => $feedbacks,
            'stats' => $stats,
            'currentStatus' => $request->status ?? 'all',
        ]);
    }

    /**
     * Admin: Approve Platform Feedback
     */
    public function acceptPlatformFeedback($id)
    {
        $feedback = PlatformFeedback::findOrFail($id);
        $feedback->is_active = 1;
        $feedback->save();
        return redirect()->back()->withSuccess('Platform feedback approved successfully! It will now be visible publicly.');
    }

    /**
     * Admin: Delete Platform Feedback
     */
    public function destroyPlatformFeedback($id)
    {
        $feedback = PlatformFeedback::findOrFail($id);
        $feedback->delete();
        return redirect()->back()->withSuccess('Platform feedback deleted successfully.');
    }

        public function event_details(){
            return redirect()->route('front.all_course');
        }
        public function event_sidebar(){
            return redirect()->route('front.all_course');
        }
        public function event(){
            return redirect()->route('front.all_course');
        }
        public function faq(){
            $faqlist = Faq::where('is_active',1)->get();
            return Inertia::render('Front/Faq',compact('faqlist'));
        }
        public function gallery(){
            $gallerylist = Common::gallery();
            return Inertia::render('Front/Gallery',compact('gallerylist'));
        }
        public function login(){
            return Inertia::render('Auth/Login');
        }
        public function otp(){
            return Inertia::render('Auth/Register');
        }
        public function setting(){
            return redirect()->route('front.dashboard.index');
        }
        public function shop_dtails(){
            return redirect()->route('front.all_course');
        }
        public function shop(){
            return redirect()->route('front.all_course');
        }
        
        public function studentinterface(){
            return redirect()->route('front.dashboard.index');
        }
        public function search(Request $request){
            $filterMode = $request->filter_mode ?? 'all';
            $keyword = trim($request->keyword ?? $request->q ?? $request->search_query ?? '');
            $category = $request->lookingfor ?? $request->category ?? 'teacher';
            $radius = (float) ($request->radius_km ?? $request->search_radius ?? 0);
            if ($radius < 0) {
                $radius = 0;
            }
            $hasExplicitCoords = $request->filled('user_lat') && $request->filled('user_lng')
                && is_numeric($request->user_lat) && is_numeric($request->user_lng);
            $userLat = $request->user_lat ?? $request->latitude ?? Session::get('latitude') ?? Cookie::get('user_lat');
            $userLng = $request->user_lng ?? $request->longitude ?? Session::get('longitude') ?? Cookie::get('user_lng');
            $hasRealUserCoords = !empty($userLat) && !empty($userLng) && is_numeric($userLat) && is_numeric($userLng);

            // Fallback default coordinates: Garden Reach, Kolkata (22.531200, 88.301500)
            if (!$hasRealUserCoords) {
                $userLat = 22.531200;
                $userLng = 88.301500;
            } else {
                Session::put('latitude', (string)$userLat);
                Session::put('longitude', (string)$userLng);
            }

            $area = trim((string) ($request->area ?? $request->quick_area ?? ''));
            $pincode = trim((string) ($request->pincode ?? ''));
            $locationLabel = trim((string) ($request->location_label ?? ''));

            // Handle Institutional Categories: Coaching Institutes, Schools, Colleges, Universities
            $institutionType = \App\Models\Institution::resolveTypeFromSearch($category);
            if ($institutionType !== null) {
                $instQuery = \App\Models\Institution::publiclyVisible()
                    ->where('institution_type', $institutionType)
                    ->withCount('programs');

                if (!empty($area)) {
                    $instQuery->where(function ($q) use ($area) {
                        $q->where('address', 'LIKE', "%{$area}%")
                          ->orWhere('area', 'LIKE', "%{$area}%")
                          ->orWhere('city', 'LIKE', "%{$area}%");
                    });
                }

                if (!empty($keyword)) {
                    $instQuery->where(function ($q) use ($keyword) {
                        $q->where('name', 'LIKE', "%{$keyword}%")
                          ->orWhere('tagline', 'LIKE', "%{$keyword}%")
                          ->orWhere('overview', 'LIKE', "%{$keyword}%")
                          ->orWhere('address', 'LIKE', "%{$keyword}%")
                          ->orWhere('area', 'LIKE', "%{$keyword}%")
                          ->orWhere('city', 'LIKE', "%{$keyword}%")
                          ->orWhere('state', 'LIKE', "%{$keyword}%")
                          ->orWhere('details', 'LIKE', "%{$keyword}%")
                          ->orWhereHas('programs', function ($pq) use ($keyword) {
                              $pq->where('title', 'LIKE', "%{$keyword}%")
                                 ->orWhere('level', 'LIKE', "%{$keyword}%");
                          });
                    });
                }

                if (!empty($request->search_state) && $request->search_state !== '0') {
                    $instQuery->where('state', 'LIKE', "%{$request->search_state}%");
                }
                if (!empty($request->search_city) && $request->search_city !== '0') {
                    $instQuery->where(function ($q) use ($request) {
                        $q->where('city', 'LIKE', "%{$request->search_city}%")
                          ->orWhere('address', 'LIKE', "%{$request->search_city}%");
                    });
                }
                if (!empty($request->admission_status) && in_array($request->admission_status, ['open', 'upcoming', 'closed'], true)) {
                    $instQuery->where('admission_status', $request->admission_status);
                }

                $haversineInst = "( 6371 * acos(
                    least(1.0, greatest(-1.0,
                        cos( radians(?) ) *
                        cos( radians( CAST(latitude AS DECIMAL(10,6)) ) ) *
                        cos( radians( CAST(longitude AS DECIMAL(10,6)) ) - radians(?) ) +
                        sin( radians(?) ) *
                        sin( radians( CAST(latitude AS DECIMAL(10,6)) ) )
                    ))
                ) )";

                $instQuery->select('institutions.*')
                    ->selectRaw(
                        "CASE WHEN latitude IS NOT NULL AND longitude IS NOT NULL THEN {$haversineInst} ELSE NULL END AS distance",
                        [$userLat, $userLng, $userLat]
                    );

                if ($radius > 0) {
                    $instQuery->whereNotNull('latitude')
                        ->whereNotNull('longitude')
                        ->having('distance', '<=', $radius)
                        ->orderBy('distance', 'asc');
                } elseif ($filterMode === 'near_me') {
                    $instQuery->orderByRaw('distance IS NULL ASC, distance ASC');
                } else {
                    $instQuery->orderByDesc('verified_badge')->orderByDesc('id');
                }

                $lists = $instQuery->paginate(12)->withQueryString();

                $searchdetails = [
                    'lookingfor'        => $category,
                    'keyword'           => $keyword,
                    'search_state'      => $request->search_state ?? '0',
                    'search_city'       => $request->search_city ?? '0',
                    'search_radius'     => $radius,
                    'area'              => $area,
                    'filter_mode'       => $filterMode,
                    'user_lat'          => $userLat,
                    'user_lng'          => $userLng,
                    'admission_status'  => $request->admission_status ?? '',
                ];

                $states = CustomData::where('key_name', 'state')->where('parent_id', 0)->orderBy('name', 'asc')->get();
                $subjects = CustomData::where('key_name', 'subject')->orderBy('name', 'asc')->get();
                $boards = CustomData::where('key_name', 'board')->orderBy('name', 'asc')->get();

                return Inertia::render('Front/SearchResults', [
                    'lists'           => $lists,
                    'resultType'      => 'institution',
                    'institutionType' => $institutionType,
                    'searchdetails'   => $searchdetails,
                    'custom_lookups'  => [],
                    'states'          => $states,
                    'subjects'        => $subjects,
                    'boards'          => $boards,
                ]);
            }

            // Resolve Tutor Gender filter (accepts `gender` or `search_gender`, auto-applying student's saved preference if omitted)
            $hasExplicitGender = $request->has('gender') || $request->has('search_gender');
            $rawGenderInput = $request->has('gender')
                ? $request->input('gender')
                : $request->input('search_gender');
            $normGenderInput = strtolower(trim((string)($rawGenderInput ?? '')));

            $effectiveGender = '';
            $genderFromProfile = false;

            if ($hasExplicitGender) {
                if ($normGenderInput === 'male') {
                    $effectiveGender = 'Male';
                } elseif ($normGenderInput === 'female') {
                    $effectiveGender = 'Female';
                } else {
                    // Explicit 'any' or empty string -> no gender filter
                    $effectiveGender = '';
                }
            } elseif (Auth::check()) {
                $roleFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags(Auth::user());
                if ($roleFlags['is_student'] && Schema::hasTable('student_profiles')) {
                    $savedPref = \App\Models\StudentProfile::where('user_id', Auth::id())
                        ->value('preferred_tutor_gender');
                    $normPref = strtolower(trim((string)($savedPref ?? '')));
                    if ($normPref === 'male') {
                        $effectiveGender = 'Male';
                        $genderFromProfile = true;
                    } elseif ($normPref === 'female') {
                        $effectiveGender = 'Female';
                        $genderFromProfile = true;
                    }
                }
            }

            $baseTeacherQuery = function () use ($request, $area, $pincode, $keyword, $effectiveGender) {
                $query = User::select(
                    'users.id',
                    'users.name',
                    'users.email',
                    'users.mobile',
                    'users.username',
                    'users.image',
                    'users.type',
                    'users.is_active',
                    'users.created_at',
                    'users.updated_at',
                    'teachers.id as tid',
                    'teachers.qualification',
                    'teachers.specialization',
                    'teachers.teaching_credentials',
                    'teachers.gender',
                    'teachers.description',
                    'teachers.state',
                    'teachers.district',
                    'teachers.city',
                    'teachers.pincode',
                    'teachers.street',
                    'teachers.block',
                    'teachers.post_office',
                    'teachers.police_station',
                    'teachers.board',
                    'teachers.subjects',
                    'teachers.experience',
                    'teachers.teaching_mode',
                    'teachers.timings',
                    'teachers.hourly_rate',
                    'teachers.is_flying_tutor',
                    'teachers.preferred_areas',
                    'teachers.address',
                    'teachers.latitude',
                    'teachers.longitude'
                )
                    ->leftJoin('teachers', 'users.id', '=', 'teachers.user_id')
                    ->where('users.type', 'teacher')
                    ->whereIn('users.is_active', ['1', 1])
                    ->whereNull('users.deleted_at')
                    ->whereNull('teachers.deleted_at');

                // PIN code filter
                if ($pincode !== '') {
                    $query->where(function ($q) use ($pincode) {
                        $q->where('teachers.pincode', $pincode)
                          ->orWhere('teachers.pincode', 'LIKE', "{$pincode}%")
                          ->orWhere('teachers.address', 'LIKE', "%{$pincode}%");
                    });
                }

                // Area / Locality filter
                if ($area !== '') {
                    $query->where(function ($q) use ($area) {
                        $q->where('teachers.address', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.street', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.block', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.post_office', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.police_station', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.city', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.pincode', 'LIKE', "%{$area}%")
                          ->orWhere('teachers.preferred_areas', 'LIKE', "%{$area}%");
                    });
                }

                // Keyword / Subject / Topic / Location search
                if ($keyword !== '') {
                    $matchingSubjectIds = CustomData::where('key_name', 'subject')
                        ->whereIn('is_active', ['1', 1])
                        ->where('name', 'LIKE', "%{$keyword}%")
                        ->pluck('id')->toArray();
                    $matchingBoardIds = CustomData::where('key_name', 'board')
                        ->whereIn('is_active', ['1', 1])
                        ->where('name', 'LIKE', "%{$keyword}%")
                        ->pluck('id')->toArray();

                    $query->where(function ($q) use ($keyword, $matchingSubjectIds, $matchingBoardIds) {
                        $q->where('users.name', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.description', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.address', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.pincode', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.city', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.district', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.state', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.post_office', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.block', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.street', 'LIKE', "%{$keyword}%")
                          ->orWhere('teachers.preferred_areas', 'LIKE', "%{$keyword}%");
                        foreach ($matchingSubjectIds as $subId) {
                            $q->orWhereRaw('FIND_IN_SET(?, teachers.subjects)', [$subId]);
                        }
                        foreach ($matchingBoardIds as $boardId) {
                            $q->orWhereRaw('FIND_IN_SET(?, teachers.board)', [$boardId]);
                        }
                    });
                }

                if (!empty($request->search_state) && $request->search_state !== '0') {
                    $stateVal = trim((string) $request->search_state);
                    $stateId = CustomData::where('key_name', 'state')->where('name', $stateVal)->value('id');
                    $query->where(function ($q) use ($stateVal, $stateId) {
                        $q->where('teachers.state', $stateVal)
                          ->orWhere('teachers.state', 'LIKE', "%{$stateVal}%");
                        if ($stateId) {
                            $q->orWhere('teachers.state', (string) $stateId);
                        }
                    });
                }
                if (!empty($request->search_district) && $request->search_district !== '0') {
                    $distVal = trim((string) $request->search_district);
                    $query->where(function ($q) use ($distVal) {
                        $q->where('teachers.district', $distVal)
                          ->orWhere('teachers.district', 'LIKE', "%{$distVal}%");
                    });
                }
                if (!empty($request->search_city) && $request->search_city !== '0') {
                    $cityVal = trim((string) $request->search_city);
                    $cityId = CustomData::where('key_name', 'state')->where('name', $cityVal)->value('id');
                    $query->where(function ($q) use ($cityVal, $cityId) {
                        $q->where('teachers.city', $cityVal)
                          ->orWhere('teachers.city', 'LIKE', "%{$cityVal}%")
                          ->orWhere('teachers.address', 'LIKE', "%{$cityVal}%");
                        if ($cityId) {
                            $q->orWhere('teachers.city', (string) $cityId);
                        }
                    });
                }
                if (!empty($request->search_board) && $request->search_board !== '0') {
                    $board = $request->search_board;
                    $query->whereRaw('FIND_IN_SET(?, teachers.board)', [$board]);
                }
                if (!empty($request->search_subject) && $request->search_subject !== '0') {
                    $subject = $request->search_subject;
                    if (is_numeric($subject)) {
                        $query->whereRaw('FIND_IN_SET(?, teachers.subjects)', [$subject]);
                    } else {
                        $subId = CustomData::where('key_name', 'subject')->where('name', 'LIKE', "%{$subject}%")->value('id');
                        if ($subId) {
                            $query->whereRaw('FIND_IN_SET(?, teachers.subjects)', [$subId]);
                        } else {
                            $query->where(function ($q) use ($subject) {
                                $q->where('teachers.description', 'LIKE', "%{$subject}%")
                                  ->orWhere('users.name', 'LIKE', "%{$subject}%");
                            });
                        }
                    }
                }
                if ($effectiveGender !== '') {
                    $query->whereRaw('LOWER(TRIM(teachers.gender)) = ?', [strtolower($effectiveGender)]);
                }

                return $query;
            };

            $haversine = "( 6371 * acos(
                least(1.0, greatest(-1.0,
                    cos( radians(?) ) *
                    cos( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) ) *
                    cos( radians( CAST(teachers.longitude AS DECIMAL(10,6)) ) - radians(?) ) +
                    sin( radians(?) ) *
                    sin( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) )
                ))
            ) )";

            $hasLocationFilter = $pincode !== ''
                || $area !== ''
                || (!empty($request->search_city) && $request->search_city !== '0')
                || (!empty($request->search_state) && $request->search_state !== '0');

            $premiumExpr = \App\Services\TeacherSubscriptionService::premiumPriorityExpression('users.id');

            $applyDistanceSelect = function ($query) use ($haversine, $userLat, $userLng, $premiumExpr) {
                return $query
                    ->selectRaw(
                        "CASE WHEN teachers.latitude IS NOT NULL AND teachers.latitude != '' AND teachers.longitude IS NOT NULL AND teachers.longitude != '' THEN {$haversine} ELSE NULL END AS distance",
                        [(float) $userLat, (float) $userLng, (float) $userLat]
                    )
                    ->selectRaw("({$premiumExpr}) AS is_premium");
            };

            $radiusFallback = false;
            $lists = $applyDistanceSelect($baseTeacherQuery());

            // Radius & Near Me filtering using SQL Haversine (with smooth address fallback if coordinates are unavailable)
            // Always prioritize matching active Premium teachers first within the area/radius, followed by Basic teachers
            if ($filterMode === 'near_me' || $radius > 0) {
                $maxDist = $radius > 0 ? $radius : 50;
                $radiusQuery = $applyDistanceSelect($baseTeacherQuery())
                    ->whereNotNull('teachers.latitude')
                    ->where('teachers.latitude', '!=', '')
                    ->whereNotNull('teachers.longitude')
                    ->where('teachers.longitude', '!=', '')
                    ->having('distance', '<=', $maxDist)
                    ->orderByDesc('is_premium')
                    ->orderBy('distance', 'asc');

                $radiusCount = (clone $radiusQuery)->get()->count();

                if ($radiusCount === 0 && $hasLocationFilter) {
                    // Fallback smoothly to address-matched tutors when coordinates are unavailable for the location
                    $radiusFallback = true;
                    $lists = $applyDistanceSelect($baseTeacherQuery())
                        ->orderByDesc('is_premium')
                        ->orderByRaw('distance IS NULL ASC, distance ASC')
                        ->orderBy('teachers.id', 'desc');
                } else {
                    $lists = $radiusQuery;
                }
            } else {
                // Default load behavior ("All"): Matching active Premium teachers first, then nearest educators
                $lists = $lists->orderByDesc('is_premium')
                               ->orderByRaw('CASE WHEN distance IS NOT NULL AND distance <= 50 THEN 0 ELSE 1 END')
                               ->orderByRaw('distance IS NULL ASC, distance ASC')
                               ->orderBy('teachers.id', 'desc');
            }

            $lists = $lists->paginate(20)->withQueryString();
            if(!empty(Auth::user()->id)){
                $check = Search::where('user_id',Auth::user()->id)->whereDate('created_at',date('Y-m-d'));
                if(!empty($request->lookingfor)){
                    $check  = $check->where('lookingfor',$request->lookingfor);
                }
                if(!empty($request->search_state)){
                    $check  = $check->where('state',$request->search_state);
                }
                if(!empty($request->search_district)){
                    $check  = $check->where('district',$request->search_district);
                }
                if(!empty($request->search_city)){
                    $check  = $check->where('city',$request->search_city);
                }
                if(!empty($request->search_board)){
                    $check  = $check->where('board',$request->search_board);
                }
                if(!empty($request->search_subject)){
                    $check  = $check->where('subject',$request->search_subject);
                }
                if(!empty($request->search_gender)){
                    $check  = $check->where('gender',$request->search_gender);
                }
                if(!empty($request->search_radius)){
                    $check  = $check->where('radius',$request->search_radius);
                } 
                $check  = $check->first();
                if(empty($check->id)){
                    $savesearch = new Search;
                    $savesearch->user_id = Auth::user()->id;
                    $savesearch->lookingfor = $request->lookingfor;
                    $savesearch->state = $request->search_state;
                    $savesearch->district = $request->search_district;
                    $savesearch->city = $request->search_city;
                    $savesearch->board = $request->search_board;
                    $savesearch->subject = $request->search_subject;
                    $savesearch->gender = $request->search_gender;
                    $savesearch->radius = $request->search_radius;
                    $savesearch->save(); 
                }
            }
            $lists = $this->enrichTeacherLists($lists);
            $custom_lookups = CustomData::pluck('name', 'id')->toArray();
            $states = CustomData::where('key_name','state')->where('parent_id',0)->orderBy('name','asc')->get();
            $subjects = CustomData::where('key_name','subject')->where('parent_id',0)->orderBy('name','asc')->get();
            $boards = CustomData::where('key_name','board')->where('parent_id',0)->orderBy('name','asc')->get();
            $resolvedLocationLabel = $locationLabel;
            if ($resolvedLocationLabel === '') {
                if ($pincode !== '' && $area !== '') {
                    $resolvedLocationLabel = "{$pincode} ({$area})";
                } elseif ($pincode !== '') {
                    $resolvedLocationLabel = $pincode;
                } elseif ($area !== '') {
                    $resolvedLocationLabel = $area;
                } elseif (!empty($request->search_city) && $request->search_city !== '0') {
                    $resolvedLocationLabel = (string) $request->search_city;
                } elseif (!empty($request->search_state) && $request->search_state !== '0') {
                    $resolvedLocationLabel = (string) $request->search_state;
                }
            }

            $totalMatches = $lists->total();
            $tutorWord = $totalMatches === 1 ? 'Tutor' : 'Tutors';
            if ($radius > 0 && !$radiusFallback) {
                $resultsSummary = $resolvedLocationLabel !== ''
                    ? "{$totalMatches} {$tutorWord} found within {$radius} km of {$resolvedLocationLabel}"
                    : "{$totalMatches} {$tutorWord} found within {$radius} km";
            } elseif ($resolvedLocationLabel !== '') {
                $resultsSummary = "{$totalMatches} {$tutorWord} available in {$resolvedLocationLabel}";
            } elseif ($filterMode === 'near_me') {
                $resultsSummary = "{$totalMatches} {$tutorWord} found near your location";
            } else {
                $resultsSummary = "{$totalMatches} {$tutorWord} available";
            }

            $searchdetails = [
                'lookingfor' => $request->lookingfor ?? 'teacher',
                'search_state' => $request->search_state ?? '0',
                'search_district' => $request->search_district ?? '0',
                'search_city' => $request->search_city ?? '0',
                'search_board' => $request->search_board ?? '0',
                'search_subject' => $request->search_subject ?? '0',
                'search_gender' => $effectiveGender,
                'gender' => $effectiveGender !== '' ? strtolower($effectiveGender) : 'any',
                'gender_from_profile' => $genderFromProfile,
                'search_radius' => $radius,
                'radius_km' => $radius,
                'keyword' => $keyword,
                'area' => $area,
                'pincode' => $pincode,
                'location_label' => $resolvedLocationLabel,
                'radius_fallback' => $radiusFallback,
                'results_summary' => $resultsSummary,
                'filter_mode' => $filterMode,
                'user_lat' => $userLat,
                'user_lng' => $userLng,
            ];
            return Inertia::render('Front/SearchResults', compact('lists', 'custom_lookups', 'searchdetails', 'states', 'subjects', 'boards'));
        }

        public function showsearchresult(Request $request, $id){
            $searchdetails = Search::where('id', $id)->where('user_id', Auth::id())->first();
            if (!$searchdetails) {
                return redirect()->route('front.search');
            }
            $radius = !empty($searchdetails->radius) ? (float)$searchdetails->radius : 0;
            $userLat = $request->user_lat ?? $request->latitude ?? Session::get('latitude');
            $userLng = $request->user_lng ?? $request->longitude ?? Session::get('longitude');

            $lists = User::select(
                'users.id',
                'users.name',
                'users.email',
                'users.mobile',
                'users.username',
                'users.image',
                'users.type',
                'users.is_active',
                'users.created_at',
                'users.updated_at',
                'teachers.id as tid',
                'teachers.qualification',
                'teachers.gender',
                'teachers.description',
                'teachers.state',
                'teachers.district',
                'teachers.city',
                'teachers.board',
                'teachers.subjects',
                'teachers.experience',
                'teachers.teaching_mode',
                'teachers.timings',
                'teachers.hourly_rate',
                'teachers.is_flying_tutor',
                'teachers.preferred_areas',
                'teachers.latitude',
                'teachers.longitude')
                ->leftJoin('teachers','users.id','=','teachers.user_id')
                ->where('users.type', 'teacher')
                ->whereIn('users.is_active', ['1', 1]);

            if(!empty($searchdetails->state)){
                $lists = $lists->where('teachers.state',$searchdetails->state);
            }
            if(!empty($searchdetails->district)){
                $lists = $lists->where('teachers.district',$searchdetails->district);
            }
            if(!empty($searchdetails->city)){
                $lists = $lists->where('teachers.city',$searchdetails->city);
            }
            if(!empty($searchdetails->board)){
                $board = $searchdetails->board;
                $lists = $lists->whereRaw('FIND_IN_SET(?, teachers.board)', [$board]);
            }
            if(!empty($searchdetails->subject)){
                $subject = $searchdetails->subject;
                $lists = $lists->whereRaw('FIND_IN_SET(?, teachers.subjects)', [$subject]);
            }
            if(!empty($searchdetails->gender)){
                $lists = $lists->where('teachers.gender',$searchdetails->gender);
            }
            
            if(!empty($userLat) && !empty($userLng)){
                $haversine = "( 6371 * acos(
                    least(1.0, greatest(-1.0,
                        cos( radians(?) ) *
                        cos( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) ) *
                        cos( radians( CAST(teachers.longitude AS DECIMAL(10,6)) ) - radians(?) ) +
                        sin( radians(?) ) *
                        sin( radians( CAST(teachers.latitude AS DECIMAL(10,6)) ) )
                    ))
                ) )";
                $lists = $lists->selectRaw("$haversine AS distance", [(float)$userLat, (float)$userLng, (float)$userLat]);

                if($radius > 0){
                    $lists = $lists->whereNotNull('teachers.latitude')
                                   ->where('teachers.latitude', '!=', '')
                                   ->whereNotNull('teachers.longitude')
                                   ->where('teachers.longitude', '!=', '')
                                   ->having("distance", "<=", $radius)
                                   ->orderBy('distance', 'asc');
                }
            }

            $lists = $lists->paginate(20)->withQueryString();
            $lists = $this->enrichTeacherLists($lists);
            $custom_lookups = CustomData::pluck('name', 'id')->toArray();
            $states = CustomData::where('key_name', 'state')->where('parent_id', 0)->orderBy('name', 'asc')->get(['id', 'name']);
            $subjects = CustomData::where('key_name', 'subject')->orderBy('name', 'asc')->get(['id', 'name']);
            $boards = CustomData::where('key_name', 'board')->orderBy('name', 'asc')->get(['id', 'name']);
            $searchdetails = [
                'search_state' => $searchdetails->state ?? '',
                'search_district' => $searchdetails->district ?? '',
                'search_city' => $searchdetails->city ?? '',
                'search_board' => $searchdetails->board ?? '',
                'search_subject' => $searchdetails->subject ?? '',
                'search_gender' => $searchdetails->gender ?? '',
                'radius' => $radius,
                'user_lat' => $userLat,
                'user_lng' => $userLng,
            ];
            return Inertia::render('Front/SearchResults', compact('lists', 'searchdetails', 'custom_lookups', 'states', 'subjects', 'boards'));
        }

        private function enrichTeacherLists($lists)
        {
            $qualIds = [];
            $allSubIds = [];
            $allBoardIds = [];
            $modeIds = [];

            foreach ($lists->getCollection() as $item) {
                if (!empty($item->qualification)) {
                    $qualIds = array_merge($qualIds, explode(',', (string)$item->qualification));
                }
                if (!empty($item->subjects)) {
                    $allSubIds = array_merge($allSubIds, explode(',', (string)$item->subjects));
                }
                if (!empty($item->board)) {
                    $allBoardIds = array_merge($allBoardIds, explode(',', (string)$item->board));
                }
                if (!empty($item->teaching_mode)) {
                    $modeIds = array_merge($modeIds, explode(',', (string)$item->teaching_mode));
                }
            }

            $idsToLookup = array_unique(array_filter(array_map('trim', array_merge($qualIds, $allSubIds, $allBoardIds, $modeIds))));
            $lookup = !empty($idsToLookup)
                ? CustomData::whereIn('id', $idsToLookup)->pluck('name', 'id')->toArray()
                : [];

            $listUserIds = $lists->getCollection()->pluck('id')->filter()->map(fn ($id) => (int) $id)->all();
            $premiumUserMap = \App\Services\TeacherSubscriptionService::getActivePremiumUserIds($listUserIds);
            $verifiedUserMap = \App\Services\TeacherVerificationService::getApprovedVerifiedUserIds($listUserIds);

            $viewer = Auth::user();
            $viewerFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($viewer);
            $approvedTeacherMap = \App\Services\StudentUnlockService::getApprovedTeacherIdMap($viewer);
            $pendingTeacherMap = \App\Services\StudentUnlockService::getPendingTeacherIdMap($viewer);

            $lists->getCollection()->transform(function ($item) use ($lookup, $premiumUserMap, $verifiedUserMap, $viewer, $viewerFlags, $approvedTeacherMap, $pendingTeacherMap) {
                if (!empty($item->qualification)) {
                    $qIds = array_filter(array_map('trim', explode(',', (string)$item->qualification)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $qIds));
                    $item->qualification_name = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->qualification_name = '';
                }

                if (!empty($item->subjects)) {
                    $subIds = array_filter(array_map('trim', explode(',', (string)$item->subjects)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $subIds));
                    $item->subject_names = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->subject_names = '';
                }

                if (!empty($item->board)) {
                    $boardIds = array_filter(array_map('trim', explode(',', (string)$item->board)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $boardIds));
                    $item->board_names = !empty($names) ? implode(', ', $names) : '';
                } else {
                    $item->board_names = '';
                }

                if (!empty($item->teaching_mode)) {
                    $tIds = array_filter(array_map('trim', explode(',', (string)$item->teaching_mode)));
                    $names = array_filter(array_map(fn($id) => $lookup[$id] ?? (is_numeric($id) ? null : $id), $tIds));
                    $item->teaching_mode_name = !empty($names) ? implode(', ', $names) : (is_numeric($item->teaching_mode) ? '' : $item->teaching_mode);
                } else {
                    $item->teaching_mode_name = '';
                }

                $item->distance = isset($item->distance) && !is_null($item->distance) ? round((float)$item->distance, 2) : null;
                $item->is_premium = isset($premiumUserMap[(int) ($item->user_id ?? $item->id)]);
                $item->is_document_verified = isset($verifiedUserMap[(int) ($item->user_id ?? $item->id)]);

                $tId = !empty($item->tid) ? (int) $item->tid : null;
                $ownerUserId = (int) ($item->user_id ?? $item->id);
                $isOwnerOrAdmin = $viewerFlags['is_admin']
                    || (!$viewerFlags['is_student'] && $viewer && (int) $viewer->id === $ownerUserId);
                $isApprovedStudent = $viewerFlags['is_student'] && $tId !== null && isset($approvedTeacherMap[$tId]);
                $isUnlocked = $isOwnerOrAdmin || $isApprovedStudent;
                $item->teacher_id = $tId;
                $item->is_unlocked = $isUnlocked;
                $item->contact_unlocked = $isUnlocked;
                $item->unlock_status = $isOwnerOrAdmin
                    ? 'owner_or_admin'
                    : ($isApprovedStudent
                        ? 'approved'
                        : ($viewerFlags['is_student']
                            ? ($tId !== null && isset($pendingTeacherMap[$tId]) ? 'pending' : 'locked')
                            : ($viewer ? 'non_student' : 'guest_locked')));
                $item->has_coordinates = !empty($item->latitude) && !empty($item->longitude);
                if (!$isUnlocked) {
                    $item->email = null;
                    $item->mobile = null;
                    $item->whatsapp = null;
                    $item->address = null;
                    $item->street = null;
                    $item->block = null;
                    $item->post_office = null;
                    $item->police_station = null;
                    $item->pincode = null;
                    $item->latitude = null;
                    $item->longitude = null;
                }

                return $item;
            });

            return $lists;
        }

        public function searchhistory(){
            $searchlist = Search::orderBy('id','desc')->where('user_id',Auth::user()->id);
            $searchlist = $searchlist->paginate(20)->withQueryString();

            return Inertia::render('Dashboard/SearchHistory', compact('searchlist'));
        }

        public function searchdestroy($id)
        {
            $searchlist = Search::where('id', $id)->where('user_id', Auth::id())->firstOrFail();
            $searchlist->forceDelete();
            return redirect()->back()->withSuccess('Record deleted successfully.');
        } 

        public function team(Request $request){
            $allTeachers = $this->sanitizePublicTeacherModels(Common::teachers());
            $subjectParam = $request->get('subject');

            $selectedSubject = null;
            $allSubjects = CustomData::where('key_name', 'subject')
                ->where('is_active', '1')
                ->orderBy('name', 'asc')
                ->get(['id', 'name']);

            if (!empty($subjectParam)) {
                $selectedSubject = CustomData::where('key_name', 'subject')
                    ->where(function ($q) use ($subjectParam) {
                        if (is_numeric($subjectParam)) {
                            $q->where('id', $subjectParam);
                        } else {
                            $q->where('name', 'like', $subjectParam)
                              ->orWhereRaw("LOWER(REPLACE(name, ' ', '-')) = ?", [strtolower($subjectParam)]);
                        }
                    })
                    ->first();
            }

            if ($selectedSubject) {
                $subId = (string)$selectedSubject->id;
                $subNameLower = strtolower(trim($selectedSubject->name));

                $teachers = $allTeachers->filter(function ($t) use ($subId, $subNameLower) {
                    $rawSubjects = (string)($t->subjects ?? '');
                    if (empty($rawSubjects)) {
                        return false;
                    }
                    $parts = array_filter(array_map('trim', explode(',', $rawSubjects)));
                    foreach ($parts as $part) {
                        if ($part === $subId || strtolower($part) === $subNameLower) {
                            return true;
                        }
                    }
                    return false;
                })->values();
            } else {
                $teachers = $allTeachers;
            }

            $viewer = Auth::user();
            $viewerFlags = \App\Http\Middleware\EnsureUserRole::resolveRoleFlags($viewer);
            $approvedTeacherMap = \App\Services\StudentUnlockService::getApprovedTeacherIdMap($viewer);
            $pendingTeacherMap = \App\Services\StudentUnlockService::getPendingTeacherIdMap($viewer);

            $teachers = $teachers->map(function ($t) use ($viewer, $viewerFlags, $approvedTeacherMap, $pendingTeacherMap) {
                $tId = (int) $t->id;
                $isOwnerOrAdmin = $viewerFlags['is_admin']
                    || (!$viewerFlags['is_student'] && $viewer && (int) $viewer->id === (int) $t->user_id);
                $isApprovedStudent = $viewerFlags['is_student'] && isset($approvedTeacherMap[$tId]);
                $isUnlocked = $isOwnerOrAdmin || $isApprovedStudent;
                $t->teacher_id = $tId;
                $t->is_unlocked = $isUnlocked;
                $t->contact_unlocked = $isUnlocked;
                $t->unlock_status = $isOwnerOrAdmin
                    ? 'owner_or_admin'
                    : ($isApprovedStudent
                        ? 'approved'
                        : ($viewerFlags['is_student']
                            ? (isset($pendingTeacherMap[$tId]) ? 'pending' : 'locked')
                            : ($viewer ? 'non_student' : 'guest_locked')));
                $t->has_coordinates = !empty($t->latitude) && !empty($t->longitude);
                if (!$isUnlocked) {
                    $t->email = null;
                    $t->mobile = null;
                    $t->whatsapp = null;
                    $t->address = null;
                    $t->street = null;
                    $t->block = null;
                    $t->post_office = null;
                    $t->police_station = null;
                    $t->pincode = null;
                    $t->latitude = null;
                    $t->longitude = null;
                    if ($t->relationLoaded('user') && $t->user) {
                        $t->user->email = null;
                        $t->user->mobile = null;
                        $t->user->address = null;
                        $t->user->area = null;
                        $t->user->pincode = null;
                    }
                }
                return $t;
            })->values();

            return Inertia::render('Front/Team', [
                'teachers' => $teachers,
                'selectedSubject' => $selectedSubject ? [
                    'id' => $selectedSubject->id,
                    'name' => $selectedSubject->name,
                ] : null,
                'allSubjects' => $allSubjects,
            ]);
        }

        public function subjects(){
            $subjects = CustomData::where('key_name', 'subject')
                ->where('is_active', '1')
                ->orderBy('name', 'asc')
                ->get();

            $teachers = Teacher::with('user')
                ->whereHas('user', function ($q) {
                    $q->whereNull('deleted_at');
                })
                ->get();

            // MULTIPLE SUBJECTS RULE:
            // If a teacher teaches multiple subjects (e.g., "13,14" for English & Math),
            // they are counted individually in each of those subjects (+1 English, +1 Math).
            $subjectCards = $subjects->map(function ($s) use ($teachers) {
                $subId = (string)$s->id;
                $subNameLower = strtolower(trim($s->name));

                $count = $teachers->filter(function ($t) use ($subId, $subNameLower) {
                    $rawSubjects = (string)($t->subjects ?? '');
                    if (empty($rawSubjects)) {
                        return false;
                    }
                    $parts = array_filter(array_map('trim', explode(',', $rawSubjects)));
                    foreach ($parts as $part) {
                        if ($part === $subId || strtolower($part) === $subNameLower) {
                            return true;
                        }
                    }
                    return false;
                })->count();

                $icon = match ($subNameLower) {
                    'math', 'mathematics' => 'bi-calculator-fill',
                    'physics' => 'bi-lightning-charge-fill',
                    'chemistry' => 'bi-droplet-fill',
                    'biology' => 'bi-heart-pulse-fill',
                    'english' => 'bi-book-half',
                    'hindi' => 'bi-translate',
                    'social studies', 'history', 'geography' => 'bi-globe-americas',
                    'computer', 'computer science' => 'bi-laptop-fill',
                    default => 'bi-journal-bookmark-fill',
                };

                $badgeColor = match ($subNameLower) {
                    'math', 'mathematics' => '#0284c7',
                    'physics' => '#d97706',
                    'chemistry' => '#059669',
                    'biology' => '#dc2626',
                    'english' => '#7c3aed',
                    'hindi' => '#ea580c',
                    'social studies' => '#0891b2',
                    default => '#2563eb',
                };

                $description = match ($subNameLower) {
                    'math', 'mathematics' => 'Algebra, Geometry, Calculus, Trigonometry, and board exam numericals with step-by-step problem solving.',
                    'physics' => 'Mechanics, Electromagnetism, Optics, formula mastery, and concept-based numerical preparation.',
                    'chemistry' => 'Organic reaction mechanisms, Inorganic periodic trends, equations, and Physical Chemistry formulas.',
                    'biology' => 'Botany, Zoology, Genetics, human physiology diagrams, and foundation preparation for NEET.',
                    'english' => 'Comprehensive grammar, creative writing, prose, poetry analysis, and spoken English fluency.',
                    'hindi' => 'Vyakaran, Sahitya, Kavita vishleshan, and scoring structured answer presentation for exams.',
                    'social studies' => 'History timeline mastery, Civics, Geography map pointing, and structured school board exam answers.',
                    'computer', 'computer science' => 'Coding foundations, Python, Java, computer applications, and basic AI research tools.',
                    default => 'Personalized 1-on-1 tutoring, doubt resolution, previous years questions, and regular mock assessments.',
                };

                return [
                    'id' => $s->id,
                    'name' => $s->name,
                    'slug' => Str::slug($s->name),
                    'teacher_count' => $count,
                    'icon' => $icon,
                    'badge_color' => $badgeColor,
                    'description' => $description,
                    'grades' => 'Class 1 – 12 & Competitive',
                    'boards' => 'CBSE, ICSE, WBBSE',
                ];
            });

            return Inertia::render('Front/Subjects', [
                'subjects' => $subjectCards,
                'totalTeachers' => $teachers->count(),
            ]);
        }

        public function contact(){
            return Inertia::render('Front/Contact');
        }

        public function contactpost(Request $request){
            $validator = Validator::make($request->all(), [
                'name' => 'required|string|max:190',
                'phone' => 'required|string|max:30',
                'email' => 'nullable|email|max:190',
                'message' => 'nullable|string',
            ], [
                'name.required' => trans('Please provide your name.'),
                'phone.required' => trans('Please provide your phone or WhatsApp number.'),
            ]);

            if ($validator->fails()) {
                return ['status' => 400, 'message' => $validator->errors()->first()];
            }

            // Build structured inquiry message if extra fields are passed
            $parts = [];
            if ($request->filled('student_class')) {
                $parts[] = "Class/Level: " . strip_tags($request->student_class);
            }
            if ($request->filled('course_subject')) {
                $parts[] = "Subject/Course: " . strip_tags($request->course_subject);
            }
            if ($request->filled('learning_mode')) {
                $parts[] = "Preferred Mode: " . strip_tags($request->learning_mode);
            }
            if ($request->filled('teacher_name')) {
                $parts[] = "Educator: " . strip_tags($request->teacher_name);
            }
            if ($request->filled('message')) {
                $parts[] = "Notes: " . strip_tags($request->message);
            }

            $formattedMessage = !empty($parts) ? implode("\n", $parts) : ($request->message ?? 'Inquiry via website');

            $data = new ContactUs;
            $data->name = $request->name;
            $data->email = $request->email ?: 'inquiry@thelocaltutors.com';
            $data->phone = $request->phone;
            $data->message = $formattedMessage;
            $data->is_read = 0;
            $data->save();

            return [
                'status' => 200,
                'message' => 'Thank you! Your inquiry has been received. Our coordinator will contact you on WhatsApp / Phone within 2 hours.'
            ];
        }

        

       
        public function ourmission(Request $request){        
            $pageData = SinglePage::where('id',1)->first();
            return Inertia::render('Front/OurMission',compact('pageData'));
        }

        public function ourvision(Request $request){        
            $pageData = SinglePage::where('id',2)->first();
            return Inertia::render('Front/OurVision',compact('pageData'));
        }

        public function about(Request $request){        
            $pageData = SinglePage::where('id',3)->first();
            $pageDatax = SinglePage::where('id',4)->first();
            return Inertia::render('Front/About',compact('pageData','pageDatax'));
        }
 
      


        public function getDistrictAjax($id){
            $data = CustomData::where('key_name','state')->where('parent_id',$id)->get();
            return response()->json($data);
        }

        //save lat/long in session and cookies
        public function savelatlong($lt, $lg){
            Session::put('latitude', (string)$lt);
            Session::put('longitude', (string)$lg);
            \Illuminate\Support\Facades\Cookie::queue('user_lat', (string)$lt, 43200);
            \Illuminate\Support\Facades\Cookie::queue('user_lng', (string)$lg, 43200);
            return response()->json([
                "status" => 200,
                "message" => 'Save '.$lt.'-'.$lg,
                "latitude" => $lt,
                "longitude" => $lg
            ]);
        }

        /**
         * Live dynamic autocomplete suggestions for the Hero Search Bar.
         * Queries active, non-deleted records across course_categories, courses,
         * institutions (coaching_institute, school, college, university),
         * custom_data subjects, and verified teachers/tutors.
         */
        public function searchSuggestions(Request $request)
        {
            $category = strtolower(trim((string) $request->query('category', 'teacher')));
            $q = trim((string) $request->query('q', ''));
            $maxTotal = 10;

            $validCategories = ['teacher', 'course', 'coaching-center', 'schools', 'college', 'university'];
            if (!in_array($category, $validCategories, true)) {
                $category = 'teacher';
            }

            $headingMap = [
                'teacher'         => $q === '' ? 'Popular Categories, Subjects & Tutors' : 'Matching Categories, Subjects & Tutors',
                'course'          => $q === '' ? 'Popular Course Categories & Courses' : 'Matching Course Categories & Courses',
                'coaching-center' => $q === '' ? 'Featured Coaching Institutes' : 'Matching Coaching Institutes',
                'schools'         => $q === '' ? 'Featured Schools' : 'Matching Schools',
                'college'         => $q === '' ? 'Featured Colleges' : 'Matching Colleges',
                'university'      => $q === '' ? 'Featured Universities' : 'Matching Universities',
            ];

            $primaryItems = [];
            $seenKeys = [];

            $pushItems = function (array &$target, array $candidates, int $limit) use (&$seenKeys) {
                foreach ($candidates as $item) {
                    if (count($target) >= $limit) {
                        break;
                    }
                    if (!isset($seenKeys[$item['key']])) {
                        $seenKeys[$item['key']] = true;
                        $target[] = $item;
                    }
                }
            };

            $institutionType = \App\Models\Institution::resolveTypeFromSearch($category);
            $isPinLike = $q !== '' && preg_match('/^\d{3,6}$/', $q) === 1;
            $locationItems = [];

            if ($category === 'teacher') {
                $locationItems = $this->querySuggestionLocations($q, $isPinLike ? 6 : 4);
                if ($q === '') {
                    $pushItems($primaryItems, $this->querySuggestionCategories('', 4), 4);
                    $pushItems($primaryItems, $this->querySuggestionSubjects('', 2), 6);
                    $pushItems($primaryItems, $this->querySuggestionTutors('', 2), 8);
                } else {
                    $pushItems($primaryItems, $this->querySuggestionCategories($q, 4), 4);
                    $pushItems($primaryItems, $this->querySuggestionSubjects($q, 2), 6);
                    $pushItems($primaryItems, $this->querySuggestionTutors($q, 3), 9);
                    $pushItems($primaryItems, $this->querySuggestionCourses($q, 2), $maxTotal);
                }
            } elseif ($category === 'course') {
                if ($q === '') {
                    $pushItems($primaryItems, $this->querySuggestionCategories('', 6), 6);
                    $pushItems($primaryItems, $this->querySuggestionCourses('', 4), $maxTotal);
                } else {
                    $pushItems($primaryItems, $this->querySuggestionCategories($q, 5), 5);
                    $pushItems($primaryItems, $this->querySuggestionCourses($q, 5), $maxTotal);
                }
            } elseif ($institutionType !== null) {
                $pushItems($primaryItems, $this->querySuggestionInstitutions($institutionType, $q, 8), 8);
            }

            $groups = [];
            // If user typed a PIN code under Tutors, show matching PIN/location counts first!
            if ($category === 'teacher' && $isPinLike && !empty($locationItems)) {
                $groups[] = [
                    'label'       => 'Locations & PIN Codes with Available Tutors',
                    'is_fallback' => false,
                    'items'       => $locationItems,
                ];
            }

            if (!empty($primaryItems)) {
                $groups[] = [
                    'label'       => $headingMap[$category],
                    'is_fallback' => false,
                    'items'       => $primaryItems,
                ];
            }

            // Show matching tutor locations & live teacher counts as a dedicated group for Tutors
            if ($category === 'teacher' && !$isPinLike && !empty($locationItems)) {
                $groups[] = [
                    'label'       => $q === ''
                        ? 'Popular Tutor Locations'
                        : 'Locations & PIN Codes with Available Tutors',
                    'is_fallback' => false,
                    'items'       => array_slice($locationItems, 0, $q === '' ? 3 : 4),
                ];
            }

            // Cross-category fallback when user types a specific keyword and primary matches are few or empty
            $currentCount = array_reduce($groups, fn ($carry, $g) => $carry + count($g['items']), 0);
            if ($q !== '' && $currentCount < 4) {
                $remaining = max(0, $maxTotal - $currentCount);
                $fallbackItems = [];

                if ($remaining > 0) {
                    // Always check tutor PIN codes / locations if not already included
                    if ($category !== 'teacher') {
                        $pushItems($fallbackItems, $this->querySuggestionLocations($q, $isPinLike ? 5 : 3), $remaining);
                    }

                    if ($institutionType !== null) {
                        // Selected an institution type: check other institution types first, then categories, courses, tutors
                        $pushItems($fallbackItems, $this->querySuggestionInstitutions(null, $q, 4, $institutionType), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionCategories($q, 3), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionCourses($q, 3), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionTutors($q, 2), $remaining);
                    } elseif ($category === 'course') {
                        // Selected Courses: check institutions, subjects, tutors
                        $pushItems($fallbackItems, $this->querySuggestionInstitutions(null, $q, 4), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionSubjects($q, 2), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionTutors($q, 2), $remaining);
                    } else {
                        // Selected Tutors: check institutions & courses
                        $pushItems($fallbackItems, $this->querySuggestionInstitutions(null, $q, 4), $remaining);
                        $pushItems($fallbackItems, $this->querySuggestionCourses($q, 3), $remaining);
                    }
                }

                if (!empty($fallbackItems)) {
                    $groups[] = [
                        'label'       => empty($groups)
                            ? 'Matching Results in Other Categories'
                            : 'Also Found in Other Categories',
                        'is_fallback' => true,
                        'items'       => $fallbackItems,
                    ];
                }
            }

            $total = array_reduce($groups, fn ($carry, $g) => $carry + count($g['items']), 0);

            return response()->json([
                'heading'  => $headingMap[$category],
                'category' => $category,
                'query'    => $q,
                'groups'   => $groups,
                'total'    => $total,
            ]);
        }

        private function querySuggestionCategories(string $q, int $limit): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('course_categories')) {
                return [];
            }

            $query = CourseCategory::whereIn('is_active', ['1', 1]);
            if ($q !== '') {
                $query->where(function ($sub) use ($q) {
                    $sub->where('title', 'LIKE', "%{$q}%")
                        ->orWhere('description', 'LIKE', "%{$q}%")
                        ->orWhere('slug', 'LIKE', "%{$q}%");
                });
            }

            $rows = $query->orderBy('title', 'asc')->limit($limit)->get(['id', 'title', 'slug', 'description']);

            return $rows->map(function ($cat) {
                $desc = trim(strip_tags((string) ($cat->description ?? '')));
                $subtitle = $desc !== ''
                    ? \Illuminate\Support\Str::limit($desc, 72)
                    : 'Course Category • All Boards';

                return [
                    'key'             => 'category-' . $cat->id,
                    'type'            => 'category',
                    'badge'           => 'Category',
                    'badge_class'     => 'bg-primary-subtle text-primary',
                    'icon'            => 'bi-grid-fill',
                    'title'           => $cat->title,
                    'subtitle'        => $subtitle,
                    'url'             => '/course/' . $cat->id . '/' . ($cat->slug ?: \Illuminate\Support\Str::slug($cat->title)),
                    'search_keyword'  => $cat->title,
                    'search_category' => 'course',
                    'subject_id'      => null,
                ];
            })->all();
        }

        private function querySuggestionCourses(string $q, int $limit): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('courses')) {
                return [];
            }

            $query = Course::with(['category:id,title,slug'])
                ->whereIn('is_active', ['1', 1]);

            if ($q !== '') {
                $query->where(function ($sub) use ($q) {
                    $sub->where('name', 'LIKE', "%{$q}%")
                        ->orWhere('description', 'LIKE', "%{$q}%")
                        ->orWhere('teaching_mode', 'LIKE', "%{$q}%")
                        ->orWhere('target_level', 'LIKE', "%{$q}%")
                        ->orWhereHas('category', function ($cq) use ($q) {
                            $cq->where('title', 'LIKE', "%{$q}%");
                        });
                });
            }

            $rows = $query->orderByDesc('id')->limit($limit)->get([
                'id', 'name', 'category_id', 'teaching_mode', 'price', 'price_type', 'duration', 'target_level',
            ]);

            return $rows->map(function ($course) {
                $parts = [];
                if ($course->category && $course->category->title) {
                    $parts[] = $course->category->title;
                }
                if (!empty($course->teaching_mode)) {
                    $parts[] = $course->teaching_mode;
                }
                if (!empty($course->price) && (float) $course->price > 0) {
                    $priceStr = '₹' . number_format((float) $course->price, 0);
                    if (!empty($course->price_type)) {
                        $priceStr .= '/' . $course->price_type;
                    }
                    $parts[] = $priceStr;
                }
                if (empty($parts) && !empty($course->target_level)) {
                    $parts[] = $course->target_level;
                }

                return [
                    'key'             => 'course-' . $course->id,
                    'type'            => 'course',
                    'badge'           => 'Course',
                    'badge_class'     => 'bg-danger-subtle text-danger',
                    'icon'            => 'bi-journal-bookmark-fill',
                    'title'           => $course->name,
                    'subtitle'        => !empty($parts) ? implode(' • ', $parts) : 'Active Course',
                    'url'             => '/course_details/' . $course->id . '/' . $course->slug,
                    'search_keyword'  => $course->name,
                    'search_category' => 'course',
                    'subject_id'      => null,
                ];
            })->all();
        }

        private function querySuggestionSubjects(string $q, int $limit): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('custom_data')) {
                return [];
            }

            $query = CustomData::where('key_name', 'subject')
                ->whereIn('is_active', ['1', 1]);

            if ($q !== '') {
                $query->where('name', 'LIKE', "%{$q}%");
            }

            $rows = $query->orderBy('name', 'asc')->limit($limit)->get(['id', 'name']);

            return $rows->map(function ($sub) {
                return [
                    'key'             => 'subject-' . $sub->id,
                    'type'            => 'subject',
                    'badge'           => 'Subject',
                    'badge_class'     => 'bg-info-subtle text-info',
                    'icon'            => 'bi-book',
                    'title'           => $sub->name,
                    'subtitle'        => 'Find home & online tutors for ' . $sub->name,
                    'url'             => '/search?lookingfor=teacher&keyword=' . urlencode($sub->name) . '&search_subject=' . $sub->id . '&filter_mode=all',
                    'search_keyword'  => $sub->name,
                    'search_category' => 'teacher',
                    'subject_id'      => (string) $sub->id,
                ];
            })->all();
        }

        private function querySuggestionTutors(string $q, int $limit): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('users') || !\Illuminate\Support\Facades\Schema::hasTable('teachers')) {
                return [];
            }

            $matchingSubjectIds = [];
            $matchingBoardIds = [];
            if ($q !== '' && \Illuminate\Support\Facades\Schema::hasTable('custom_data')) {
                $matchingSubjectIds = CustomData::where('key_name', 'subject')
                    ->whereIn('is_active', ['1', 1])
                    ->where('name', 'LIKE', "%{$q}%")
                    ->pluck('id')
                    ->toArray();
                $matchingBoardIds = CustomData::where('key_name', 'board')
                    ->whereIn('is_active', ['1', 1])
                    ->where('name', 'LIKE', "%{$q}%")
                    ->pluck('id')
                    ->toArray();
            }

            $query = User::select(
                'users.id',
                'users.name',
                'teachers.city',
                'teachers.address',
                'teachers.subjects',
                'teachers.experience',
                'teachers.teaching_mode'
            )
                ->join('teachers', 'users.id', '=', 'teachers.user_id')
                ->where('users.type', 'teacher')
                ->whereIn('users.is_active', ['1', 1])
                ->whereNull('users.deleted_at')
                ->whereNull('teachers.deleted_at');

            if ($q !== '') {
                $query->where(function ($sub) use ($q, $matchingSubjectIds, $matchingBoardIds) {
                    $sub->where('users.name', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.description', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.city', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.address', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.preferred_areas', 'LIKE', "%{$q}%");
                    foreach ($matchingSubjectIds as $subId) {
                        $sub->orWhereRaw('FIND_IN_SET(?, teachers.subjects)', [$subId]);
                    }
                    foreach ($matchingBoardIds as $boardId) {
                        $sub->orWhereRaw('FIND_IN_SET(?, teachers.board)', [$boardId]);
                    }
                });
            }

            $rows = $query->orderByDesc('users.id')->limit($limit)->get();

            // Preload subject names for concise tutor subtitles
            $allSubIds = [];
            foreach ($rows as $r) {
                if (!empty($r->subjects)) {
                    foreach (explode(',', (string) $r->subjects) as $id) {
                        if (is_numeric(trim($id))) {
                            $allSubIds[] = (int) trim($id);
                        }
                    }
                }
            }
            $subjectNameMap = !empty($allSubIds)
                ? CustomData::whereIn('id', array_unique($allSubIds))->pluck('name', 'id')->toArray()
                : [];

            return $rows->map(function ($tutor) use ($subjectNameMap) {
                $parts = [];
                if (!empty($tutor->subjects)) {
                    $names = [];
                    foreach (explode(',', (string) $tutor->subjects) as $id) {
                        $trimmed = trim($id);
                        if ($trimmed === '') {
                            continue;
                        }
                        if (is_numeric($trimmed) && isset($subjectNameMap[(int) $trimmed])) {
                            $names[] = $subjectNameMap[(int) $trimmed];
                        } elseif (!is_numeric($trimmed)) {
                            $names[] = $trimmed;
                        }
                    }
                    if (!empty($names)) {
                        $parts[] = implode(', ', array_slice($names, 0, 3));
                    }
                }
                if (!empty($tutor->city)) {
                    $parts[] = $tutor->city;
                } elseif (!empty($tutor->address)) {
                    $parts[] = \Illuminate\Support\Str::limit($tutor->address, 36);
                }
                if (!empty($tutor->experience)) {
                    $parts[] = $tutor->experience . ' yrs exp';
                }

                return [
                    'key'             => 'tutor-' . $tutor->id,
                    'type'            => 'tutor',
                    'badge'           => 'Tutor',
                    'badge_class'     => 'bg-primary-subtle text-primary',
                    'icon'            => 'bi-person-video3',
                    'title'           => $tutor->name,
                    'subtitle'        => !empty($parts) ? implode(' • ', $parts) : 'Verified Tutor',
                    'url'             => '/search?lookingfor=teacher&keyword=' . urlencode($tutor->name) . '&filter_mode=all',
                    'search_keyword'  => $tutor->name,
                    'search_category' => 'teacher',
                    'subject_id'      => null,
                ];
            })->all();
        }

        private function querySuggestionInstitutions(?string $institutionType, string $q, int $limit, ?string $excludeType = null): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('institutions')) {
                return [];
            }

            $query = \App\Models\Institution::publiclyVisible();

            if ($institutionType !== null) {
                $query->where('institution_type', $institutionType);
            } elseif ($excludeType !== null) {
                $query->where('institution_type', '!=', $excludeType);
            }

            if ($q !== '') {
                $query->where(function ($sub) use ($q) {
                    $sub->where('name', 'LIKE', "%{$q}%")
                        ->orWhere('tagline', 'LIKE', "%{$q}%")
                        ->orWhere('area', 'LIKE', "%{$q}%")
                        ->orWhere('city', 'LIKE', "%{$q}%")
                        ->orWhere('district', 'LIKE', "%{$q}%")
                        ->orWhere('state', 'LIKE', "%{$q}%")
                        ->orWhere('address', 'LIKE', "%{$q}%")
                        ->orWhere('overview', 'LIKE', "%{$q}%")
                        ->orWhere('details', 'LIKE', "%{$q}%")
                        ->orWhereHas('programs', function ($pq) use ($q) {
                            $pq->where('title', 'LIKE', "%{$q}%")
                               ->orWhere('level', 'LIKE', "%{$q}%");
                        });
                });
            }

            $rows = $query->orderByDesc('verified_badge')
                ->orderByDesc('id')
                ->limit($limit)
                ->get([
                    'id', 'institution_type', 'name', 'slug', 'tagline',
                    'area', 'city', 'state', 'ownership_type', 'details', 'verified_badge',
                ]);

            $badgeMeta = [
                'coaching_institute' => ['badge' => 'Coaching',   'badge_class' => 'bg-success-subtle text-success', 'icon' => 'bi-building'],
                'school'             => ['badge' => 'School',     'badge_class' => 'bg-warning-subtle text-dark',    'icon' => 'bi-backpack4'],
                'college'            => ['badge' => 'College',    'badge_class' => 'bg-info-subtle text-info',       'icon' => 'bi-mortarboard'],
                'university'         => ['badge' => 'University', 'badge_class' => 'bg-purple-subtle text-purple',   'icon' => 'bi-bank'],
            ];

            return $rows->map(function ($inst) use ($badgeMeta) {
                $meta = $badgeMeta[$inst->institution_type] ?? [
                    'badge'       => 'Institution',
                    'badge_class' => 'bg-secondary-subtle text-secondary',
                    'icon'        => 'bi-building',
                ];

                $locationParts = array_filter([$inst->area, $inst->city, $inst->state]);
                $subtitleParts = [];
                if (!empty($locationParts)) {
                    $subtitleParts[] = implode(', ', array_slice($locationParts, 0, 2));
                }

                $details = is_array($inst->details) ? $inst->details : [];
                $extraInfo = $details['board']
                    ?? $details['boards']
                    ?? $details['affiliation']
                    ?? $details['affiliated_university']
                    ?? $details['university_type']
                    ?? $details['exam_categories']
                    ?? $inst->ownership_type
                    ?? null;

                if (is_array($extraInfo)) {
                    $extraInfo = implode(', ', array_slice(array_filter($extraInfo), 0, 3));
                }
                if (!empty($extraInfo) && is_string($extraInfo)) {
                    $subtitleParts[] = $extraInfo;
                } elseif (empty($subtitleParts) && !empty($inst->tagline)) {
                    $subtitleParts[] = \Illuminate\Support\Str::limit($inst->tagline, 60);
                }

                return [
                    'key'             => 'institution-' . $inst->id,
                    'type'            => $inst->institution_type,
                    'badge'           => $meta['badge'],
                    'badge_class'     => $meta['badge_class'],
                    'icon'            => $meta['icon'],
                    'title'           => $inst->name,
                    'subtitle'        => !empty($subtitleParts) ? implode(' • ', $subtitleParts) : $inst->type_label,
                    'url'             => '/institutions/' . $inst->slug,
                    'search_keyword'  => $inst->name,
                    'search_category' => \App\Models\Institution::TYPE_TO_SEARCH[$inst->institution_type] ?? 'coaching-center',
                    'subject_id'      => null,
                ];
            })->all();
        }

        /**
         * Query active, non-deleted tutors grouped by PIN code, Area/Locality, City, and State
         * with live teacher counts and averaged coordinates (when available).
         */
        private function querySuggestionLocations(string $q, int $limit): array
        {
            if (!\Illuminate\Support\Facades\Schema::hasTable('users') || !\Illuminate\Support\Facades\Schema::hasTable('teachers')) {
                return [];
            }

            $qLower = mb_strtolower(trim($q));
            $isDigits = $qLower !== '' && preg_match('/^\d+$/', $qLower) === 1;

            // Load active, non-deleted tutor location fields using parameterized Eloquent query
            $query = User::select(
                'users.id',
                'teachers.pincode',
                'teachers.post_office',
                'teachers.block',
                'teachers.street',
                'teachers.address',
                'teachers.city',
                'teachers.district',
                'teachers.state',
                'teachers.latitude',
                'teachers.longitude'
            )
                ->join('teachers', 'users.id', '=', 'teachers.user_id')
                ->where('users.type', 'teacher')
                ->whereIn('users.is_active', ['1', 1])
                ->whereNull('users.deleted_at')
                ->whereNull('teachers.deleted_at');

            if ($qLower !== '') {
                $matchingLocationIds = \Illuminate\Support\Facades\Schema::hasTable('custom_data')
                    ? CustomData::where('key_name', 'state')
                        ->whereIn('is_active', ['1', 1])
                        ->where('name', 'LIKE', "%{$q}%")
                        ->pluck('id')
                        ->map(fn ($id) => (string) $id)
                        ->toArray()
                    : [];

                $query->where(function ($sub) use ($q, $matchingLocationIds) {
                    $sub->where('teachers.pincode', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.post_office', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.block', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.street', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.address', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.city', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.district', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.state', 'LIKE', "%{$q}%")
                        ->orWhere('teachers.preferred_areas', 'LIKE', "%{$q}%");
                    if (!empty($matchingLocationIds)) {
                        $sub->orWhereIn('teachers.city', $matchingLocationIds)
                            ->orWhereIn('teachers.district', $matchingLocationIds)
                            ->orWhereIn('teachers.state', $matchingLocationIds);
                    }
                });
            }

            $rows = $query->get();
            if ($rows->isEmpty()) {
                return [];
            }

            // Resolve numeric state/district/city IDs from custom_data if present
            $locationLookup = \Illuminate\Support\Facades\Schema::hasTable('custom_data')
                ? CustomData::where('key_name', 'state')->pluck('name', 'id')->toArray()
                : [];

            $resolvePlace = function ($val) use ($locationLookup): string {
                $str = trim((string) ($val ?? ''));
                if ($str === '' || $str === '0') {
                    return '';
                }
                if (ctype_digit($str) && isset($locationLookup[(int) $str])) {
                    return trim((string) $locationLookup[(int) $str]);
                }
                return ctype_digit($str) ? '' : $str;
            };

            $pinBuckets = [];
            $areaBuckets = [];
            $cityBuckets = [];
            $stateBuckets = [];

            $addCoord = function (array &$bucket, $lat, $lng): void {
                if ($lat !== null && $lng !== null && $lat !== '' && $lng !== '' && is_numeric($lat) && is_numeric($lng)) {
                    $latF = (float) $lat;
                    $lngF = (float) $lng;
                    if ($latF !== 0.0 || $lngF !== 0.0) {
                        $bucket['lat_sum'] += $latF;
                        $bucket['lng_sum'] += $lngF;
                        $bucket['coord_cnt']++;
                    }
                }
            };

            foreach ($rows as $row) {
                $uid = (int) $row->id;
                $pin = preg_replace('/\s+/', '', trim((string) ($row->pincode ?? '')));
                $city = $resolvePlace($row->city);
                $state = $resolvePlace($row->state);
                $areaName = trim((string) ($row->post_office ?: ($row->block ?: ($row->street ?: ''))));
                if ($areaName === '' && !empty($row->address)) {
                    $firstPart = trim(explode(',', (string) $row->address)[0]);
                    if ($firstPart !== '' && mb_strlen($firstPart) <= 45) {
                        $areaName = $firstPart;
                    }
                }

                // 1. PIN code bucket
                if ($pin !== '') {
                    $pinMatches = $qLower === ''
                        || str_contains(mb_strtolower($pin), $qLower)
                        || ($areaName !== '' && str_contains(mb_strtolower($areaName), $qLower))
                        || ($city !== '' && str_contains(mb_strtolower($city), $qLower));
                    if ($pinMatches) {
                        if (!isset($pinBuckets[$pin])) {
                            $pinBuckets[$pin] = [
                                'pin'       => $pin,
                                'area'      => $areaName,
                                'city'      => $city,
                                'state'     => $state,
                                'users'     => [],
                                'lat_sum'   => 0.0,
                                'lng_sum'   => 0.0,
                                'coord_cnt' => 0,
                            ];
                        }
                        if ($pinBuckets[$pin]['area'] === '' && $areaName !== '') {
                            $pinBuckets[$pin]['area'] = $areaName;
                        }
                        if ($pinBuckets[$pin]['city'] === '' && $city !== '') {
                            $pinBuckets[$pin]['city'] = $city;
                        }
                        if (!isset($pinBuckets[$pin]['users'][$uid])) {
                            $pinBuckets[$pin]['users'][$uid] = true;
                            $addCoord($pinBuckets[$pin], $row->latitude, $row->longitude);
                        }
                    }
                }

                // 2. Area / Locality bucket
                if ($areaName !== '' && !$isDigits) {
                    $areaKey = mb_strtolower($areaName . '|' . $city);
                    $areaMatches = $qLower === ''
                        || str_contains(mb_strtolower($areaName), $qLower)
                        || (!empty($row->address) && str_contains(mb_strtolower((string) $row->address), $qLower));
                    if ($areaMatches) {
                        if (!isset($areaBuckets[$areaKey])) {
                            $areaBuckets[$areaKey] = [
                                'area'      => $areaName,
                                'city'      => $city,
                                'state'     => $state,
                                'users'     => [],
                                'lat_sum'   => 0.0,
                                'lng_sum'   => 0.0,
                                'coord_cnt' => 0,
                            ];
                        }
                        if (!isset($areaBuckets[$areaKey]['users'][$uid])) {
                            $areaBuckets[$areaKey]['users'][$uid] = true;
                            $addCoord($areaBuckets[$areaKey], $row->latitude, $row->longitude);
                        }
                    }
                }

                // 3. City bucket
                if ($city !== '' && !$isDigits) {
                    $cityKey = mb_strtolower($city . '|' . $state);
                    $cityMatches = $qLower === ''
                        || str_contains(mb_strtolower($city), $qLower)
                        || ($state !== '' && str_contains(mb_strtolower($state), $qLower));
                    if ($cityMatches) {
                        if (!isset($cityBuckets[$cityKey])) {
                            $cityBuckets[$cityKey] = [
                                'city'      => $city,
                                'state'     => $state,
                                'users'     => [],
                                'lat_sum'   => 0.0,
                                'lng_sum'   => 0.0,
                                'coord_cnt' => 0,
                            ];
                        }
                        if (!isset($cityBuckets[$cityKey]['users'][$uid])) {
                            $cityBuckets[$cityKey]['users'][$uid] = true;
                            $addCoord($cityBuckets[$cityKey], $row->latitude, $row->longitude);
                        }
                    }
                }

                // 4. State bucket
                if ($state !== '' && !$isDigits) {
                    $stateKey = mb_strtolower($state);
                    $stateMatches = $qLower === '' || str_contains($stateKey, $qLower);
                    if ($stateMatches) {
                        if (!isset($stateBuckets[$stateKey])) {
                            $stateBuckets[$stateKey] = [
                                'state'     => $state,
                                'users'     => [],
                                'lat_sum'   => 0.0,
                                'lng_sum'   => 0.0,
                                'coord_cnt' => 0,
                            ];
                        }
                        if (!isset($stateBuckets[$stateKey]['users'][$uid])) {
                            $stateBuckets[$stateKey]['users'][$uid] = true;
                            $addCoord($stateBuckets[$stateKey], $row->latitude, $row->longitude);
                        }
                    }
                }
            }

            $sortByCount = fn ($a, $b) => count($b['users']) <=> count($a['users']);
            uasort($pinBuckets, $sortByCount);
            uasort($areaBuckets, $sortByCount);
            uasort($cityBuckets, $sortByCount);
            uasort($stateBuckets, $sortByCount);

            $results = [];
            $buildCoordParams = function (array $b): array {
                if ($b['coord_cnt'] > 0) {
                    return [
                        'lat' => round($b['lat_sum'] / $b['coord_cnt'], 6),
                        'lng' => round($b['lng_sum'] / $b['coord_cnt'], 6),
                    ];
                }
                return ['lat' => null, 'lng' => null];
            };

            foreach ($pinBuckets as $b) {
                $cnt = count($b['users']);
                $placeParts = array_values(array_unique(array_filter([$b['area'], $b['city'], $b['state']])));
                $placeText = implode(', ', array_slice($placeParts, 0, 2));
                $title = $placeText !== '' ? "{$b['pin']} • {$placeText}" : "PIN {$b['pin']}";
                $locLabel = $placeText !== '' ? "{$b['pin']} ({$placeText})" : $b['pin'];
                $coords = $buildCoordParams($b);
                $params = [
                    'lookingfor'     => 'teacher',
                    'pincode'        => $b['pin'],
                    'location_label' => $locLabel,
                    'filter_mode'    => 'all',
                ];
                if ($coords['lat'] !== null && $coords['lng'] !== null) {
                    $params['user_lat'] = $coords['lat'];
                    $params['user_lng'] = $coords['lng'];
                }

                $results[] = [
                    'key'             => 'loc-pin-' . $b['pin'],
                    'type'            => 'location',
                    'location_type'   => 'pincode',
                    'location_value'  => $b['pin'],
                    'location_label'  => $locLabel,
                    'tutor_count'     => $cnt,
                    'lat'             => $coords['lat'],
                    'lng'             => $coords['lng'],
                    'badge'           => $cnt . ' ' . ($cnt === 1 ? 'Tutor' : 'Tutors'),
                    'badge_class'     => 'bg-success-subtle text-success',
                    'icon'            => 'bi-geo-alt-fill',
                    'title'           => $title,
                    'subtitle'        => 'PIN Code • Verified Tutors Available',
                    'url'             => '/search?' . http_build_query($params),
                    'search_keyword'  => $b['pin'],
                    'search_category' => 'teacher',
                    'subject_id'      => null,
                ];
            }

            foreach ($areaBuckets as $b) {
                $cnt = count($b['users']);
                $placeText = implode(', ', array_values(array_unique(array_filter([$b['area'], $b['city']]))));
                $coords = $buildCoordParams($b);
                $params = [
                    'lookingfor'     => 'teacher',
                    'area'           => $b['area'],
                    'location_label' => $placeText,
                    'filter_mode'    => 'all',
                ];
                if ($coords['lat'] !== null && $coords['lng'] !== null) {
                    $params['user_lat'] = $coords['lat'];
                    $params['user_lng'] = $coords['lng'];
                }

                $results[] = [
                    'key'             => 'loc-area-' . md5(mb_strtolower($placeText)),
                    'type'            => 'location',
                    'location_type'   => 'area',
                    'location_value'  => $b['area'],
                    'location_label'  => $placeText,
                    'tutor_count'     => $cnt,
                    'lat'             => $coords['lat'],
                    'lng'             => $coords['lng'],
                    'badge'           => $cnt . ' ' . ($cnt === 1 ? 'Tutor' : 'Tutors'),
                    'badge_class'     => 'bg-success-subtle text-success',
                    'icon'            => 'bi-geo-alt-fill',
                    'title'           => $placeText,
                    'subtitle'        => 'Area / Locality • Verified Tutors Available',
                    'url'             => '/search?' . http_build_query($params),
                    'search_keyword'  => $b['area'],
                    'search_category' => 'teacher',
                    'subject_id'      => null,
                ];
            }

            foreach ($cityBuckets as $b) {
                $cnt = count($b['users']);
                $placeText = implode(', ', array_values(array_unique(array_filter([$b['city'], $b['state']]))));
                $coords = $buildCoordParams($b);
                $params = [
                    'lookingfor'     => 'teacher',
                    'search_city'    => $b['city'],
                    'location_label' => $placeText,
                    'filter_mode'    => 'all',
                ];
                if ($coords['lat'] !== null && $coords['lng'] !== null) {
                    $params['user_lat'] = $coords['lat'];
                    $params['user_lng'] = $coords['lng'];
                }

                $results[] = [
                    'key'             => 'loc-city-' . md5(mb_strtolower($placeText)),
                    'type'            => 'location',
                    'location_type'   => 'city',
                    'location_value'  => $b['city'],
                    'location_label'  => $placeText,
                    'tutor_count'     => $cnt,
                    'lat'             => $coords['lat'],
                    'lng'             => $coords['lng'],
                    'badge'           => $cnt . ' ' . ($cnt === 1 ? 'Tutor' : 'Tutors'),
                    'badge_class'     => 'bg-success-subtle text-success',
                    'icon'            => 'bi-geo-alt-fill',
                    'title'           => $placeText,
                    'subtitle'        => 'City • Verified Tutors Available',
                    'url'             => '/search?' . http_build_query($params),
                    'search_keyword'  => $b['city'],
                    'search_category' => 'teacher',
                    'subject_id'      => null,
                ];
            }

            foreach ($stateBuckets as $b) {
                $cnt = count($b['users']);
                $coords = $buildCoordParams($b);
                $params = [
                    'lookingfor'     => 'teacher',
                    'search_state'   => $b['state'],
                    'location_label' => $b['state'],
                    'filter_mode'    => 'all',
                ];

                $results[] = [
                    'key'             => 'loc-state-' . md5(mb_strtolower($b['state'])),
                    'type'            => 'location',
                    'location_type'   => 'state',
                    'location_value'  => $b['state'],
                    'location_label'  => $b['state'],
                    'tutor_count'     => $cnt,
                    'lat'             => $coords['lat'],
                    'lng'             => $coords['lng'],
                    'badge'           => $cnt . ' ' . ($cnt === 1 ? 'Tutor' : 'Tutors'),
                    'badge_class'     => 'bg-success-subtle text-success',
                    'icon'            => 'bi-geo-alt-fill',
                    'title'           => $b['state'],
                    'subtitle'        => 'State • Verified Tutors Available',
                    'url'             => '/search?' . http_build_query($params),
                    'search_keyword'  => $b['state'],
                    'search_category' => 'teacher',
                    'subject_id'      => null,
                ];
            }

            return array_slice($results, 0, $limit);
        }
}
