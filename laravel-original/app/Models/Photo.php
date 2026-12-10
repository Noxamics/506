<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Photo extends Model
{
    protected $fillable = [
        'album_id',
        'path',
        'caption',
        'taken_at',
        'sort_order',
    ];

    protected $casts = [
        'taken_at' => 'date',
        'sort_order' => 'integer',
    ];

    public function album(): BelongsTo
    {
        return $this->belongsTo(Album::class);
    }

    public function getUrlAttribute(): string
    {
        return route('albums.photos.show', [
            'album' => $this->album_id,
            'photo' => $this->id,
        ]);
    }
}
