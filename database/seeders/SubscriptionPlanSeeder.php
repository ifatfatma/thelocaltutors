<?php

namespace Database\Seeders;

use App\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;

class SubscriptionPlanSeeder extends Seeder
{
    /**
     * Seed the Teacher-Only 2-Tier Subscription Plans (Basic Free & Premium Paid).
     * Non-destructive: uses updateOrCreate keyed on slug without truncating.
     */
    public function run(): void
    {
        $plans = [
            [
                'slug'               => 'basic',
                'name'               => 'Basic (Free)',
                'price'              => 0.00,
                'currency'           => 'INR',
                'duration_days'      => 30,
                'monthly_demo_limit' => 3,
                'features'           => [
                    'Up to 3 demo requests per month',
                    'Standard tutor profile listing',
                    'Course & recorded demo management',
                    'Student inquiry notifications',
                ],
                'is_active'          => true,
            ],
            [
                'slug'               => 'premium',
                'name'               => 'Premium',
                'price'              => 499.00,
                'currency'           => 'INR',
                'duration_days'      => 30,
                'monthly_demo_limit' => null, // Unlimited
                'features'           => [
                    'Unlimited monthly demo requests',
                    'Priority Featured Tutor visibility in search',
                    'Verified Premium Tutor badge on profile',
                    'Priority student & parent booking matching',
                ],
                'is_active'          => true,
            ],
        ];

        foreach ($plans as $plan) {
            SubscriptionPlan::updateOrCreate(
                ['slug' => $plan['slug']],
                [
                    'name'               => $plan['name'],
                    'price'              => $plan['price'],
                    'currency'           => $plan['currency'],
                    'duration_days'      => $plan['duration_days'],
                    'monthly_demo_limit' => $plan['monthly_demo_limit'],
                    'features'           => $plan['features'],
                    'is_active'          => $plan['is_active'],
                ]
            );
        }
    }
}
