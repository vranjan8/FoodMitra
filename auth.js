// FoodMitra customer authentication: email and password only.
let customerOrderHistoryPoll = null;
const customerOpenTrackingPanels = new Set();

function foodMitraRenderAccount(user) {
  const button = document.getElementById("accountBtn");
  if (button) button.innerHTML = user
    ? '<span aria-hidden="true">👤</span><span>My Profile</span>'
    : '<span aria-hidden="true">👤</span><span>Sign in</span>';
  if (!user) return;
  const metadata = user.user_metadata || {};
  const name = String(metadata.full_name || metadata.name || metadata.fullName || "").trim() || "FoodMitra customer";
  const phone = user.phone || metadata.phone || "Not available";
  const nameEl = document.getElementById("accountDisplayName");
  const phoneEl = document.getElementById("accountDisplayPhone");
  const greeting = document.getElementById("profileGreeting");
  const avatar = document.getElementById("accountAvatar");
  if (nameEl) nameEl.textContent = name;
  if (phoneEl) phoneEl.textContent = phone;
  if (greeting) greeting.textContent = "Hello, " + name;
  if (avatar) avatar.textContent = name.charAt(0).toUpperCase() || "👤";
}
function foodMitraRefreshAccount() {
  supabaseClient.auth.getUser().then(({data}) => {
    foodMitraRenderAccount(data && data.user);
  }).catch(error => console.warn("Could not refresh customer account", error));
}

async function foodMitraInitAuth() {
  try {
    const {data:{session}} = await supabaseClient.auth.getSession();
    foodMitraRenderAccount(session?.user || null);
    supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
      foodMitraRenderAccount(nextSession?.user || null);
    });
  } catch (error) {
    console.error("Account session check failed:", error);
  }
}


function toggleCustomerTracking(id) { const panel=document.getElementById(id); if(!panel) return; if(customerOpenTrackingPanels.has(id)){customerOpenTrackingPanels.delete(id);panel.classList.add("hidden");}else{customerOpenTrackingPanels.add(id);panel.classList.remove("hidden");} }

function customerOrderEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function customerOrderMoney(paise) {
  return "₹" + (Number(paise || 0) / 100).toFixed(2).replace(/\.00$/, "");
}
async function loadCustomerOrderHistory() {
  const host = document.getElementById("customerOrderHistory");
  if (!host) return;
  host.innerHTML = '<p class="profile-footnote">Loading your orders…</p>';
  try {
    const {data:{user},error:userError} = await supabaseClient.auth.getUser();
    if (userError) throw userError;
    if (!user) { host.innerHTML = '<p class="profile-footnote">Sign in to view your order history.</p>'; return; }
    const {data:orders,error} = await supabaseClient
      .from("orders")
      .select("id,status,total_paise,payment_method,payment_status,fulfillment_method,created_at,area,rider_pickup_confirmed,delivery_latitude,delivery_longitude,restaurants(name),order_items(item_name,quantity,line_total_paise)")
      .eq("customer_id",user.id)
      .order("created_at",{ascending:false})
      .limit(50);
    if (error) throw error;
    if (!orders || !orders.length) {
      host.innerHTML = '<p class="profile-footnote">No orders yet. Your orders will appear here after you place your first order.</p>';
      return;
    }
    const trackable=(orders||[]).filter(o=>o.status==="out_for_delivery").map(o=>o.id);let riderPoints={};if(trackable.length){const {data:points,error:pointError}=await supabaseClient.from("rider_locations").select("order_id,latitude,longitude,heading,speed_mps,captured_at").in("order_id",trackable);if(!pointError)(points||[]).forEach(p=>riderPoints[p.order_id]=p);}
const statusLabels = {new:"Order placed",accepted:"Accepted",rejected:"Rejected",preparing:"Preparing",ready:"Ready",out_for_delivery:"Out for delivery",delivered:"Delivered",completed:"Completed",cancelled:"Cancelled"};
    host.innerHTML = orders.map(order => {
      const restaurant = Array.isArray(order.restaurants) ? order.restaurants[0] : order.restaurants;
      const items = (order.order_items || []).map(item =>
        customerOrderEscape(item.item_name) + " × " + Number(item.quantity) + " — " + customerOrderMoney(item.line_total_paise)
      ).join("<br>");
      const when = order.created_at ? new Date(order.created_at).toLocaleString() : "Date unavailable";
      let trackingHtml="";const point=riderPoints[order.id];if(order.status==="out_for_delivery"){if(point){const lat=Number(point.latitude),lng=Number(point.longitude);let eta="",direction="";if(order.delivery_latitude!=null&&order.delivery_longitude!=null){const destLat=Number(order.delivery_latitude),destLng=Number(order.delivery_longitude),rad=x=>x*Math.PI/180,R=6371,dLat=rad(destLat-lat),dLng=rad(destLng-lng),h=Math.sin(dLat/2)**2+Math.cos(rad(lat))*Math.cos(rad(destLat))*Math.sin(dLng/2)**2,km=2*R*Math.asin(Math.sqrt(h)),bearing=(Math.atan2(Math.sin(dLng)*Math.cos(rad(destLat)),Math.cos(rad(lat))*Math.sin(rad(destLat))-Math.sin(rad(lat))*Math.cos(rad(destLat))*Math.cos(dLng))*180/Math.PI+360)%360,dirs=["N","NE","E","SE","S","SW","W","NW"];direction=dirs[Math.round(bearing/45)%8];eta=" · Approx. "+Math.max(1,Math.round(km*1.35/20*60))+" min";}const mapUrl="https://www.google.com/maps/dir/?api=1&origin="+lat+","+lng+(order.delivery_latitude!=null?"&destination="+Number(order.delivery_latitude)+","+Number(order.delivery_longitude):"")+"&travelmode=driving",mapEmbed="https://maps.google.com/maps?q="+lat+","+lng+"&z=15&output=embed";trackingHtml='<button type="button" class="menu-btn" style="width:100%;margin-top:10px" onclick="toggleCustomerTracking(\'customerTrack_'+order.id+'\')">📍 Open live rider tracking map</button><div id="customerTrack_'+order.id+'" class="customer-tracking '+(customerOpenTrackingPanels.has("customerTrack_"+order.id)?"":"hidden")+'"><b>🚴 Rider is on the way</b><br><iframe title="Live rider map" src="'+mapEmbed+'" loading="lazy" style="width:100%;height:190px;border:0;border-radius:9px;margin:8px 0"></iframe>Live location: '+lat.toFixed(5)+", "+lng.toFixed(5)+(direction?"<br>Direction: "+direction:"")+(eta?eta:"<br>ETA available when delivery pin is shared")+(point.captured_at?"<br><small>Updated "+new Date(point.captured_at).toLocaleTimeString():"")+'<br><a href="'+customerOrderEscape(mapUrl)+'" target="_blank" rel="noopener">View rider location / route on Google Maps</a></div>';}else{trackingHtml='<button type="button" class="menu-btn" style="width:100%;margin-top:10px" onclick="toggleCustomerTracking(\'customerTrack_'+order.id+'\')">📍 Open live rider tracking map</button><div id="customerTrack_'+order.id+'" class="customer-tracking '+(customerOpenTrackingPanels.has("customerTrack_"+order.id)?"":"hidden")+'">🚴 Rider assigned · Waiting for the rider GPS update… Keep this order open; the map will appear after the rider GPS update.</div>';}}
      const fulfilment = order.fulfillment_method === "delivery" ? "Home delivery" : "Pickup";
      const payment = order.payment_method === "online" ? "Online · " + (order.payment_status || "pending") : "Cash on delivery / pickup";
      return '<article class="customer-order-card"><div class="customer-order-top"><span class="customer-order-id">Order #' +
        customerOrderEscape(String(order.id).slice(0,8).toUpperCase()) + '</span><span class="customer-order-status">' +
        customerOrderEscape(statusLabels[order.status] || order.status || "Processing") + '</span></div><div class="customer-order-meta">' +
        customerOrderEscape(restaurant?.name || "FoodMitra kitchen") + " · " + fulfilment + " · " + customerOrderEscape(when) +
        '<br>' + customerOrderEscape(order.area || "") + " · " + customerOrderEscape(payment) +
        '</div><div class="customer-order-items">' + (items || "Order item details unavailable") +
        '</div>' + trackingHtml + '<div class="customer-order-total"><span>Total</span><span>' + customerOrderMoney(order.total_paise) +
        '</span></div></article>';
    }).join("");
  } catch (error) {
    console.error("Could not load customer order history:",error);
    host.innerHTML = '<p class="profile-footnote">Could not load order history: ' + customerOrderEscape(error.message || "Please try again.") + '</p>';
  }
}

async function openAuth() {
  document.getElementById("authOverlay")?.classList.add("show");
  const message = document.getElementById("authMessage");
  if (message) message.textContent = "";
  // getUser() can return "Auth session missing" for a normal signed-out visitor.
  // Read the local session first so new customers can always reach sign-up.
  const {data:{session},error} = await supabaseClient.auth.getSession();
  if (error) { if (message) message.textContent = error.message; return; }
  const user = session?.user || null;
  const signedIn = !!user;
  document.getElementById("accountSignedIn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("customerEmailForm")?.classList.toggle("hidden", signedIn);
  document.getElementById("accountSignOutBtn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("authIntro")?.classList.toggle("hidden", signedIn);
  if (signedIn) {
    foodMitraRenderAccount(user);
    await loadCustomerOrderHistory();
    if (customerOrderHistoryPoll) clearInterval(customerOrderHistoryPoll);
    customerOrderHistoryPoll = setInterval(() => {
      const overlay = document.getElementById("authOverlay");
      if (overlay?.classList.contains("show")) loadCustomerOrderHistory();
    }, 10000);
  } else {
    document.getElementById("customerEmailForm")?.classList.remove("hidden");
  }
}

let customerAuthMode = "signin";
function toggleCustomerAuthMode(mode) {
  const form = document.getElementById("customerEmailForm");
  if (!form) return;
  customerAuthMode = mode || (customerAuthMode === "signin" ? "signup" : "signin");
  const creating = customerAuthMode === "signup";
  const nameField = document.getElementById("customerNameField");
  const nameInput = document.querySelector("#customerEmailForm [name=fullName]");
  const submit = document.getElementById("customerEmailPasswordBtn");
  const toggle = document.getElementById("customerAuthModeBtn");
  const forgot = document.getElementById("customerForgotBtn");
  const intro = document.getElementById("authIntro");
  if (nameField) nameField.classList.toggle("hidden", !creating);
  if (nameInput) nameInput.required = creating;
  if (submit) submit.textContent = creating ? "Create account" : "Sign in";
  if (toggle) toggle.textContent = creating ? "Already have an account? Sign in" : "New to FoodMitra? Create account";
  if (forgot) forgot.classList.toggle("hidden", creating);
  if (intro) intro.textContent = creating ? "Create your free FoodMitra customer account to order from local kitchens and track your orders." : "Sign in to your FoodMitra account using your registered email address and password.";
  const message = document.getElementById("authMessage");
  if (message) message.textContent = "";
}
async function customerSubmitAuth() {
  if (customerAuthMode === "signup") return signUpCustomerWithEmailPassword();
  return signInCustomerWithEmailPassword();
}
async function signUpCustomerWithEmailPassword() {
  const form = document.getElementById("customerEmailForm");
  const message = document.getElementById("authMessage");
  const button = document.getElementById("customerEmailPasswordBtn");
  if (!form || !message || !button) return;
  const fullName = String(form.elements.namedItem("fullName")?.value || "").trim();
  const email = String(form?.elements.email?.value || "").trim().toLowerCase();
  const password = String(form?.elements.password?.value || "");
  if (fullName.length < 2) { message.textContent = "Enter your full name."; form?.elements.fullName?.focus(); return; }
  if (!email) { message.textContent = "Enter your email address."; form?.elements.email?.focus(); return; }
  if (password.length < 8) { message.textContent = "Password must be at least 8 characters."; form?.elements.password?.focus(); return; }
  button.disabled = true;
  button.textContent = "Creating account…";
  message.textContent = "Creating your FoodMitra account…";
  try {
    const {data,error} = await supabaseClient.auth.signUp({
      email, password,
      options: {
        data: { full_name: fullName, name: fullName },
        // Send Supabase email-confirmation links back to the published customer app.
        emailRedirectTo: "https://vranjan8.github.io/FoodMitra/customer/"
      }
    });
    if (error) throw error;
    if (data.user && data.session) {
      foodMitraRenderAccount(data.user);
      closeOverlay("authOverlay");
      showFoodMitraToast("Your FoodMitra account is ready!");
    } else if (data.user) {
      // Email confirmation is enabled in Supabase, so signup may correctly return no session.
      // Keep the confirmation guidance visible and switch the form to sign-in.
      customerAuthMode = "signin";
      const nameField = document.getElementById("customerNameField");
      const nameInput = form.elements.namedItem("fullName");
      const submit = document.getElementById("customerEmailPasswordBtn");
      const toggle = document.getElementById("customerAuthModeBtn");
      const forgot = document.getElementById("customerForgotBtn");
      const intro = document.getElementById("authIntro");
      if (nameField) nameField.classList.add("hidden");
      if (nameInput) nameInput.required = false;
      if (submit) submit.textContent = "Sign in";
      if (toggle) toggle.textContent = "New to FoodMitra? Create account";
      if (forgot) forgot.classList.remove("hidden");
      if (intro) intro.textContent = "Sign in to your FoodMitra account using your registered email address and password.";
      message.textContent = "Account created successfully. Check your inbox (and spam folder) for the confirmation email, then sign in.";
    } else {
      throw new Error("FoodMitra could not confirm account creation. Please try again.");
    }
  } catch (error) {
    message.textContent = error.message || "Could not create your account. Please try again.";
  } finally {
    button.disabled = false;
    button.textContent = customerAuthMode === "signup" ? "Create account" : "Sign in";
  }
}

async function signInCustomerWithEmailPassword() {
  const form = document.getElementById("customerEmailForm");
  const message = document.getElementById("authMessage");
  const email = String(form?.elements.email?.value || "").trim().toLowerCase();
  const password = String(form?.elements.password?.value || "");
  const button = document.getElementById("customerEmailPasswordBtn");
  if (!email) { message.textContent = "Enter your email address."; form?.elements.email?.focus(); return; }
  if (!password) { message.textContent = "Enter your password. If you do not have one yet, use Forgot password to set it."; form?.elements.password?.focus(); return; }
  button.disabled = true;
  message.textContent = "Signing in with email…";
  try {
    const {data,error} = await supabaseClient.auth.signInWithPassword({email,password});
    if (error) throw error;
    if (!data.session || !data.user) throw new Error("Sign-in did not return a session. Please try again.");
    foodMitraRenderAccount(data.user);
    closeOverlay("authOverlay");
    showFoodMitraToast("Successfully signed in with email and password!");
  } catch (error) {
    message.textContent = error.message || "Email sign-in failed. Check your email and password.";
  } finally {
    button.disabled = false;
  }
}

function showFoodMitraToast(message) {
  const toast = document.getElementById("foodMitraToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.foodMitraToastTimer);
  window.foodMitraToastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

async function signOutUser() {
  const {error} = await supabaseClient.auth.signOut();
  const message = document.getElementById("authMessage");
  if (error) { if (message) message.textContent = error.message; return; }
  if (customerOrderHistoryPoll) { clearInterval(customerOrderHistoryPoll); customerOrderHistoryPoll = null; }
  foodMitraRefreshAccount();
  document.getElementById("accountSignedIn")?.classList.add("hidden");
  document.getElementById("customerEmailForm")?.classList.remove("hidden");
  document.getElementById("accountSignOutBtn")?.classList.add("hidden");
  document.getElementById("authIntro")?.classList.remove("hidden");
  if (message) message.textContent = "Signed out.";
}

async function customerForgotPassword() {
  const form = document.getElementById("customerEmailForm");
  const email = String(form?.elements.email?.value || "").trim().toLowerCase();
  const message = document.getElementById("authMessage");
  if (!email) {
    if (message) message.textContent = "Enter your registered email address first.";
    form?.elements.email?.focus();
    return;
  }
  try {
    if (message) message.textContent = "Sending password reset link…";
    const {error} = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + location.pathname
    });
    if (error) throw error;
    if (message) message.textContent = "If this email is registered, a password reset link has been sent.";
  } catch (error) {
    if (message) message.textContent = error.message || "Could not send password reset email.";
  }
}

foodMitraInitAuth();
