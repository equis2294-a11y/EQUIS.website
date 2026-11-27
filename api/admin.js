
const { createClient } = require('@supabase/supabase-js');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');

  const {
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY,
    ADMIN_EMAIL
  } = process.env;

  if (
    !SUPABASE_URL ||
    !SUPABASE_ANON_KEY ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !ADMIN_EMAIL
  ) {
    return res.status(503).json({
      error: 'Admin API is not configured.'
    });
  }

  const auth = req.headers.authorization || '';

  if (!auth.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Sign in required.'
    });
  }

  const verifier = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );

  const { data: userData, error: authError } =
    await verifier.auth.getUser(auth.slice(7));

  if (
    authError ||
    !userData.user ||
    userData.user.email.toLowerCase() !==
      ADMIN_EMAIL.toLowerCase()
  ) {
    return res.status(403).json({
      error: 'This account is not authorised as EQUIS admin.'
    });
  }

  const db = createClient(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );

  if (req.method === 'GET') {
    const [orders, inventory, offers] = await Promise.all([
      db.from('orders').select('*')
        .order('created_at', { ascending: false }).limit(500),
      db.from('inventory').select('*').order('item_name'),
      db.from('offers').select('*')
        .order('created_at', { ascending: false })
    ]);

    if (orders.error || inventory.error || offers.error) {
      return res.status(500).json({
        error: 'Could not load admin data.'
      });
    }

    const all = orders.data || [];

    return res.status(200).json({
      orders: all,
      inventory: inventory.data || [],
      offers: offers.data || [],
      stats: {
        total: all.length,
        pending: all.filter(x => x.status === 'pending').length,
        confirmed: all.filter(x => x.status === 'confirmed').length,
        delivered: all.filter(x => x.status === 'delivered').length
      }
    });
  }

  const b = req.body || {};

  if (req.method === 'PATCH' && b.kind === 'order') {
    const allowed = [
      'pending',
      'reviewing',
      'confirmed',
      'rejected',
      'in_production',
      'dispatched',
      'delivered'
    ];

    if (!allowed.includes(b.status)) {
      return res.status(400).json({
        error: 'Invalid status.'
      });
    }

    const { error } = await db.from('orders')
      .update({
        status: b.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', b.id);

    if (error) {
      return res.status(500).json({
        error: 'Could not update order.'
      });
    }

    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST' && b.kind === 'inventory') {
    if (
      !b.item_name ||
      !Number.isInteger(b.quantity) ||
      b.quantity < 0
    ) {
      return res.status(400).json({
        error: 'Enter an item name and non-negative whole quantity.'
      });
    }

    const { error } = await db.from('inventory').upsert(
      {
        item_name: String(b.item_name).slice(0, 100),
        quantity: b.quantity
      },
      { onConflict: 'item_name' }
    );

    if (error) {
      return res.status(500).json({
        error: 'Could not save inventory.'
      });
    }

    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST' && b.kind === 'offer') {
    if (!b.title || !b.code) {
      return res.status(400).json({
        error: 'Offer title and code are required.'
      });
    }

    const { error } = await db.from('offers').insert({
      title: String(b.title).slice(0, 100),
      code: String(b.code).slice(0, 40),
      details: String(b.details || '').slice(0, 300),
      active: true
    });

    if (error) {
      return res.status(500).json({
        error: 'Could not save offer.'
      });
    }

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({
    error: 'Method not allowed or invalid action.'
  });
};
