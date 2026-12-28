import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function required(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing Edge Function secret: ${name}`);
  return value;
}

function toIndiaNumber(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(digits)) throw new Error("Restaurant alert phone must be a valid 10-digit Indian mobile number.");
  return `+91${digits}`;
}

async function twilioPost(path: string, fields: Record<string, string>) {
  const sid = required("TWILIO_ACCOUNT_SID");
  const token = required("TWILIO_AUTH_TOKEN");
  const auth = btoa(`${sid}:${token}`);
  const body = new URLSearchParams(fields);
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/${path}.json`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Twilio request failed (${response.status})`);
  return result;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabase = createClient(required("SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });
    const now = Date.now();
    const { data: orders, error } = await supabase
      .from("orders")
      .select("id,customer_name,area,total_paise,created_at,status,restaurant_sms_sent_at,restaurant_call_sent_at,restaurants!inner(name,alert_phone)")
      .eq("status", "new")
      .is("restaurant_sms_sent_at", null)
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) throw error;
    let smsSent = 0;
    let callsSent = 0;
    let skipped = 0;

    for (const order of orders ?? []) {
      const restaurant = Array.isArray(order.restaurants) ? order.restaurants[0] : order.restaurants;
      if (!restaurant?.alert_phone) { skipped++; continue; }
      const to = toIndiaNumber(restaurant.alert_phone);
      const amount = (Number(order.total_paise || 0) / 100).toFixed(2);
      const shortId = String(order.id).slice(0, 8).toUpperCase();
      const sms = `FoodMitra: New pickup order #${shortId} for ${restaurant.name}. Customer: ${order.customer_name}. Area: ${order.area}. Total: Rs ${amount}. Open Partner app to accept or reject.`;
      try {
        await twilioPost(`Messages`, {
          To: to,
          From: required("TWILIO_FROM_NUMBER"),
          Body: sms,
        });
        await supabase.from("orders").update({ restaurant_sms_sent_at: new Date().toISOString(), restaurant_alert_error: null }).eq("id", order.id).is("restaurant_sms_sent_at", null);
        smsSent++;
      } catch (err) {
        await supabase.from("orders").update({ restaurant_alert_error: String(err).slice(0, 500) }).eq("id", order.id);
        continue;
      }
    }

    // A separate query catches orders whose SMS is already sent but whose call is due.
    const cutoff = new Date(now - 2 * 60 * 1000).toISOString();
    const { data: dueCalls, error: callQueryError } = await supabase
      .from("orders")
      .select("id,customer_name,area,total_paise,created_at,restaurant_sms_sent_at,restaurant_call_sent_at,restaurants!inner(name,alert_phone)")
      .eq("status", "new")
      .not("restaurant_sms_sent_at", "is", null)
      .is("restaurant_call_sent_at", null)
      .lte("restaurant_sms_sent_at", cutoff)
      .order("created_at", { ascending: true })
      .limit(100);
    if (callQueryError) throw callQueryError;

    for (const order of dueCalls ?? []) {
      const restaurant = Array.isArray(order.restaurants) ? order.restaurants[0] : order.restaurants;
      if (!restaurant?.alert_phone) { skipped++; continue; }
      const to = toIndiaNumber(restaurant.alert_phone);
      const shortId = String(order.id).slice(0, 8).toUpperCase();
      const amount = (Number(order.total_paise || 0) / 100).toFixed(2);
      const spoken = `FoodMitra alert. You have a new pickup order number ${shortId} from ${order.customer_name}. Pickup area ${order.area}. Order total rupees ${amount}. Please open the FoodMitra Partner app and accept or reject this order. Goodbye.`;
      const twiml = `<Response><Say language="en-IN">${spoken.replace(/[<&>]/g, "")}</Say></Response>`;
      try {
        await twilioPost("Calls", {
          To: to,
          From: required("TWILIO_FROM_NUMBER"),
          Twiml: twiml,
        });
        await supabase.from("orders").update({ restaurant_call_sent_at: new Date().toISOString(), restaurant_alert_error: null }).eq("id", order.id).is("restaurant_call_sent_at", null);
        callsSent++;
      } catch (err) {
        await supabase.from("orders").update({ restaurant_alert_error: String(err).slice(0, 500) }).eq("id", order.id);
      }
    }

    return new Response(JSON.stringify({ ok: true, smsSent, callsSent, skipped }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
