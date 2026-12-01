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
        if (!Schema::hasTable('student_teacher_unlocks')) {
            Schema::create('student_teacher_unlocks', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('student_user_id');
                $table->unsignedBigInteger('teacher_id');
                $table->decimal('amount', 8, 2)->default(9.00);
                $table->string('payment_method', 30)->default('qr');
                $table->string('transaction_id', 120);
                $table->string('payer_upi_or_mobile', 120)->nullable();
                $table->string('payment_screenshot', 255)->nullable();
                $table->string('status', 20)->default('pending'); // pending, approved, rejected
                $table->text('rejection_reason')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->unsignedBigInteger('approved_by')->nullable();
                $table->timestamps();

                $table->index(['student_user_id', 'teacher_id', 'status'], 'stu_teacher_unlock_lookup_idx');
                $table->index(['status', 'created_at'], 'stu_teacher_unlock_status_idx');
                $table->index('teacher_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_teacher_unlocks');
    }
};
