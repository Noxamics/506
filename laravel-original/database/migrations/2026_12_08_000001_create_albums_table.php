<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('albums', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 120);
            $table->text('description')->nullable();
            $table->date('memory_date')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->timestamps();
            $table->index(['user_id', 'memory_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('albums');
    }
};
