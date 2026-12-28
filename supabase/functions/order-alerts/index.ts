import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function required(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error("Missing Edge Function secret: " + name);
  return value;
}

function toIndiaNumber(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(digits)) throw new Error("ORDER_ALERT_PHONE must be a valid 10-digit Indian mobile number.");
  return digits;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
    status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

  try {
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) throw new Error("Please sign in before requesting an order alert.");

    const supabase = createClient(required("SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });
    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "");
    if (!orderId) throw new Error("Missing orderId.");

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id,customer_name,mobile,area,total_paise,status,restaurant_sms_sent_at,restaurants!inner(name),order_items(item_name,quantity,line_total_paise)")
      .eq("id", orderId)
      .maybeSingle();
    if (orderError) throw orderError;
    if (!order) throw new Error("Order not found.");
    if (order.status !== "new") throw new Error("Only newly placed orders can trigger this alert.");
    if (order.restaurant_sms_sent_at) return new Response(JSON.stringify({ ok: true, alreadySent: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    const restaurant = Array.isArray(order.restaurants) ? order.restaurants[0] : order.restaurants;
    const restaurantName = restaurant?.name || "FoodMitra kitchen";
    const itemLines = (order.order_items || []).map((item: any) =>
      item.item_name + " x" + item.quantity + " (Rs " + (Number(item.line_total_paise || 0) / 100).toFixed(2) + ")"
    );
    const shortId = String(order.id).slice(0, 8).toUpperCase();
    const total = (Number(order.total_paise || 0) / 100).toFixed(2);
    const message = [
      "FoodMitra NEW ORDER #" + shortId,
      "Kitchen: " + restaurantName,
      "Customer: " + order.customer_name,
      "Mobile: " + (order.mobile || "Not provided"),
      "Area: " + (order.area || "Not provided"),
      "Items:",
      ...itemLines,
      "TOTAL: Rs " + total,
      "Please open FoodMitra Restaurant Partner app to accept/reject.",
    ].join("\n");

    const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        "authorization": required("FAST2SMS_API_KEY"),
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        route: "q",
        message,
        numbers: toIndiaNumber(required("ORDER_ALERT_PHONE")),
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.return !== true) {
      throw new Error(result.message?.join?.(" ") || result.message || result.error || "Fast2SMS request failed (" + response.status + ")");
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({ restaurant_sms_sent_at: new Date().toISOString(), restaurant_alert_error: null })
      .eq("id", order.id)
      .is("restaurant_sms_sent_at", null);
    if (updateError) throw updateError;

    return new Response(JSON.stringify({
      ok: true, smsAccepted: true, requestId: result.request_id || null,
      message: result.message || ["SMS accepted by Fast2SMS"],
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ ok: false, error: String(error) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
