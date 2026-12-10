<?php

namespace App\Http\Controllers;

use App\Models\Album;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;

class AlbumController extends Controller
{
    public function index(): View
    {
        $albums = Album::where('user_id', auth()->id())
            ->withCount('photos')
            ->with('photos')
            ->latest()
            ->get();

        $featured = Album::where('user_id', auth()->id())
            ->where('is_featured', true)
            ->with('photos')
            ->latest()
            ->first();

        return view('archive.albums.index', compact('albums', 'featured'));
    }

    public function create(): View
    {
        return view('archive.albums.create');
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'memory_date' => ['nullable', 'date'],
            'is_featured' => ['nullable', 'boolean'],
        ], [
            'title.required' => 'Beri album ini sebuah judul.',
            'title.max' => 'Judul album terlalu panjang. Maksimal 120 karakter.',
            'description.max' => 'Cerita album terlalu panjang. Maksimal 2.000 karakter.',
            'memory_date.date' => 'Tanggal kenangan tidak valid.',
        ]);

        $data['user_id'] = auth()->id();
        $data['is_featured'] = $request->boolean('is_featured');

        $album = Album::create($data);

        return redirect()->route('albums.show', $album)->with('success', 'Album berhasil dibuat.');
    }

    public function show(Album $album): View
    {
        $this->authorizeAlbum($album);
        $album->load('photos');

        return view('archive.albums.show', compact('album'));
    }

    public function edit(Album $album): View
    {
        $this->authorizeAlbum($album);

        return view('archive.albums.edit', compact('album'));
    }

    public function update(Request $request, Album $album): RedirectResponse
    {
        $this->authorizeAlbum($album);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'memory_date' => ['nullable', 'date'],
            'is_featured' => ['nullable', 'boolean'],
        ], [
            'title.required' => 'Beri album ini sebuah judul.',
            'title.max' => 'Judul album terlalu panjang. Maksimal 120 karakter.',
            'description.max' => 'Cerita album terlalu panjang. Maksimal 2.000 karakter.',
            'memory_date.date' => 'Tanggal kenangan tidak valid.',
        ]);

        $data['is_featured'] = $request->boolean('is_featured');
        $album->update($data);

        return redirect()->route('albums.show', $album)->with('success', 'Album berhasil diperbarui.');
    }

    public function destroy(Album $album): RedirectResponse
    {
        $this->authorizeAlbum($album);

        foreach ($album->photos as $photo) {
            Storage::disk('local')->delete($photo->path);
        }

        $album->delete();

        return redirect()->route('albums.index')->with('success', 'Album dan foto di dalamnya berhasil dihapus.');
    }

    private function authorizeAlbum(Album $album): void
    {
        abort_unless($album->user_id === auth()->id(), 403);
    }
}
