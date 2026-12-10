<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Album extends Model
{
    protected $fillable = [
        'user_id', 'title', 'description', 'memory_date', 'is_featured',
    ];

    protected $casts = [
        'memory_date' => 'date',
        'is_featured' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function photos(): HasMany
    {
        return $this->hasMany(Photo::class)->orderBy('taken_at')->orderBy('id');
    }

    public function getCoverUrlAttribute(): ?string
    {
        $photo = $this->photos->first();

        return $photo
            ? route('albums.photos.show', [$this->id, $photo->id])
            : null;
    }
}