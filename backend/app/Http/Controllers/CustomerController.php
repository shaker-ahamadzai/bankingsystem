<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $accounts = Account::where('user_id', $request->user()->id)->get();
        $accountIds = $accounts->pluck('id');
        $transactions = Transaction::whereIn('account_id', $accountIds);
        $activity = (clone $transactions)
            ->selectRaw('DATE(created_at) as day, type, COUNT(*) as count, SUM(amount) as amount')
            ->where('created_at', '>=', now()->subDays(6)->startOfDay())
            ->groupByRaw('DATE(created_at), type')
            ->get()
            ->groupBy('day');

        $days = collect(range(6, 0))
            ->map(fn (int $offset): string => Carbon::today()->subDays($offset)->toDateString())
            ->map(function (string $day) use ($activity): array {
                $rows = $activity->get($day, collect());

                return [
                    'date' => $day,
                    'credits' => (float) $rows->whereIn('type', ['deposit', 'transfer_in'])->sum('amount'),
                    'debits' => (float) $rows->whereIn('type', ['withdrawal', 'transfer_out'])->sum('amount'),
                    'count' => (int) $rows->sum('count'),
                ];
            })
            ->values();

        return response()->json([
            'available_balance' => $accounts->sum(fn (Account $account) => (float) $account->balance),
            'account_count' => $accounts->count(),
            'deposit_total' => (float) (clone $transactions)->where('type', 'deposit')->sum('amount'),
            'withdrawal_total' => (float) (clone $transactions)->where('type', 'withdrawal')->sum('amount'),
            'activity' => $days,
            'accounts' => $accounts,
            'recent_transactions' => Transaction::whereIn('account_id', $accountIds)
                ->with(['account', 'relatedAccount'])
                ->latest()
                ->limit(10)
                ->get(),
        ]);
    }

    public function accounts(Request $request): JsonResponse
    {
        return response()->json(
            Account::where('user_id', $request->user()->id)->latest()->get(),
        );
    }

    public function transactions(Request $request): JsonResponse
    {
        $data = $request->validate([
            'account_id' => ['nullable', 'integer'],
            'reference' => ['nullable', 'string', 'max:50'],
        ]);

        $accountIds = Account::where('user_id', $request->user()->id)->pluck('id');

        if (! empty($data['account_id']) && ! $accountIds->contains((int) $data['account_id'])) {
            abort(403, 'You do not have permission to view this account.');
        }

        $query = Transaction::whereIn('account_id', $accountIds)
            ->with(['account', 'relatedAccount'])
            ->latest();

        if (! empty($data['account_id'])) {
            $query->where('account_id', $data['account_id']);
        }

        if (! empty($data['reference'])) {
            $reference = $data['reference'];
            $query->where(function ($query) use ($reference): void {
                $query->where('reference', 'like', '%'.$reference.'%')
                    ->orWhere('operation_reference', 'like', '%'.$reference.'%');
            });
        }

        return response()->json($query->paginate(15));
    }
}
