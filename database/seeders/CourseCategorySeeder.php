<?php

namespace Database\Seeders;

use App\Models\CourseCategory;
use Illuminate\Database\Seeder;

class CourseCategorySeeder extends Seeder
{
    /**
     * Seed and restore the 15 course categories keyed on slug.
     * Non-destructive: uses withTrashed()->updateOrCreate() without truncating or seeding courses.
     */
    public function run(): void
    {
        $categories = [
            [
                'title'       => 'TIF Core Mathematics',
                'slug'        => 'tif-core-mathematics',
                'description' => 'Concept-focused school and foundation mathematics covering arithmetic, algebra, geometry, and problem-solving for Classes 1 to 12.',
            ],
            [
                'title'       => 'Basic Computer Course',
                'slug'        => 'basic-computer-course',
                'description' => 'Essential computer literacy including Windows, MS Office (Word, Excel, PowerPoint), internet safety, and everyday digital tools.',
            ],
            [
                'title'       => 'Artificial Intelligence',
                'slug'        => 'artificial-intelligence',
                'description' => 'Beginner-to-intermediate AI fundamentals, prompt engineering, practical AI productivity tools, and real-world applications.',
            ],
            [
                'title'       => 'School Academics (All Boards)',
                'slug'        => 'school-academics',
                'description' => 'One-on-one and small-batch tutoring for CBSE, ICSE, and State Board subjects including Science, English, and Social Studies.',
            ],
            [
                'title'       => 'Web Development & Coding',
                'slug'        => 'web-development-coding',
                'description' => 'Hands-on programming courses in HTML, CSS, JavaScript, PHP, Python, and full-stack project building for students and beginners.',
            ],
            [
                'title'       => 'Spoken English & Communication',
                'slug'        => 'spoken-english-communication',
                'description' => 'Fluency, grammar, vocabulary, public speaking, and interview preparation for school students and working professionals.',
            ],
            [
                'title'       => 'Competitive & Entrance Prep',
                'slug'        => 'competitive-entrance-prep',
                'description' => 'Structured foundation coaching and mock test practice for Olympiads, NTSE, CUET, and school scholarship exams.',
            ],
            [
                'title'       => 'Science & Lab Subjects (Physics, Chemistry, Biology)',
                'slug'        => 'science-lab-subjects',
                'description' => 'Dedicated tutoring for Physics, Chemistry, and Biology across Classes 9 to 12, including numericals, diagrams, and practical exam prep.',
            ],
            [
                'title'       => 'Commerce, Accountancy & Economics',
                'slug'        => 'commerce-accountancy-economics',
                'description' => 'Class 11–12 and B.Com coaching for Accountancy, Business Studies, Economics, GST basics, and Tally/financial concepts.',
            ],
            [
                'title'       => 'JEE, NEET & Board Foundation',
                'slug'        => 'jee-neet-board-foundation',
                'description' => 'Early concept building, NCERT mastery, and problem-solving practice for engineering and medical entrance aspirants.',
            ],
            [
                'title'       => 'English Grammar & Creative Writing',
                'slug'        => 'english-grammar-creative-writing',
                'description' => 'Reading comprehension, essay/letter writing, literature analysis, and grammar accuracy for school students.',
            ],
            [
                'title'       => 'Regional & Foreign Languages',
                'slug'        => 'regional-foreign-languages',
                'description' => 'Spoken and academic language classes for Hindi, Bengali, Sanskrit, French, German, and Spanish learners.',
            ],
            [
                'title'       => 'Graphic Design & Digital Skills',
                'slug'        => 'graphic-design-digital-skills',
                'description' => 'Practical courses in Canva, Photoshop, Illustrator, video editing, and digital marketing fundamentals.',
            ],
            [
                'title'       => 'Drawing, Painting & Fine Arts',
                'slug'        => 'drawing-painting-fine-arts',
                'description' => 'Sketching, watercolor, doodling, craft work, and portfolio building for kids and hobby learners.',
            ],
            [
                'title'       => 'Music, Dance & Hobby Classes',
                'slug'        => 'music-dance-hobby-classes',
                'description' => 'Vocal music, guitar/keyboard basics, classical/western dance, chess, and extracurricular skill coaching.',
            ],
        ];

        foreach ($categories as $category) {
            CourseCategory::withTrashed()->updateOrCreate(
                ['slug' => $category['slug']],
                [
                    'title'       => $category['title'],
                    'description' => $category['description'],
                    'is_active'   => '1',
                    'deleted_at'  => null,
                ]
            );
        }
    }
}
