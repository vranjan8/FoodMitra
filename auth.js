// FoodMitra customer authentication: passwordless mobile OTP.
// Supabase Phone provider and an SMS provider must be enabled in the project.
let foodMitraOtpPhone = "";
let foodMitraOtpName = "";
let foodMitraOtpPending = false;
let customerOtpBusy = false;
let customerOrderHistoryPoll = null;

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
      .select("id,status,total_paise,payment_method,payment_status,fulfillment_method,created_at,area,restaurants(name),order_items(item_name,quantity,line_total_paise)")
      .eq("customer_id",user.id)
      .order("created_at",{ascending:false})
      .limit(50);
    if (error) throw error;
    if (!orders || !orders.length) {
      host.innerHTML = '<p class="profile-footnote">No orders yet. Your orders will appear here after you place your first order.</p>';
      return;
    }
    const statusLabels = {new:"Order placed",accepted:"Accepted",rejected:"Rejected",preparing:"Preparing",ready:"Ready",out_for_delivery:"Out for delivery",delivered:"Delivered",completed:"Completed",cancelled:"Cancelled"};
    host.innerHTML = orders.map(order => {
      const restaurant = Array.isArray(order.restaurants) ? order.restaurants[0] : order.restaurants;
      const items = (order.order_items || []).map(item =>
        customerOrderEscape(item.item_name) + " × " + Number(item.quantity) + " — " + customerOrderMoney(item.line_total_paise)
      ).join("<br>");
      const when = order.created_at ? new Date(order.created_at).toLocaleString() : "Date unavailable";
      const fulfilment = order.fulfillment_method === "delivery" ? "Home delivery" : "Pickup";
      const payment = order.payment_method === "online" ? "Online · " + (order.payment_status || "pending") : "Cash on delivery / pickup";
      return '<article class="customer-order-card"><div class="customer-order-top"><span class="customer-order-id">Order #' +
        customerOrderEscape(String(order.id).slice(0,8).toUpperCase()) + '</span><span class="customer-order-status">' +
        customerOrderEscape(statusLabels[order.status] || order.status || "Processing") + '</span></div><div class="customer-order-meta">' +
        customerOrderEscape(restaurant?.name || "FoodMitra kitchen") + " · " + fulfilment + " · " + customerOrderEscape(when) +
        '<br>' + customerOrderEscape(order.area || "") + " · " + customerOrderEscape(payment) +
        '</div><div class="customer-order-items">' + (items || "Order item details unavailable") +
        '</div><div class="customer-order-total"><span>Total</span><span>' + customerOrderMoney(order.total_paise) +
        '</span></div></article>';
    }).join("");
  } catch (error) {
    console.error("Could not load customer order history:",error);
    host.innerHTML = '<p class="profile-footnote">Could not load order history: ' + customerOrderEscape(error.message || "Please try again.") + '</p>';
  }
}

async function openAuth() {
  document.getElementById("authOverlay").classList.add("show");
  const message = document.getElementById("authMessage");
  if (message) message.textContent = "";
  const {data:{user}} = await supabaseClient.auth.getUser();
  const signedIn = !!user;
  document.getElementById("accountSignedIn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("authForm")?.classList.toggle("hidden", signedIn);
  document.getElementById("customerEmailForm")?.classList.toggle("hidden", signedIn);
  document.getElementById("customerAuthChoices")?.classList.toggle("hidden", signedIn);
  document.getElementById("resendOtpBtn")?.classList.add("hidden");
  document.getElementById("accountSignOutBtn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("authIntro")?.classList.toggle("hidden", signedIn);
  if (signedIn) {
    foodMitraRenderAccount(user);
    foodMitraOtpPending = false;
    await loadCustomerOrderHistory();
    if (customerOrderHistoryPoll) clearInterval(customerOrderHistoryPoll);
    customerOrderHistoryPoll = setInterval(() => {
      const overlay = document.getElementById("authOverlay");
      if (overlay?.classList.contains("show")) loadCustomerOrderHistory();
    }, 10000);
    return;
  }
  showCustomerAuthMethod("mobile");
  document.getElementById("otpField")?.classList.add("hidden");
  document.getElementById("sendOtpBtn")?.classList.remove("hidden");
  document.getElementById("verifyOtpBtn")?.classList.add("hidden");
  foodMitraOtpPending = false;
  const form = document.getElementById("authForm");
  if (form) {
    form.elements.phone.readOnly = false;
    form.elements.fullName.readOnly = false;
    form.elements.otp.required = false;
    form.elements.otp.value = "";
  }
}

let customerAuthMethod = "mobile";
function showCustomerAuthMethod(method) {
  customerAuthMethod = method === "email" ? "email" : "mobile";
  document.getElementById("authForm")?.classList.toggle("hidden", customerAuthMethod !== "mobile");
  document.getElementById("customerEmailForm")?.classList.toggle("hidden", customerAuthMethod !== "email");
  document.getElementById("resendOtpBtn")?.classList.add("hidden");
  document.getElementById("authMessage").textContent = "";
}
let customerEmailOtpAddress = "";
let customerEmailOtpName = "";
let customerEmailOtpPending = false;
async function submitCustomerEmailAuth(event) {
  event.preventDefault();
  const form = document.getElementById("customerEmailForm");
  const message = document.getElementById("authMessage");
  if (!customerEmailOtpPending && !form.reportValidity()) return;
  const sendButton = document.getElementById("customerEmailSendOtp");
  const verifyButton = document.getElementById("customerEmailVerifyOtp");
  const emailInput = form.elements.email;
  const nameInput = form.elements.fullName;
  const otpInput = form.elements.otp;
  try {
    if (!customerEmailOtpPending) {
      customerEmailOtpAddress = String(emailInput.value || "").trim().toLowerCase();
      customerEmailOtpName = String(nameInput.value || "").trim();
      if (!customerEmailOtpAddress) throw new Error("Enter your email address.");
      sendButton.disabled = true;
      message.textContent = "Sending OTP to " + customerEmailOtpAddress + "…";
      const {error} = await supabaseClient.auth.signInWithOtp({
        email: customerEmailOtpAddress,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: new URL("/FoodMitra/customer/", window.location.origin).href,
          data: customerEmailOtpName ? {full_name:customerEmailOtpName,name:customerEmailOtpName} : {}
        }
      });
      if (error) throw error;
      customerEmailOtpPending = true;
      emailInput.readOnly = true;
      nameInput.readOnly = true;
      otpInput.required = true;
      document.getElementById("customerEmailOtpField").classList.remove("hidden");
      sendButton.classList.add("hidden");
      verifyButton.classList.remove("hidden");
      document.getElementById("customerEmailResendOtp").classList.remove("hidden");
      otpInput.focus();
      message.textContent = "Email OTP sent. Enter the 6-digit code from your inbox.";
    } else {
      const token = String(otpInput.value || "").trim();
      if (!/^[0-9]{6}$/.test(token)) throw new Error("Enter the 6-digit email OTP.");
      verifyButton.disabled = true;
      message.textContent = "Verifying email OTP…";
      const {data,error} = await supabaseClient.auth.verifyOtp({
        email: customerEmailOtpAddress, token, type: "email"
      });
      if (error) throw error;
      if (!data.session || !data.user) throw new Error("OTP verified, but no signed-in session was returned. Please try again.");
      customerEmailOtpPending = false;
      foodMitraRefreshAccount();
      closeOverlay("authOverlay");
      showFoodMitraToast("Successfully signed in with email OTP!");
    }
  } catch (error) {
    message.textContent = error.message || "Could not complete email verification. Please try again.";
  } finally {
    sendButton.disabled = false;
    verifyButton.disabled = false;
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
    customerEmailOtpPending = false;
    foodMitraRenderAccount(data.user);
    closeOverlay("authOverlay");
    showFoodMitraToast("Successfully signed in with email and password!");
  } catch (error) {
    message.textContent = error.message || "Email sign-in failed. Check your email and password.";
  } finally {
    button.disabled = false;
  }
}

async function resendCustomerEmailOtp() {
  if (!customerEmailOtpAddress || !customerEmailOtpPending) return;
  const message = document.getElementById("authMessage");
  const button = document.getElementById("customerEmailResendOtp");
  button.disabled = true;
  try {
    message.textContent = "Resending email OTP…";
    const {error} = await supabaseClient.auth.signInWithOtp({
      email: customerEmailOtpAddress,
      options: {
        shouldCreateUser:true,
        emailRedirectTo: new URL("/FoodMitra/customer/", window.location.origin).href,
        data:customerEmailOtpName ? {full_name:customerEmailOtpName,name:customerEmailOtpName} : {}
      }
    });
    if (error) throw error;
    message.textContent = "A new OTP has been sent to " + customerEmailOtpAddress + ".";
  } catch (error) {
    message.textContent = error.message || "Could not resend email OTP.";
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

function normalizeIndianPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return "+91" + digits;
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) return "+" + digits;
  throw new Error("Enter a valid 10-digit Indian mobile number.");
}

async function submitAuth(event) {
  event.preventDefault();
  if (customerOtpBusy) return;
  const form = event.currentTarget;
  const data = new FormData(form);
  const mode = event.submitter?.value || (foodMitraOtpPending ? "verify" : "send");
  const message = document.getElementById("authMessage");
  const phoneInput = form.elements.phone;
  const nameInput = form.elements.fullName;
  const otpInput = form.elements.otp;
  customerOtpBusy = true;
  if (event.submitter) event.submitter.disabled = true;
  try {
    if (mode === "send") {
      foodMitraOtpPhone = normalizeIndianPhone(phoneInput.value);
      foodMitraOtpName = String(nameInput.value || "").trim();
      if (!foodMitraOtpName) throw new Error("Please enter your full name.");
      message.textContent = "Sending OTP to " + foodMitraOtpPhone + "…";
      const {error} = await supabaseClient.auth.signInWithOtp({
        phone: foodMitraOtpPhone,
        options: {data:{full_name:foodMitraOtpName}, shouldCreateUser:true}
      });
      if (error) throw error;
      foodMitraOtpPending = true;
      document.getElementById("otpField").classList.remove("hidden");
      document.getElementById("sendOtpBtn").classList.add("hidden");
      document.getElementById("verifyOtpBtn").classList.remove("hidden");
      document.getElementById("resendOtpBtn").classList.remove("hidden");
      phoneInput.readOnly = true;
      nameInput.readOnly = true;
      otpInput.required = true;
      otpInput.focus();
      message.textContent = "OTP sent. Enter the 6-digit code received on your mobile.";
    } else {
      if (!foodMitraOtpPending || !foodMitraOtpPhone) throw new Error("Please request an OTP first.");
      const token = String(otpInput.value || "").trim();
      if (!/^[0-9]{6}$/.test(token)) throw new Error("Enter the 6-digit OTP.");
      message.textContent = "Verifying OTP…";
      const {data:result,error} = await supabaseClient.auth.verifyOtp({phone:foodMitraOtpPhone, token, type:"sms"});
      if (error) throw error;
      if (!result.session || !result.user) throw new Error("OTP verified, but no signed-in session was returned. Please try again.");
      // Existing phone accounts may not have received metadata on their first signup.
      // Save the name entered in the OTP form so it is available on every device.
      if (foodMitraOtpName) {
        const {error:profileNameError} = await supabaseClient.auth.updateUser({
          data:{full_name:foodMitraOtpName, name:foodMitraOtpName}
        });
        if (profileNameError) console.warn("Could not save customer display name:", profileNameError);
      }
      foodMitraOtpPending = false;
      await foodMitraRefreshAccount();
      closeOverlay("authOverlay");
      showFoodMitraToast("Successfully signed in!");
    }
  } catch (error) {
    message.textContent = error.message || "Could not complete mobile verification. Please try again.";
  } finally {
    customerOtpBusy = false;
    document.getElementById("sendOtpBtn").disabled = false;
    document.getElementById("verifyOtpBtn").disabled = false;
  }
}

async function resendCustomerOtp() {
  if (!foodMitraOtpPhone || customerOtpBusy) return;
  const message = document.getElementById("authMessage");
  customerOtpBusy = true;
  try {
    message.textContent = "Resending OTP…";
    const {error} = await supabaseClient.auth.signInWithOtp({
      phone:foodMitraOtpPhone,
      options:{data:{full_name:foodMitraOtpName},shouldCreateUser:true}
    });
    if (error) throw error;
    message.textContent = "A new OTP has been sent to " + foodMitraOtpPhone + ".";
  } catch (error) {
    message.textContent = error.message || "Could not resend OTP.";
  } finally {
    customerOtpBusy = false;
  }
}

async function signOutUser() {
  const {error} = await supabaseClient.auth.signOut();
  const message = document.getElementById("authMessage");
  if (error) { if (message) message.textContent = error.message; return; }
  foodMitraOtpPending = false;
  foodMitraOtpPhone = "";
  if (customerOrderHistoryPoll) { clearInterval(customerOrderHistoryPoll); customerOrderHistoryPoll = null; }
  foodMitraRefreshAccount();
  document.getElementById("accountSignedIn")?.classList.add("hidden");
  document.getElementById("authForm")?.classList.remove("hidden");
  document.getElementById("customerEmailForm")?.classList.add("hidden");
  document.getElementById("customerAuthChoices")?.classList.remove("hidden");
  showCustomerAuthMethod("mobile");
  document.getElementById("accountSignOutBtn")?.classList.add("hidden");
  document.getElementById("authIntro")?.classList.remove("hidden");
  if (message) message.textContent = "Signed out.";
}

showCheckout = function () {
  if (!cartCount()) return;
  supabaseClient.auth.getUser().then(({data:{user}}) => {
    if (!user) {
      closeOverlay("cartOverlay");
      openAuth();
      document.getElementById("authMessage").textContent = "Verify your mobile number to continue to checkout.";
      return;
    }
    const total = Object.values(cart).reduce((sum,item) => sum + item.price * item.qty, 0);
    document.getElementById("checkoutTotal").innerHTML = "<span>Order total · customer pickup</span><span>₹" + total + "</span>";
    closeOverlay("cartOverlay");
    document.getElementById("checkoutOverlay").classList.add("show");
  }).catch(error => alert(error.message || "Please sign in and try again."));
};

submitDemoOrder = async function(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const {data:{user},error:userError} = await supabaseClient.auth.getUser();
  if (userError) { alert(userError.message); return; }
  if (!user) { openAuth(); return; }
  const data = new FormData(form);
  const cartEntries = Object.values(cart || {});
  const button = form.querySelector('button[type="submit"]');
  if (!cartEntries.length) { alert("Your cart is empty. Please add menu items again."); return; }
  button.disabled = true;
  button.textContent = "Refreshing menu…";
  try {
    // A saved cart can contain menu IDs from an older menu version.
    // Refresh the live menu and reconcile by ID first, then exact item name.
    const restaurantIds = [...new Set(cartEntries.map(item => item.restaurantDbId).filter(Boolean))];
    const restaurantId = restaurantIds[0] || window.foodmitraRestaurantId;
    if (!restaurantId || restaurantIds.length > 1) {
      throw new Error("Your cart contains items from different or outdated kitchens. Please clear the cart and add items from one kitchen.");
    }
    const {data:restaurant,error:restaurantError} = await supabaseClient
      .from("restaurants").select("id,is_active,is_accepting_orders")
      .eq("id",restaurantId).maybeSingle();
    if (restaurantError) throw restaurantError;
    if (!restaurant || !restaurant.is_active || restaurant.is_accepting_orders === false) {
      throw new Error("This kitchen is currently not accepting orders.");
    }
    const {data:liveItems,error:menuError} = await supabaseClient
      .from("menu_items").select("id,name,price_paise,is_available")
      .eq("restaurant_id",restaurantId).eq("is_available",true);
    if (menuError) throw new Error("Could not refresh the live menu: " + menuError.message);
    const normalizeName = value => String(value || "").trim().toLowerCase().replace(/\\s+/g," ");
    const refreshedItems = [];
    for (const item of cartEntries) {
      const live = (liveItems || []).find(row => row.id === item.menuItemId)
        || (liveItems || []).find(row => normalizeName(row.name) === normalizeName(item.name));
      if (!live) {
        throw new Error((item.name || "A cart item") + " is no longer available. Remove it from your cart, refresh the menu, and add an available item.");
      }
      item.menuItemId = live.id;
      item.restaurantDbId = restaurantId;
      item.name = live.name;
      item.price = Number(live.price_paise) / 100;
      refreshedItems.push({menu_item_id:live.id,quantity:Number(item.qty)});
    }
    saveCart();
    window.foodmitraRestaurantId = restaurantId;
    button.textContent = "Saving order…";
    const {data:orderId,error} = await supabaseClient.rpc("place_pickup_order", {
      p_restaurant_id:restaurantId,
      p_customer_name:String(data.get("customerName")).trim(),
      p_mobile:String(data.get("mobile")).replace(/\\D/g,"").slice(-10),
      p_area:String(data.get("area")),
      p_items:refreshedItems,
      p_payment_method:String(data.get("paymentMethod") || "cod")
    });
    if (error) throw error;
    const {data:savedOrder,error:orderReadError} = await supabaseClient
      .from("orders").select("id,total_paise,payment_method,payment_status")
      .eq("id",orderId).single();
    if (orderReadError) throw orderReadError;
    const orderTotal = Number(savedOrder.total_paise) / 100;
    const isUpi = savedOrder.payment_method === "online";
    const upiUri = "upi://pay?pa=" + encodeURIComponent("8825158267-2@axl") +
      "&pn=" + encodeURIComponent("FoodMitra") +
      "&am=" + encodeURIComponent(orderTotal.toFixed(2)) +
      "&cu=INR&tn=" + encodeURIComponent("FoodMitra order " + String(orderId).slice(0,8));
    document.getElementById("checkoutContent").innerHTML =
      '<div class="success-note"><strong>Pickup order request sent: #' + String(orderId).slice(0,8).toUpperCase() +
      '</strong><br>Thank you, ' + String(data.get("customerName")).replace(/[<>&"]/g,"") +
      '.<br>Total: ₹' + orderTotal.toFixed(2) +
      (isUpi ? ' · UPI payment selected. Status: pending verification.' : ' · Pay cash at pickup.') + '</div>' +
      (isUpi
        ? '<section style="background:#fff;border:1px solid #e8eee9;border-radius:12px;padding:15px;margin-top:14px"><strong>Pay with UPI</strong><p class="form-note">UPI ID: 8825158267-2@axl</p><p class="form-note">Amount: ₹' + orderTotal.toFixed(2) + '</p><a class="checkout" style="display:block;text-align:center;text-decoration:none;margin-top:12px" href="' + upiUri + '">Open UPI app and pay</a><p class="form-note" style="margin-top:10px">After paying, keep your UPI transaction reference. Payment remains pending until the FoodMitra team verifies the credit in the bank/UPI account. Do not pay twice.</p></section>'
        : '') +
      '<p class="form-note">Wait for the restaurant to accept your request and confirm the pickup time before travelling.</p>' +
      '<button class="checkout" style="margin-top:16px" onclick="finishDemo()">Back to FoodMitra</button>';
  } catch(error) {
    button.disabled = false;
    button.textContent = "Place pickup order";
    alert("Could not save your order: " + (error.message || "Please try again."));
  }
};

foodMitraInitAuth();
