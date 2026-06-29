import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kfdntfmqemlkoylpczef.supabase.co';
const supabaseKey = 'sb_publishable_pq-mBP_VIXCS-C4f7Z5e5g_e8zWX0dQ';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAuth() {
  const { data, error } = await supabase.auth.signUp({
    email: 'test' + Date.now() + '@example.com',
    password: 'password123',
  });
  console.log('Result:', { data, error });
}

testAuth();
