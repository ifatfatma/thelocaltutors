<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('subscription_plans')) {
            Schema::create('subscription_plans', function (Blueprint $table) {
                $table->id();
                $table->string('slug', 60)->unique(); // basic, premium
                $table->string('name', 120);
                $table->decimal('price', 10, 2)->default(0);
                $table->string('currency', 10)->default('INR');
                $table->unsignedInteger('duration_days')->default(30);
                $table->unsignedInteger('monthly_demo_limit')->nullable(); // 3 for basic, null = unlimited
                $table->json('features')->nullable();
                $table->boolean('is_active')->default(true)->index();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('teacher_subscriptions')) {
            Schema::create('teacher_subscriptions', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->unsignedBigInteger('plan_id')->index();
                $table->string('status', 20)->default('pending')->index(); // pending, active, expired, rejected
                $table->decimal('amount_paid', 10, 2)->default(0);
                $table->string('payment_method', 30)->default('upi');
                $table->string('utr_number', 120)->nullable()->index();
                $table->string('payer_upi_or_mobile', 120)->nullable();
                $table->string('payment_screenshot', 255)->nullable();
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable()->index();
                $table->unsignedBigInteger('approved_by')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->text('rejection_reason')->nullable();
                $table->timestamps();

                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('plan_id')->references('id')->on('subscription_plans')->onDelete('cascade');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('teacher_subscriptions');
        Schema::dropIfExists('subscription_plans');
    }
};
