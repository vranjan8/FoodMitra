// Customer authentication and Supabase-backed cash-on-delivery checkout.
let foodMitraUser = null;

function foodMitraRefreshAccount() {
  const button = document.getElementById("accountBtn");
  if (button) button.textContent = foodMitraUser ? "My account" : "Sign in";
}

async function foodMitraInitAuth() {
  try {
    const { data } = await supabaseClient.auth.getSession();
    foodMitraUser = data.session ? data.session.user : null;
    foodMitraRefreshAccount();
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      foodMitraUser = session ? session.user : null;
      foodMitraRefreshAccount();
    });
  } catch (error) {
    console.error("Account session check failed:", error);
  }
}

function openAuth() {
  const message = document.getElementById("authMessage");
  if (message) message.textContent = foodMitraUser ? "Signed in as " + foodMitraUser.email : "";
  document.getElementById("authOverlay").classList.add("show");
}

async function submitAuth(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const fullName = String(form.get("fullName") || "").trim();
  const mode = event.submitter && event.submitter.value === "signup" ? "signup" : "signin";
  const message = document.getElementById("authMessage");
  message.textContent = "Please wait…";
  try {
    let result;
    if (mode === "signup") {
      if (!fullName) {
        message.textContent = "Please enter your full name to create an account.";
        return;
      }
      result = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin
        }
      });
      if (result.error) throw result.error;
      if (!result.data.session) {
        message.textContent = "Account created. Please check your email and open the confirmation link. After confirmation, return here and press Sign in (not Create account).";
        return;
      }
    } else {
      result = await supabaseClient.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
    }
    foodMitraUser = result.data.user;
    foodMitraRefreshAccount();
    closeOverlay("authOverlay");
  } catch (error) {
    message.textContent = error.message || "Unable to sign in. Please try again.";
  }
}

async function signOutUser() {
  const { error } = await supabaseClient.auth.signOut();
  const message = document.getElementById("authMessage");
  if (error) {
    message.textContent = error.message;
    return;
  }
  foodMitraUser = null;
  foodMitraRefreshAccount();
  message.textContent = "Signed out.";
}

showCheckout = function () {
  if (!cartCount()) return;
  if (!foodMitraUser) {
    closeOverlay("cartOverlay");
    openAuth();
    document.getElementById("authMessage").textContent = "Please sign in or create an account before checkout.";
    return;
  }
  const total = Object.values(cart).reduce((sum, item) => sum + item.price * item.qty, 0);
  document.getElementById("checkoutTotal").innerHTML =
    "<span>Order total · customer pickup</span><span>₹" + total + "</span>";
  closeOverlay("cartOverlay");
  document.getElementById("checkoutOverlay").classList.add("show");
};

submitDemoOrder = async function (event) {
  event.preventDefault();
  const form = event.target;
  if (!form.reportValidity()) return;
  if (!foodMitraUser) {
    openAuth();
    return;
  }
  if (!window.foodmitraRestaurantId) {
    alert("The kitchen database is not ready. Please check the database status and try again.");
    return;
  }

  const data = new FormData(form);
  const items = Object.values(cart);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Saving order…";

  try {
    const { data: order, error } = await supabaseClient.from("orders").insert({
      customer_id: foodMitraUser.id,
      restaurant_id: window.foodmitraRestaurantId,
      customer_name: String(data.get("customerName")).trim(),
      mobile: String(data.get("mobile")).trim(),
      delivery_address: "Customer pickup",\n      fulfillment_method: "pickup",
      area: String(data.get("area")),
      payment_method: "cod",
      subtotal_paise: Math.round(subtotal * 100),
      delivery_fee_paise: 0,
      total_paise: Math.round(subtotal * 100)
    }).select("id").single();
    if (error) throw error;

    const orderItems = items.map(item => ({
      order_id: order.id,
      menu_item_id: item.menuItemId || null,
      item_name: item.name,
      unit_price_paise: Math.round(item.price * 100),
      quantity: item.qty,
      line_total_paise: Math.round(item.price * item.qty * 100)
    }));
    const { error: itemError } = await supabaseClient.from("order_items").insert(orderItems);
    if (itemError) throw itemError;

    document.getElementById("checkoutContent").innerHTML =
      '<div class="success-note"><strong>Pickup order request sent: #' + order.id.slice(0, 8).toUpperCase() +
      '</strong><br>Thank you, ' + String(data.get("customerName")).replace(/[<>&"]/g, "") +
      '.<br>Total: ₹' + subtotal + ' · Pay cash at pickup.</div>' +
      '<p class="form-note">Your request is saved. Wait for the restaurant to accept it and confirm your pickup time before travelling.</p>' +
      '<button class="checkout" style="margin-top:16px" onclick="finishDemo()">Back to FoodMitra</button>';
  } catch (error) {
    submitButton.disabled = false;
    submitButton.textContent = "Place pickup order";
    alert("Could not save your order: " + (error.message || "Please try again."));
  }
};

foodMitraInitAuth();
