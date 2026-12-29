/* FoodMitra password recovery for all role apps.
   Email recovery uses Supabase email links. Mobile recovery verifies an SMS OTP
   before allowing a password update. Supabase email/SMS providers must be configured. */
(function () {
  "use strict";
  function clientRef() {
    if (typeof db !== "undefined") return db;
    if (typeof supabaseClient !== "undefined") return supabaseClient;
    return null;
  }
  function addRecoveryLink() {
    const client = clientRef();
    if (!client) return;
    const forms = Array.from(document.querySelectorAll("form")).filter(form =>
      form.querySelector('input[type="password"]') && !form.dataset.recoveryAttached
    );
    forms.forEach(form => {
      form.dataset.recoveryAttached = "1";
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = "Forgot password? Reset by email or mobile";
      link.style.cssText = "display:block;width:100%;margin-top:12px;padding:9px;background:transparent;border:0;color:#176344;text-decoration:underline;font-weight:700;cursor:pointer";
      link.addEventListener("click", () => startRecovery(client));
      form.appendChild(link);
    });
    // Customer app uses passwordless phone sign-in; expose the same recovery
    // entry point inside its account form as well.
    const customerForm = document.getElementById("authForm");
    if (customerForm && !customerForm.dataset.recoveryAttached) {
      customerForm.dataset.recoveryAttached = "1";
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = "Forgot password? / Set a new password";
      link.style.cssText = "display:block;width:100%;margin-top:12px;padding:9px;background:transparent;border:0;color:#176344;text-decoration:underline;font-weight:700;cursor:pointer";
      link.addEventListener("click", () => startRecovery(client));
      customerForm.appendChild(link);
    }
  }
  function normalizePhone(value) {
    const digits = String(value || "").replace(/\D/g, "");
    if (digits.length === 10 && /^[6-9]/.test(digits)) return "+91" + digits;
    if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) return "+" + digits;
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }
  async function startRecovery(client) {
    const method = (prompt("Reset password using:\n1 = Email\n2 = Mobile SMS OTP", "1") || "").trim();
    if (method === "1") {
      const email = (prompt("Enter your registered email address:") || "").trim();
      if (!email) return;
      try {
        const redirectTo = location.origin + location.pathname;
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        alert("If this email is registered, Supabase will send a password-reset link. Open it on this device, then follow the password update prompt.");
      } catch (error) { alert("Could not send reset email: " + (error.message || error)); }
      return;
    }
    if (method === "2") {
      let phone;
      try { phone = normalizePhone(prompt("Enter your registered Indian mobile number:")); }
      catch (error) { alert(error.message); return; }
      try {
        const sent = await client.auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
        if (sent.error) throw sent.error;
        const token = (prompt("Enter the 6-digit SMS OTP:") || "").trim();
        if (!/^\d{6}$/.test(token)) throw new Error("Enter the 6-digit OTP.");
        const verified = await client.auth.verifyOtp({ phone, token, type: "sms" });
        if (verified.error) throw verified.error;
        const password = prompt("OTP verified. Enter your new password (at least 8 characters):");
        if (!password || password.length < 8) throw new Error("Password must be at least 8 characters.");
        const confirmPassword = prompt("Confirm your new password:");
        if (password !== confirmPassword) throw new Error("Passwords do not match.");
        const updated = await client.auth.updateUser({ password });
        if (updated.error) throw updated.error;
        alert("Password updated successfully. You can now sign in with your new password.");
      } catch (error) { alert("Mobile password reset failed: " + (error.message || error)); }
      return;
    }
    if (method) alert("Choose 1 for email or 2 for mobile.");
  }
  function attachRecoveryListener() {
    const client = clientRef();
    if (!client || client.__foodMitraRecoveryListener) return;
    client.__foodMitraRecoveryListener = true;
    client.auth.onAuthStateChange(async event => {
      if (event !== "PASSWORD_RECOVERY") return;
      setTimeout(async () => {
        const password = prompt("Email verified. Enter your new password (at least 8 characters):");
        if (!password || password.length < 8) { alert("Password must be at least 8 characters. Please restart Forgot password."); return; }
        const confirmPassword = prompt("Confirm your new password:");
        if (password !== confirmPassword) { alert("Passwords do not match. Please restart Forgot password."); return; }
        const { error } = await client.auth.updateUser({ password });
        if (error) alert("Could not update password: " + error.message);
        else alert("Password updated successfully. You can now sign in with your new password.");
      }, 250);
    });
  }
  window.fmStartPasswordRecovery = function () { const client = clientRef(); if (!client) { alert("Password recovery is unavailable. Please refresh the page."); return; } startRecovery(client); };
  function init() { addRecoveryLink(); attachRecoveryListener(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 900);
})();