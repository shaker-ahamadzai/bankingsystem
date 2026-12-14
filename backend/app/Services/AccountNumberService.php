<?php

namespace App\Services;

use App\Models\Account;

class AccountNumberService
{
    public function generate(): string
    {
        do {
            $accountNumber = 'AFN'.random_int(100000000000, 999999999999);
        } while (Account::where('account_number', $accountNumber)->exists());

        return $accountNumber;
    }
}
