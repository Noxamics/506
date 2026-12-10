<?php

namespace App\Http\Controllers;

use App\Models\Album;
use Illuminate\View\View;

class MemoryController extends Controller
{
    public function home(): View
    {
        $albums = Album::where('user_id', auth()->id())
            ->with('photos')
            ->withCount('photos')
            ->latest()
            ->take(6)
            ->get();

        $albumCount = Album::where('user_id', auth()->id())->count();
        $photoCount = Album::where('user_id', auth()->id())->withCount('photos')->get()->sum('photos_count');

        $recentPhotos = \App\Models\Photo::whereHas('album', fn ($q) => $q->where('user_id', auth()->id()))
            ->with('album')
            ->latest()
            ->take(8)
            ->get();

        return view('archive.home', compact('albums', 'albumCount', 'photoCount', 'recentPhotos'));
    }

    public function timeline(): View
    {
        $photos = \App\Models\Photo::whereHas('album', fn ($q) => $q->where('user_id', auth()->id()))
            ->with('album')
            ->orderByDesc('taken_at')
            ->orderByDesc('created_at')
            ->get()
            ->groupBy(fn ($photo) => optional($photo->taken_at)->format('Y') ?? $photo->created_at->format('Y'));

        return view('archive.timeline', compact('photos'));
    }
}
