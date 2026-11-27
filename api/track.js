
const { createClient } = require('@supabase/supabase-js');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const {
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY
  } = process.env;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({
      error: 'Tracking is not configured yet.'
    });
  }

  const ref = String(req.query.ref || '')
    .trim().toUpperCase();

  const email = String(req.query.email || '')
    .trim().toLowerCase();

  if (!/^EQ-[A-F0-9]{8}$/.test(ref) || !email) {
    return res.status(400).json({
      error: 'Enter a valid reference and email.'
    });
  }

  const sb = createClient(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );

  const { data, error } = await sb
    .from('orders')
    .select('order_number,email,status')
    .eq('order_number', ref)
    .eq('email', email)
    .maybeSingle();

  if (error || !data) {
    return res.status(404).json({
      error: 'No matching request found. Check your reference and email.'
    });
  }

  return res.status(200).json({
    order_number: data.order_number,
    status: data.status
  });
};
