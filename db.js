import { createClient } from '@supabase/supabase-js';

// Connect to Supabase (Postgres). Skipped if the keys are missing, so the bot still works.
const supabase = process.env.SUPABASE_URL
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
  : null;

// Save one question and answer. Errors are logged, never shown to the user.
export async function saveConversation(row) {
  if (!supabase) return;
  const { error } = await supabase.from('conversations').insert(row);
  if (error) console.error('Could not save conversation:', error.message);
}