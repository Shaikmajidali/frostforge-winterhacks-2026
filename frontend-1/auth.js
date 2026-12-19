/**
 * auth.js: sign in and sign up pages.
 * Checks the form, shows a message next to each wrong field, then calls auth from common.js.
 * Relies on common.js: $, run, auth, HOME_PAGE.
 * Note: this file uses only plain ASCII characters, so it cannot be garbled by copy and paste.
 */
(() => {
  "use strict";

  const form = document.querySelector("form[data-auth]");
  if (!form) return;

  const signingUp = form.dataset.auth === "signup";
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const NAME = /^\p{L}[\p{L} .'-]{1,19}$/u; // 2 to 20 letters, like the first name on the trip form

  /* ---------- Field messages ---------- */

  function setError(id, text) {
    const input = $(id);
    const note = $(id + "-err");
    if (note) note.textContent = text;
    if (input) {
      if (text) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    return !text;
  }

  const clearErrors = () => form.querySelectorAll("input").forEach(input => setError(input.id, ""));

  /* ---------- Checks ---------- */

  function passwordLevel(password) {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
    return Math.max(1, score);
  }

  const LEVEL_TEXT = ["", "Weak", "Fair", "Good", "Strong"];

  function showStrength() {
    const level = passwordLevel($("password").value);
    $("meter").dataset.level = level;
    $("strength").textContent = level ? "Password strength: " + LEVEL_TEXT[level] : "";
  }

  function validate() {
    clearErrors();
    const email = $("email").value.trim().toLowerCase();
    const password = $("password").value;
    let ok = true;
    let first = null;
    const check = (id, text) => {
      if (!setError(id, text)) { ok = false; first = first || $(id); }
    };

    if (signingUp) check("name", NAME.test($("name").value.trim()) ? "" : "Use 2 to 20 letters for your first name.");
    check("email", EMAIL.test(email) ? "" : "Enter a valid email address.");

    if (signingUp) {
      const weak = password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password);
      check("password", weak ? "Use at least 8 characters with a letter and a number." : "");
      check("confirm", $("confirm").value === password ? "" : "The two passwords do not match.");
    } else {
      check("password", password ? "" : "Enter your password.");
    }

    if (first) first.focus();
    return ok;
  }

  /* ---------- Submit ---------- */

  function onSubmit(event) {
    event.preventDefault();
    $("msg").textContent = "";
    if (!validate()) return;

    const details = {
      email: $("email").value.trim().toLowerCase(),
      password: $("password").value,
      remember: $("remember").checked
    };
    if (signingUp) details.name = $("name").value.trim();

    run(async () => {
      await (signingUp ? auth.signUp(details) : auth.signIn(details));
      location.href = HOME_PAGE;
    });
  }

  /* ---------- Show or hide the password ---------- */

  function wireEyes() {
    document.querySelectorAll(".eye").forEach(button => {
      button.onclick = () => {
        const input = $(button.dataset.for);
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.textContent = show ? "Hide" : "Show";
        button.setAttribute("aria-pressed", String(show));
        button.setAttribute("aria-label", (show ? "Hide " : "Show ") + input.labels[0].textContent.toLowerCase());
      };
    });
  }

  /* ---------- Start ---------- */

  form.onsubmit = onSubmit;
  form.querySelectorAll("input").forEach(input => input.addEventListener("input", () => setError(input.id, "")));
  if (signingUp) $("password").addEventListener("input", showStrength);
  wireEyes();
  $(signingUp ? "name" : "email").focus();
})();
