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
        Schema::table('teachers', function (Blueprint $table) {
            if (!Schema::hasColumn('teachers', 'hourly_rate')) {
                $table->decimal('hourly_rate', 8, 2)->nullable()->after('timings');
            }
            if (!Schema::hasColumn('teachers', 'is_flying_tutor')) {
                $table->boolean('is_flying_tutor')->default(false)->after('hourly_rate');
            }
            if (!Schema::hasColumn('teachers', 'preferred_areas')) {
                $table->text('preferred_areas')->nullable()->after('is_flying_tutor');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('teachers', function (Blueprint $table) {
            $columns = array_values(array_filter([
                Schema::hasColumn('teachers', 'hourly_rate') ? 'hourly_rate' : null,
                Schema::hasColumn('teachers', 'is_flying_tutor') ? 'is_flying_tutor' : null,
                Schema::hasColumn('teachers', 'preferred_areas') ? 'preferred_areas' : null,
            ]));

            if (!empty($columns)) {
                $table->dropColumn($columns);
            }
        });
    }
};
