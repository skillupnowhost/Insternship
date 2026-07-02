import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function runTest() {
  console.log('Using Supabase URL:', supabaseUrl);
  try {
    // 1. Sign up/in a test user
    const email = `admin_test_${Date.now()}@example.com`;
    const password = 'Password123!';
    
    console.log('Signing up test user...');
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password
    });
    
    if (authError) throw authError;
    const userId = authData.user.id;
    console.log('User signed up. ID:', userId);

    // 2. Promote user to admin
    console.log('Promoting user to admin in profiles...');
    const { error: promoteError } = await supabase
      .from('profiles')
      .update({ is_admin: true })
      .eq('id', userId);
    
    if (promoteError) throw promoteError;
    console.log('User promoted successfully.');

    // 3. Create a request-scoped client using the user's token
    const token = authData.session.access_token;
    const adminSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    });

    // 4. Try to fetch all profiles
    console.log('Testing: Select all profiles...');
    const { data: profiles, error: profilesError } = await adminSupabase
      .from('profiles')
      .select('*');
    
    console.log('Profiles result:', { count: profiles?.length, error: profilesError?.message });

    // 5. Try to fetch all wallets
    console.log('Testing: Select all wallets...');
    const { data: wallets, error: walletsError } = await adminSupabase
      .from('wallets')
      .select('*');
    
    console.log('Wallets result:', { count: wallets?.length, error: walletsError?.message });

    // Clean up
    console.log('Signing out...');
    await supabase.auth.signOut();
  } catch (err) {
    console.error('Test error:', err);
  }
}

runTest();
