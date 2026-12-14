<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BankingApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_login_and_get_profile(): void
    {
        $customer = User::factory()->create([
            'email' => 'customer@example.com',
            'password' => 'password',
            'role' => 'customer',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => $customer->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.email', $customer->email)
            ->assertJsonStructure(['token']);
    }

    public function test_customer_cannot_access_admin_dashboard(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        Sanctum::actingAs($customer);

        $this->getJson('/api/admin/dashboard')->assertForbidden();
    }

    public function test_customer_cannot_access_another_customers_accounts_or_transactions(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $otherCustomer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '25.00');
        $otherAccount = $this->account($otherCustomer, '50.00');

        $ownTransaction = Transaction::create([
            'account_id' => $account->id,
            'type' => 'deposit',
            'amount' => '25.00',
            'balance_before' => '0.00',
            'balance_after' => '25.00',
            'reference' => 'TXN-OWNACCOUNT001',
            'operation_reference' => 'OP-OWNACCOUNT001',
            'description' => 'Own account test deposit',
            'status' => 'completed',
        ]);
        Transaction::create([
            'account_id' => $otherAccount->id,
            'type' => 'deposit',
            'amount' => '50.00',
            'balance_before' => '0.00',
            'balance_after' => '50.00',
            'reference' => 'TXN-OTHERACCOUNT01',
            'operation_reference' => 'OP-OTHERACCOUNT01',
            'description' => 'Other account test deposit',
            'status' => 'completed',
        ]);

        Sanctum::actingAs($customer);

        $this->getJson('/api/customer/accounts')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $account->id)
            ->assertJsonMissing(['id' => $otherAccount->id]);

        $this->getJson('/api/customer/transactions')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', $ownTransaction->id)
            ->assertJsonMissing(['reference' => 'TXN-OTHERACCOUNT01']);

        $this->getJson('/api/customer/transactions?account_id='.$otherAccount->id)
            ->assertForbidden();
    }

    public function test_dashboards_include_database_backed_activity_and_summaries(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '80.00');
        Transaction::create([
            'account_id' => $account->id,
            'type' => 'deposit',
            'amount' => '80.00',
            'balance_before' => '0.00',
            'balance_after' => '80.00',
            'reference' => 'TXN-DASHBOARD001',
            'operation_reference' => 'OP-DASHBOARD001',
            'description' => 'Dashboard test deposit',
            'status' => 'completed',
        ]);

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('total_customers', 1)
            ->assertJsonPath('total_accounts', 1)
            ->assertJsonPath('account_stats.active', 1)
            ->assertJsonPath('activity.6.credits', 80)
            ->assertJsonPath('activity.6.count', 1)
            ->assertJsonPath('recent_customers.0.accounts_count', 1);

        Sanctum::actingAs($customer);
        $this->getJson('/api/customer/dashboard')
            ->assertOk()
            ->assertJsonPath('available_balance', 80)
            ->assertJsonPath('deposit_total', 80)
            ->assertJsonPath('activity.6.credits', 80);
    }

    public function test_transaction_search_matches_transaction_and_operation_references(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '100.00');
        $transactions = [
            ['deposit', 'TXN-DEPOSIT-12345678', 'OP-DEPOSIT-123456789'],
            ['withdrawal', 'TXN-WITHDRAW-123456', 'OP-WITHDRAW-12345678'],
            ['transfer_out', 'TXN-TRANSFER-123456', 'OP-TRANSFER-12345678'],
        ];

        foreach ($transactions as [$type, $reference, $operationReference]) {
            Transaction::create([
                'account_id' => $account->id,
                'type' => $type,
                'amount' => '10.00',
                'balance_before' => '100.00',
                'balance_after' => '90.00',
                'reference' => $reference,
                'operation_reference' => $operationReference,
                'description' => 'Reference search test',
                'status' => 'completed',
            ]);
        }

        Sanctum::actingAs($customer);
        $this->getJson('/api/customer/transactions?reference=TXN-DEPOSIT-12345678')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.type', 'deposit')
            ->assertJsonPath('data.0.reference', 'TXN-DEPOSIT-12345678');
        $this->getJson('/api/customer/transactions?reference=OP-WITHDRAW-12345678')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.type', 'withdrawal')
            ->assertJsonPath('data.0.operation_reference', 'OP-WITHDRAW-12345678');
        $this->getJson('/api/customer/transactions?reference='.str_repeat('X', 31))
            ->assertOk()
            ->assertJsonPath('total', 0);
        $this->getJson('/api/customer/transactions?reference='.str_repeat('X', 51))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reference');

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/transactions?reference=OP-TRANSFER-12345678')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.type', 'transfer_out')
            ->assertJsonPath('data.0.operation_reference', 'OP-TRANSFER-12345678');
        $this->getJson('/api/admin/transactions?reference='.str_repeat('X', 31))
            ->assertOk()
            ->assertJsonPath('total', 0);
    }

    public function test_customer_can_deposit_money(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '0.00');
        Sanctum::actingAs($customer);

        $this->postJson("/api/accounts/{$account->id}/deposit", [
            'amount' => '150.50',
        ])
            ->assertOk()
            ->assertJsonPath('account.balance', '150.50');

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => '150.50',
        ]);
        $this->assertDatabaseHas('transactions', [
            'account_id' => $account->id,
            'type' => 'deposit',
            'amount' => '150.50',
        ]);
    }

    public function test_withdrawal_cannot_exceed_balance(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '50.00');
        Sanctum::actingAs($customer);

        $this->postJson("/api/accounts/{$account->id}/withdraw", [
            'amount' => '50.01',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Insufficient available balance.');

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => '50.00',
        ]);
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_blocked_account_cannot_receive_transactions(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $account = $this->account($customer, '100.00', 'blocked');
        Sanctum::actingAs($customer);

        $this->postJson("/api/accounts/{$account->id}/deposit", [
            'amount' => '10.00',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Transactions are not allowed on this account.');

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => '100.00',
        ]);
    }

    public function test_closed_accounts_cannot_deposit_withdraw_or_transfer(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $closedSender = $this->account($customer, '100.00', 'closed');
        $activeAccount = $this->account($customer, '50.00');
        $closedReceiver = $this->account($customer, '75.00', 'closed');
        Sanctum::actingAs($customer);

        $this->postJson("/api/accounts/{$closedSender->id}/deposit", [
            'amount' => '10.00',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Transactions are not allowed on this account.');

        $this->postJson("/api/accounts/{$closedSender->id}/withdraw", [
            'amount' => '10.00',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Transactions are not allowed on this account.');

        $this->postJson('/api/transfers', [
            'from_account_id' => $closedSender->id,
            'to_account_number' => $activeAccount->account_number,
            'amount' => '10.00',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Transactions are not allowed on this account.');

        $this->postJson('/api/transfers', [
            'from_account_id' => $activeAccount->id,
            'to_account_number' => $closedReceiver->account_number,
            'amount' => '10.00',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Transactions are not allowed on this account.');

        $this->assertDatabaseHas('accounts', ['id' => $closedSender->id, 'balance' => '100.00']);
        $this->assertDatabaseHas('accounts', ['id' => $activeAccount->id, 'balance' => '50.00']);
        $this->assertDatabaseHas('accounts', ['id' => $closedReceiver->id, 'balance' => '75.00']);
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_transfer_updates_both_accounts_and_creates_two_ledger_entries(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $sender = $this->account($customer, '200.00');
        $receiver = $this->account($customer, '50.00');
        Sanctum::actingAs($customer);

        $this->postJson('/api/transfers', [
            'from_account_id' => $sender->id,
            'to_account_number' => $receiver->account_number,
            'amount' => '75.25',
        ])
            ->assertOk()
            ->assertJsonPath('sender.balance', '124.75')
            ->assertJsonPath('receiver.balance', '125.25');

        $this->assertDatabaseHas('accounts', ['id' => $sender->id, 'balance' => '124.75']);
        $this->assertDatabaseHas('accounts', ['id' => $receiver->id, 'balance' => '125.25']);

        $entries = Transaction::where('operation_reference', Transaction::where(
            'account_id',
            $sender->id,
        )->value('operation_reference'))->get();

        $this->assertCount(2, $entries);
        $this->assertEqualsCanonicalizing(
            ['transfer_out', 'transfer_in'],
            $entries->pluck('type')->all(),
        );
    }

    public function test_insufficient_transfer_is_atomic(): void
    {
        $customer = User::factory()->create(['role' => 'customer']);
        $sender = $this->account($customer, '25.00');
        $receiver = $this->account($customer, '40.00');
        Sanctum::actingAs($customer);

        $this->postJson('/api/transfers', [
            'from_account_id' => $sender->id,
            'to_account_number' => $receiver->account_number,
            'amount' => '30.00',
        ])
            ->assertUnprocessable();

        $this->assertDatabaseHas('accounts', ['id' => $sender->id, 'balance' => '25.00']);
        $this->assertDatabaseHas('accounts', ['id' => $receiver->id, 'balance' => '40.00']);
        $this->assertDatabaseCount('transactions', 0);
    }

    private function account(
        User $customer,
        string $balance,
        string $status = 'active',
    ): Account {
        return Account::create([
            'user_id' => $customer->id,
            'account_number' => 'AFN'.random_int(100000000000, 999999999999),
            'balance' => $balance,
            'currency' => 'AFN',
            'status' => $status,
        ]);
    }
}
