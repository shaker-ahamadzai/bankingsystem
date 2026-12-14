<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BankingController;
use App\Http\Controllers\CustomerController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('role:admin')->prefix('admin')->group(function (): void {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/customers', [AdminController::class, 'customers']);
        Route::post('/customers', [AdminController::class, 'createCustomer']);
        Route::get('/accounts', [AdminController::class, 'accounts']);
        Route::post('/accounts', [AdminController::class, 'createAccount']);
        Route::patch('/accounts/{account}/status', [AdminController::class, 'updateAccountStatus']);
        Route::get('/transactions', [AdminController::class, 'transactions']);
    });

    Route::middleware('role:customer')->prefix('customer')->group(function (): void {
        Route::get('/dashboard', [CustomerController::class, 'dashboard']);
        Route::get('/accounts', [CustomerController::class, 'accounts']);
        Route::get('/transactions', [CustomerController::class, 'transactions']);
    });

    Route::post('/accounts/{account}/deposit', [BankingController::class, 'deposit']);
    Route::post('/accounts/{account}/withdraw', [BankingController::class, 'withdraw']);
    Route::post('/transfers', [BankingController::class, 'transfer']);
});
