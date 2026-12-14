<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Transaction;
use Brick\Math\BigDecimal;
use Brick\Math\Exception\MathException;
use Brick\Math\RoundingMode;
use DomainException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BankingService
{
    public function deposit(Account $account, string|int|float $amount): Transaction
    {
        $amount = $this->positiveAmount($amount);

        return DB::transaction(function () use ($account, $amount): Transaction {
            $locked = Account::whereKey($account->id)->lockForUpdate()->firstOrFail();
            $this->ensureActive($locked);

            $balanceBefore = BigDecimal::of($locked->balance);
            $balanceAfter = $balanceBefore->plus($amount);
            $locked->update(['balance' => $this->money($balanceAfter)]);

            return $this->record(
                $locked,
                'deposit',
                $amount,
                $balanceBefore,
                $balanceAfter,
                'Cash deposit',
            );
        });
    }

    public function withdraw(Account $account, string|int|float $amount): Transaction
    {
        $amount = $this->positiveAmount($amount);

        return DB::transaction(function () use ($account, $amount): Transaction {
            $locked = Account::whereKey($account->id)->lockForUpdate()->firstOrFail();
            $this->ensureActive($locked);

            $balanceBefore = BigDecimal::of($locked->balance);
            if ($balanceBefore->isLessThan($amount)) {
                throw new DomainException('Insufficient available balance.');
            }

            $balanceAfter = $balanceBefore->minus($amount);
            $locked->update(['balance' => $this->money($balanceAfter)]);

            return $this->record(
                $locked,
                'withdrawal',
                $amount,
                $balanceBefore,
                $balanceAfter,
                'Cash withdrawal',
            );
        });
    }

    public function transfer(
        Account $sender,
        Account $receiver,
        string|int|float $amount,
    ): array {
        $amount = $this->positiveAmount($amount);

        if ($sender->id === $receiver->id) {
            throw new DomainException('Sender and receiver accounts must be different.');
        }

        return DB::transaction(function () use ($sender, $receiver, $amount): array {
            $accounts = Account::whereIn('id', [$sender->id, $receiver->id])
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $lockedSender = $accounts->get($sender->id);
            $lockedReceiver = $accounts->get($receiver->id);

            if (! $lockedSender || ! $lockedReceiver) {
                throw new DomainException('One or more accounts no longer exist.');
            }

            $this->ensureActive($lockedSender);
            $this->ensureActive($lockedReceiver);

            $senderBefore = BigDecimal::of($lockedSender->balance);
            if ($senderBefore->isLessThan($amount)) {
                throw new DomainException('Insufficient available balance.');
            }

            $receiverBefore = BigDecimal::of($lockedReceiver->balance);
            $senderAfter = $senderBefore->minus($amount);
            $receiverAfter = $receiverBefore->plus($amount);

            $lockedSender->update(['balance' => $this->money($senderAfter)]);
            $lockedReceiver->update(['balance' => $this->money($receiverAfter)]);

            $operationReference = $this->operationReference();
            $debit = $this->record(
                $lockedSender,
                'transfer_out',
                $amount,
                $senderBefore,
                $senderAfter,
                'Transfer to '.$lockedReceiver->account_number,
                $lockedReceiver,
                $operationReference,
            );
            $credit = $this->record(
                $lockedReceiver,
                'transfer_in',
                $amount,
                $receiverBefore,
                $receiverAfter,
                'Transfer from '.$lockedSender->account_number,
                $lockedSender,
                $operationReference,
            );

            return ['debit' => $debit, 'credit' => $credit];
        });
    }

    private function positiveAmount(string|int|float $amount): BigDecimal
    {
        try {
            $value = BigDecimal::of((string) $amount);
        } catch (MathException) {
            throw new DomainException('The amount must be a valid positive number.');
        }

        if ($value->isLessThanOrEqualTo(0)) {
            throw new DomainException('The amount must be greater than zero.');
        }

        return $value->toScale(2, RoundingMode::HalfUp);
    }

    private function ensureActive(Account $account): void
    {
        if ($account->status !== 'active') {
            throw new DomainException('Transactions are not allowed on this account.');
        }
    }

    private function record(
        Account $account,
        string $type,
        BigDecimal $amount,
        BigDecimal $balanceBefore,
        BigDecimal $balanceAfter,
        string $description,
        ?Account $relatedAccount = null,
        ?string $operationReference = null,
    ): Transaction {
        $operationReference ??= $this->operationReference();

        return Transaction::create([
            'account_id' => $account->id,
            'related_account_id' => $relatedAccount?->id,
            'type' => $type,
            'amount' => $this->money($amount),
            'balance_before' => $this->money($balanceBefore),
            'balance_after' => $this->money($balanceAfter),
            'reference' => $this->transactionReference(),
            'operation_reference' => $operationReference,
            'description' => $description,
            'status' => 'completed',
        ]);
    }

    private function operationReference(): string
    {
        return 'OP-'.Str::upper(Str::random(12));
    }

    private function transactionReference(): string
    {
        do {
            $reference = 'TXN-'.Str::upper(Str::random(12));
        } while (Transaction::where('reference', $reference)->exists());

        return $reference;
    }

    private function money(BigDecimal $amount): string
    {
        return $amount->toScale(2, RoundingMode::HalfUp)->__toString();
    }
}
