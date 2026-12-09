import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-supabase-project')
);

// Singleton Supabase Client
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

// Pakistan Payment Details Configuration
export const PAKISTAN_PAYMENT_CONFIG = {
  meezanBank: {
    bankName: 'Meezan Bank Limited',
    accountTitle: 'MESAM ENTERPRISES',
    accountNumber: '0293-0105829101',
    iban: 'PK48MEZN0002930105829101',
    branch: 'Hali Road Branch, Quetta (Branch Code: 0293)',
    instructions: 'Transfer the exact order total via Meezan Bank Internet Banking / Mobile App or 1Link Raast / IBFT. Use your Order ID as the payment reference.',
  },
  jazzCash: {
    accountTitle: 'Mesam Ali (Mesam Enterprises)',
    mobileNumber: '0300-1234567',
    tillNumber: '6829104',
    instructions: 'Send money to JazzCash Mobile Account 0300-1234567 or pay via Till ID 6829104. Enter your Order ID in the reference note.',
  },
  easypaisa: {
    accountTitle: 'Mesam Ali (Mesam Enterprises)',
    mobileNumber: '0300-1234567',
    instructions: 'Transfer through Easypaisa App or USSD (*786#) to 0300-1234567. Copy the 11-digit TRX ID provided in your SMS confirmation.',
  },
};

export const PKR_PER_USD = 280;
export const PER_SELLER_SHIPPING_PKR = 250;
export const PER_SELLER_SHIPPING_USD = Number((PER_SELLER_SHIPPING_PKR / PKR_PER_USD).toFixed(2));

