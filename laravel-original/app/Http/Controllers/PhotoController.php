<?php

namespace App\Http\Controllers;

use App\Models\Album;
use App\Models\Photo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use ZipArchive;

class PhotoController extends Controller
{
    public function show(Album $album, Photo $photo): BinaryFileResponse
    {
        abort_unless($album->user_id === auth()->id(), 403);
        abort_unless($photo->album_id === $album->id, 404);

        $disk = Storage::disk('local');

        abort_unless($disk->exists($photo->path), 404);

        return response()->file($disk->path($photo->path), [
            'Content-Type' => $disk->mimeType($photo->path),
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }

    public function download(Request $request, Album $album): BinaryFileResponse
    {
        abort_unless($album->user_id === auth()->id(), 403);

        $validated = $request->validate([
            'photo_ids' => ['required', 'array', 'min:1'],
            'photo_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        $disk = Storage::disk('local');

        $photos = $album->photos()
            ->whereIn('id', $validated['photo_ids'])
            ->get()
            ->filter(fn (Photo $photo) => $disk->exists($photo->path))
            ->values();

        abort_if(
            $photos->count() !== count($validated['photo_ids']),
            404
        );

        abort_if($photos->isEmpty(), 404);

        if ($photos->count() === 1) {
            $photo = $photos->first();
            $usedNames = [];

            return response()->download(
                $disk->path($photo->path),
                $this->downloadFilename($photo, null, $usedNames),
                ['Content-Type' => $disk->mimeType($photo->path)]
            );
        }

        $tempDirectory = storage_path('app/private/temp');

        if (! is_dir($tempDirectory)) {
            mkdir($tempDirectory, 0775, true);
        }

        $zipPath = $tempDirectory.'/album-'.Str::uuid().'.zip';

        $zip = new ZipArchive();

        abort_if(
            $zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true,
            500,
            'Tidak dapat membuat file unduhan.'
        );

        $usedNames = [];

        foreach ($photos as $index => $photo) {
            $zip->addFile(
                $disk->path($photo->path),
                $this->downloadFilename($photo, $index + 1, $usedNames)
            );
        }

        $zip->close();

        $slug = Str::slug($album->title) ?: 'album';

        return response()
            ->download($zipPath, "album-{$slug}.zip")
            ->deleteFileAfterSend(true);
    }

    /**
     * @param  array<int, string>  $usedNames
     */
    private function downloadFilename(Photo $photo, ?int $position, array &$usedNames): string
    {
        $extension = pathinfo($photo->path, PATHINFO_EXTENSION) ?: 'jpg';

        $base = $photo->caption
            ? Str::limit(Str::slug($photo->caption), 60, '')
            : 'foto-'.$photo->id;

        $base = $base ?: 'foto-'.$photo->id;

        if ($position !== null) {
            $base = str_pad((string) $position, 3, '0', STR_PAD_LEFT).'-'.$base;
        }

        $name = $base.'.'.$extension;

        $counter = 2;

        while (in_array($name, $usedNames, true)) {
            $name = $base.'-'.$counter.'.'.$extension;
            $counter++;
        }

        $usedNames[] = $name;

        return $name;
    }

    public function store(Request $request, Album $album): RedirectResponse
    {
        abort_unless($album->user_id === auth()->id(), 403);

        $validated = $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:30'],
            'photos.*' => [
                'required',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:10240',
            ],
            'captions' => ['nullable', 'array'],
            'captions.*' => ['nullable', 'string', 'max:500'],
            'taken_at' => ['nullable', 'array'],
            'taken_at.*' => ['nullable', 'date'],
        ], [
            'photos.required' => 'Pilih minimal satu foto.',
            'photos.array' => 'Pilih minimal satu foto.',
            'photos.min' => 'Pilih minimal satu foto.',
            'photos.max' => 'Maksimal 30 foto sekali unggah.',
            'photos.*.required' => 'Ada foto yang belum berhasil dipilih.',
            'photos.*.image' => 'Pastikan semua file adalah gambar.',
            'photos.*.mimes' => 'Gunakan format JPG, PNG, atau WEBP.',
            'photos.*.max' => 'Setiap foto maksimal 10 MB.',
            'captions.*.max' => 'Keterangan foto terlalu panjang. Maksimal 500 karakter.',
            'taken_at.*.date' => 'Tanggal foto tidak valid.',
        ]);

        $nextSortOrder = ($album->photos()->max('sort_order') ?? -1) + 1;

        foreach ($request->file('photos', []) as $index => $file) {
            $path = $file->store("archive/{$album->id}", 'local');

            $album->photos()->create([
                'path' => $path,
                'caption' => $request->input("captions.$index"),
                'taken_at' => $request->input("taken_at.$index"),
                'sort_order' => $nextSortOrder++,
            ]);
        }

        return back()->with('success', 'Foto berhasil ditambahkan ke album.');
    }

    public function destroy(Album $album, Photo $photo): RedirectResponse
    {
        abort_unless($album->user_id === auth()->id(), 403);
        abort_unless($photo->album_id === $album->id, 404);

        $path = $photo->path;

        DB::transaction(function () use ($photo) {
            $photo->delete();
        });

        Storage::disk('local')->delete($path);

        return back()->with('success', 'Foto berhasil dihapus.');
    }

    public function bulkDestroy(Request $request, Album $album): RedirectResponse
    {
        abort_unless($album->user_id === auth()->id(), 403);

        $validated = $request->validate([
            'photo_ids' => ['required', 'array', 'min:1'],
            'photo_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        $photos = $album->photos()
            ->whereIn('id', $validated['photo_ids'])
            ->get();

        abort_if(
            $photos->count() !== count($validated['photo_ids']),
            404
        );

        $paths = $photos->pluck('path')->all();

        DB::transaction(function () use ($photos) {
            foreach ($photos as $photo) {
                $photo->delete();
            }
        });

        Storage::disk('local')->delete($paths);

        return back()->with(
            'success',
            $photos->count() . ' foto berhasil dihapus.'
        );
    }
}
