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
        if (!Schema::hasTable('teacher_verifications')) {
            Schema::create('teacher_verifications', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('teacher_id')->unique();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('id_doc_type', 60)->nullable();
                $table->string('id_doc_path', 255)->nullable();
                $table->string('id_doc_mime', 80)->nullable();
                $table->string('qual_doc_path', 255)->nullable();
                $table->string('qual_doc_mime', 80)->nullable();
                $table->string('status', 20)->default('not_submitted')->index(); // not_submitted, pending, approved, rejected
                $table->text('rejection_reason')->nullable();
                $table->timestamp('submitted_at')->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->unsignedBigInteger('reviewed_by')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('teacher_verification_access_logs')) {
            Schema::create('teacher_verification_access_logs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('teacher_verification_id')->index('tv_access_verif_idx');
                $table->string('doc_type', 20); // id_doc | qual_doc
                $table->unsignedBigInteger('viewed_by')->index();
                $table->string('ip_address', 45)->nullable();
                $table->string('user_agent', 255)->nullable();
                $table->timestamp('viewed_at');
            });
        }

        Schema::table('teachers', function (Blueprint $table) {
            if (!Schema::hasColumn('teachers', 'specialization')) {
                $table->string('specialization', 191)->nullable()->after('qualification');
            }
            if (!Schema::hasColumn('teachers', 'teaching_credentials')) {
                $table->string('teaching_credentials', 255)->nullable()->after('specialization');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teacher_verification_access_logs');
        Schema::dropIfExists('teacher_verifications');

        Schema::table('teachers', function (Blueprint $table) {
            $cols = array_values(array_filter([
                Schema::hasColumn('teachers', 'specialization') ? 'specialization' : null,
                Schema::hasColumn('teachers', 'teaching_credentials') ? 'teaching_credentials' : null,
            ]));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
