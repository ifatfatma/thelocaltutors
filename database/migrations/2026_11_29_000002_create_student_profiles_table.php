<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('student_profiles')) {
            Schema::create('student_profiles', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->unique();
                $table->string('gender', 20)->nullable();
                $table->date('date_of_birth')->nullable();
                $table->string('guardian_name', 191)->nullable();
                $table->string('guardian_phone', 30)->nullable();
                $table->string('school_college_name', 255)->nullable();
                $table->string('current_class_or_course', 120)->nullable();
                $table->string('board_or_university', 150)->nullable();
                $table->text('subjects_needed')->nullable();
                $table->string('learning_goal', 150)->nullable();
                $table->string('preferred_mode', 80)->nullable();
                $table->string('preferred_timings', 120)->nullable();
                $table->string('preferred_tutor_gender', 20)->nullable();
                $table->decimal('hourly_budget', 8, 2)->nullable();
                $table->text('learning_notes')->nullable();
                $table->timestamps();

                $table->index('current_class_or_course');
                $table->index('preferred_mode');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_profiles');
    }
};
