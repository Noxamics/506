<?php

use App\Http\Controllers\AlbumController;
use App\Http\Controllers\MemoryController;
use App\Http\Controllers\PhotoController;
use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {

    Route::get('/', [MemoryController::class, 'home'])->name('home');

    Route::get('/timeline', [MemoryController::class, 'timeline'])->name('timeline');

    Route::resource('albums', AlbumController::class);

 Route::get(
    '/albums/{album}/photos/{photo}/image',
    [PhotoController::class, 'show']
)->name('albums.photos.show');

Route::post(
    '/albums/{album}/photos/download',
    [PhotoController::class, 'download']
)->name('albums.photos.download');

Route::post(
    '/albums/{album}/photos',
    [PhotoController::class, 'store']
)->name('albums.photos.store');

Route::delete(
    '/albums/{album}/photos/bulk-destroy',
    [PhotoController::class, 'bulkDestroy']
)->name('albums.photos.bulk-destroy');

Route::delete(
    '/albums/{album}/photos/{photo}',
    [PhotoController::class, 'destroy']
)->name('albums.photos.destroy');

});

Route::get('/login', [AuthController::class, 'login'])
    ->name('login');

Route::post('/login', [AuthController::class, 'authenticate'])
    ->name('login.authenticate');

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');
