<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'address')) {
                $table->string('address', 255)->nullable()->after('image');
            }
            if (!Schema::hasColumn('users', 'area')) {
                $table->string('area', 191)->nullable()->after('address');
            }
            if (!Schema::hasColumn('users', 'city')) {
                $table->string('city', 120)->nullable()->after('area');
            }
            if (!Schema::hasColumn('users', 'state')) {
                $table->string('state', 120)->nullable()->after('city');
            }
            if (!Schema::hasColumn('users', 'pincode')) {
                $table->string('pincode', 20)->nullable()->after('state');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            foreach (['pincode', 'state', 'city', 'area', 'address'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
