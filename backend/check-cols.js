import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function checkColumns() {
  const { data: rows, error: selError } = await supabase.from('transactions').select('*').limit(1);
  if (selError) {
    console.log('Error selecting from transactions:', selError);
  } else {
    if (rows && rows.length > 0) {
      console.log('Columns in transactions:', Object.keys(rows[0]));
    } else {
      console.log('Table is empty, cannot infer columns from a row. Let us insert a dummy one then rollback? Or check another table.');
    }
  }
}
checkColumns();
