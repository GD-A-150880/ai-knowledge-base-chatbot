import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

console.log('URL:', process.env.SUPABASE_URL);
console.log('Key starts with:', process.env.SUPABASE_SERVICE_KEY?.slice(0, 10));

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const { data, error } = await supabase
  .from('conversations')
  .insert({ question: 'Test from test-db.js', channel: 'test' })
  .select();
console.log(error ? 'ERROR: ' + error.message : 'Saved OK: ' + JSON.stringify(data));