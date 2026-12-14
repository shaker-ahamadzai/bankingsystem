<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\User;
use App\Services\AccountNumberService;
use App\Services\BankingService;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@bank.local'],
            [
                'name' => 'System Administrator',
                'password' => 'password',
                'role' => 'admin',
            ],
        );

        $customer = User::updateOrCreate(
            ['email' => 'customer@bank.local'],
            [
                'name' => 'Demo Customer',
                'password' => 'password',
                'role' => 'customer',
            ],
        );

        $account = Account::firstOrCreate(
            ['user_id' => $customer->id],
            [
                'account_number' => app(AccountNumberService::class)->generate(),
                'balance' => 0,
                'currency' => 'AFN',
                'status' => 'active',
            ],
        );

        if ((float) $account->balance === 0.0 && $account->transactions()->count() === 0) {
            app(BankingService::class)->deposit($account, '5000.00');
        }

        $this->command?->info('Admin: admin@bank.local / password');
        $this->command?->info('Customer: customer@bank.local / password');
        $this->command?->info('Admin user ID: '.$admin->id);
    }
}
