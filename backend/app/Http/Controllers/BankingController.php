<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Services\BankingService;
use DomainException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BankingController extends Controller
{
    public function deposit(
        Request $request,
        Account $account,
        BankingService $banking,
    ): JsonResponse {
        $this->authorizeAccount($request, $account);
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999999.99'],
        ]);

        try {
            $transaction = $banking->deposit($account, $data['amount']);
        } catch (DomainException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Deposit completed.',
            'transaction' => $transaction,
            'account' => $account->fresh(),
        ]);
    }

    public function withdraw(
        Request $request,
        Account $account,
        BankingService $banking,
    ): JsonResponse {
        $this->authorizeAccount($request, $account);
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999999.99'],
        ]);

        try {
            $transaction = $banking->withdraw($account, $data['amount']);
        } catch (DomainException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Withdrawal completed.',
            'transaction' => $transaction,
            'account' => $account->fresh(),
        ]);
    }

    public function transfer(
        Request $request,
        BankingService $banking,
    ): JsonResponse {
        $data = $request->validate([
            'from_account_id' => ['required', 'integer', 'exists:accounts,id'],
            'to_account_number' => ['required', 'string', 'max:20'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999999.99'],
        ]);

        $sender = Account::findOrFail($data['from_account_id']);
        $this->authorizeAccount($request, $sender);

        $receiver = Account::where('account_number', $data['to_account_number'])->first();
        if (! $receiver) {
            return response()->json(['message' => 'The receiver account was not found.'], 422);
        }

        try {
            $transactions = $banking->transfer($sender, $receiver, $data['amount']);
        } catch (DomainException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Transfer completed.',
            'transactions' => $transactions,
            'sender' => $sender->fresh(),
            'receiver' => $receiver->fresh(),
        ]);
    }

    private function authorizeAccount(Request $request, Account $account): void
    {
        $user = $request->user();

        abort_unless(
            $user->isAdmin() || $account->user_id === $user->id,
            403,
            'You do not have permission to access this account.',
        );
    }
}
