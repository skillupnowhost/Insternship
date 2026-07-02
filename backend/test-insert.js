import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function testInsert() {
  const transactionData = {
    user_id: '00000000-0000-0000-0000-000000000000',
    type: 'deposit',
    amount: 10,
    fee: 1.5,
    net_amount: 10,
    tax_amount: 0,
    tax_percentage: 0,
    tax_name: 'Tax',
    tax_country_code: 'US',
    final_amount: 10,
    description: 'Test Deposit'
  };

  console.log('Trying to insert full transactionData...');
  let { data, error } = await supabase.from('transactions').insert(transactionData).select().single();
  
  if (error) {
    console.log('Full insert failed:', error);
    console.log('Error Code:', error.code);
    if (error.code === '42703' || error.code === 'PGRST204') {
      const {
        tax_amount,
        tax_percentage,
        tax_name,
        tax_country_code,
        final_amount,
        ...legacyTransactionData
      } = transactionData;
      
      console.log('Trying fallback insert with:', Object.keys(legacyTransactionData));
      ({ data, error } = await supabase.from('transactions').insert(legacyTransactionData).select().single());
      if (error) {
         console.log('Fallback insert failed:', error);
      } else {
         console.log('Fallback insert succeeded!', data);
      }
    }
  } else {
    console.log('Full insert succeeded!', data);
  }
}

testInsert();
