import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Mangler VITE_SUPABASE_URL eller VITE_SUPABASE_ANON_KEY i .env')
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '')
