import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kfdntfmqemlkoylpczef.supabase.co';
const supabaseKey = 'sb_publishable_pq-mBP_VIXCS-C4f7Z5e5g_e8zWX0dQ';
const supabase = createClient(supabaseUrl, supabaseKey);

async function testApi() {
  try {
    const email = 'test' + Date.now() + '@example.com';
    const password = 'password123';
    
    console.log('Signing up user...');
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    
    const token = data.session.access_token;
    console.log('User signed up successfully. Token obtained.');

    console.log('Checking profile in database...');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    console.log('Profile check result:', { profile, profileError });

    console.log('Testing direct wallet insert...');
    const sessionCheck = await supabase.auth.getSession();
    console.log('Local client session user ID:', sessionCheck.data.session?.user?.id);

    const { data: directWallet, error: directError } = await supabase
      .from('wallets')
      .insert({ user_id: data.user.id, balance: 100.00 })
      .select()
      .single();
    console.log('Direct insert result:', { directWallet, directError });

    console.log('Hitting /api/wallet/balance...');
    const res1 = await fetch('http://localhost:5000/api/wallet/balance', { headers: { 'Authorization': `Bearer ${token}` } });
    console.log('Balance response:', res1.status, await res1.json());

    console.log('Hitting /api/wallet/transactions...');
    const res2 = await fetch('http://localhost:5000/api/wallet/transactions', { headers: { 'Authorization': `Bearer ${token}` } });
    console.log('Transactions response:', res2.status, await res2.json());

    console.log('Hitting /api/wallet/savings-plans...');
    const res3 = await fetch('http://localhost:5000/api/wallet/savings-plans', { headers: { 'Authorization': `Bearer ${token}` } });
    console.log('Savings plans response:', res3.status, await res3.json());

    console.log('Hitting /api/wallet/goals...');
    const res4 = await fetch('http://localhost:5000/api/wallet/goals', { headers: { 'Authorization': `Bearer ${token}` } });
    console.log('Goals response:', res4.status, await res4.json());
  } catch (err) {
    console.error('Test failed:', err);
  }
}

testApi();
