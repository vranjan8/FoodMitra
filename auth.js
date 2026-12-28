// FoodMitra customer authentication: passwordless mobile OTP.
// Supabase Phone provider and an SMS provider must be enabled in the project.
let foodMitraOtpPhone = "";
let foodMitraOtpName = "";
let foodMitraOtpPending = false;
let customerOtpBusy = false;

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

async function openAuth() {
  document.getElementById("authOverlay").classList.add("show");
  const message = document.getElementById("authMessage");
  if (message) message.textContent = "";
  const {data:{user}} = await supabaseClient.auth.getUser();
  const signedIn = !!user;
  document.getElementById("accountSignedIn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("authForm")?.classList.toggle("hidden", signedIn);
  document.getElementById("resendOtpBtn")?.classList.add("hidden");
  document.getElementById("accountSignOutBtn")?.classList.toggle("hidden", !signedIn);
  document.getElementById("authIntro")?.classList.toggle("hidden", signedIn);
  if (signedIn) {
    foodMitraRenderAccount(user);
    foodMitraOtpPending = false;
    return;
  }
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
  foodMitraRefreshAccount();
  document.getElementById("accountSignedIn")?.classList.add("hidden");
  document.getElementById("authForm")?.classList.remove("hidden");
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
  if (!window.foodmitraRestaurantId) { alert("The kitchen database is not ready. Please try again."); return; }
  const data = new FormData(form);
  const items = Object.values(cart);
  const subtotal = items.reduce((sum,item) => sum + item.price * item.qty, 0);
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Saving order…";
  try {
    const orderItems = items.map(item => {
      if (!item.menuItemId) throw new Error("This menu item is not linked to the live restaurant menu. Please refresh and try again.");
      return {menu_item_id:item.menuItemId,quantity:item.qty};
    });
    const {data:orderId,error} = await supabaseClient.rpc("place_pickup_order", {
      p_restaurant_id:window.foodmitraRestaurantId,
      p_customer_name:String(data.get("customerName")).trim(),
      p_mobile:String(data.get("mobile")).trim(),
      p_area:String(data.get("area")),
      p_items:orderItems
    });
    if (error) throw error;
    document.getElementById("checkoutContent").innerHTML =
      '<div class="success-note"><strong>Pickup order request sent: #' + String(orderId).slice(0,8).toUpperCase() +
      '</strong><br>Thank you, ' + String(data.get("customerName")).replace(/[<>&"]/g,"") +
      '.<br>Total: ₹' + subtotal + ' · Pay cash at pickup.</div>' +
      '<p class="form-note">Wait for the restaurant to accept your request and confirm the pickup time before travelling.</p>' +
      '<button class="checkout" style="margin-top:16px" onclick="finishDemo()">Back to FoodMitra</button>';
  } catch(error) {
    button.disabled = false;
    button.textContent = "Place pickup order";
    alert("Could not save your order: " + (error.message || "Please try again."));
  }
};

foodMitraInitAuth();
