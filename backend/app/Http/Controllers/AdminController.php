<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AccountNumberService;
use App\Services\BankingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $activity = DB::table('transactions')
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
            'total_customers' => User::where('role', 'customer')->count(),
            'total_accounts' => Account::count(),
            'total_deposits' => Transaction::where('type', 'deposit')->sum('amount'),
            'total_withdrawals' => Transaction::where('type', 'withdrawal')->sum('amount'),
            'account_stats' => Account::query()
                ->select('status', DB::raw('COUNT(*) as count'))
                ->groupBy('status')
                ->pluck('count', 'status'),
            'activity' => $days,
            'recent_customers' => User::where('role', 'customer')
                ->withCount('accounts')
                ->latest()
                ->limit(5)
                ->get(['id', 'name', 'email', 'created_at']),
            'recent_transactions' => Transaction::with([
                'account.user',
                'relatedAccount.user',
            ])
                ->latest()
                ->limit(10)
                ->get(),
        ]);
    }

    public function customers(Request $request): JsonResponse
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $query = User::where('role', 'customer')
            ->with('accounts')
            ->latest();

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(fn ($users) => $users
                ->where('name', 'like', '%'.$search.'%')
                ->orWhere('email', 'like', '%'.$search.'%'));
        }

        return response()->json($query->paginate(15));
    }

    public function createCustomer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:255'],
        ]);

        $user = User::create([
            ...$data,
            'role' => 'customer',
        ]);

        return response()->json([
            'message' => 'Customer created successfully.',
            'customer' => $user->load('accounts'),
        ], 201);
    }

    public function accounts(Request $request): JsonResponse
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['active', 'blocked', 'closed'])],
        ]);

        $query = Account::with('user')->latest();

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(fn ($accounts) => $accounts
                ->where('account_number', 'like', '%'.$search.'%')
                ->orWhereHas('user', fn ($users) => $users
                    ->where('name', 'like', '%'.$search.'%')
                    ->orWhere('email', 'like', '%'.$search.'%')));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return response()->json($query->paginate(15));
    }

    public function createAccount(
        Request $request,
        AccountNumberService $accountNumbers,
        BankingService $banking,
    ): JsonResponse {
        $data = $request->validate([
            'user_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')->where(fn ($query) => $query->where('role', 'customer')),
            ],
            'initial_balance' => ['required', 'numeric', 'min:0', 'max:9999999999999.99'],
        ]);

        $account = DB::transaction(function () use ($data, $accountNumbers, $banking): Account {
            $account = Account::create([
                'user_id' => $data['user_id'],
                'account_number' => $accountNumbers->generate(),
                'balance' => 0,
                'currency' => 'AFN',
                'status' => 'active',
            ]);

            if ((float) $data['initial_balance'] > 0) {
                $banking->deposit($account, $data['initial_balance']);
            }

            return $account;
        });

        return response()->json([
            'message' => 'Account created successfully.',
            'account' => $account->load('user'),
        ], 201);
    }

    public function updateAccountStatus(Request $request, Account $account): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['active', 'blocked', 'closed'])],
        ]);

        if ($data['status'] === 'closed' && (float) $account->balance > 0) {
            throw ValidationException::withMessages([
                'status' => ['A closed account must have a zero balance.'],
            ]);
        }

        $account->update(['status' => $data['status']]);

        return response()->json([
            'message' => 'Account status updated.',
            'account' => $account->load('user'),
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $request->validate([
            'type' => ['nullable', Rule::in([
                'deposit',
                'withdrawal',
                'transfer_in',
                'transfer_out',
            ])],
            'reference' => ['nullable', 'string', 'max:50'],
        ]);

        $query = Transaction::with(['account.user', 'relatedAccount.user'])->latest();

        if ($request->filled('type')) {
            $query->where('type', $request->string('type')->toString());
        }

        if ($request->filled('reference')) {
            $reference = $request->string('reference')->toString();
            $query->where(function ($query) use ($reference): void {
                $query->where('reference', 'like', '%'.$reference.'%')
                    ->orWhere('operation_reference', 'like', '%'.$reference.'%');
            });
        }

        return response()->json($query->paginate(15));
    }
}
