/**
 * common.js: loaded by every page.
 * Holds the API address, the saved booking, accounts (sign up / sign in),
 * small DOM helpers, the request helper, the pointer effects and the light snowfall.
 * Note: this file uses only plain ASCII characters, so it cannot be garbled by copy and paste.
 */
"use strict";

/* ---------- Configuration ---------- */

const API = "https://d9z5hjy2pa.execute-api.us-east-1.amazonaws.com"; // API Gateway Invoke URL, no slash at the end
const MAX_SEATS = 3;               // seats per auto (matches MAX in the Lambda)
const REQUEST_TIMEOUT_MS = 15000;  // give up on a slow request after 15 seconds
const STORE = "winterhacks-state"; // localStorage key for the booking
const USERS_KEY = "gph-users";     // localStorage key for the saved accounts
const SESSION_KEY = "gph-session"; // who is signed in (email)
const HOME_PAGE = "index.html";
const SIGNIN_PAGE = "signin.html";
const TILT_MAX_DEG = 6;            // how far a card leans towards the pointer
const COARSE_DECIMALS = 2;         // 2 decimals is about 1 km: the server never gets the exact spot

/* ---------- DOM helpers ---------- */

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), {textContent: text, className: cls || ""});
const day = d => String(d).split("-").reverse().join("/"); // 2026-12-19 -> 19/12/2026

/* ---------- Saved booking ---------- */
// The booking (trip, pickup, joined group) lives in this browser so every page can read it.

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

let state = loadState();

const save = () => {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage blocked: the app still works for this page */ }
};

/* ---------- Accounts ---------- */
// Accounts are kept in this browser only (no server yet). Passwords are never stored as plain text:
// each one is salted and hashed with PBKDF2. Real security needs a server, so treat this as a front end for one.

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value === null || value === undefined ? fallback : value;
  } catch {
    return fallback;
  }
}

const getUsers = () => {
  const users = readJSON(USERS_KEY, []);
  return Array.isArray(users) ? users : [];
};

const saveUsers = users => {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    throw new Error("This browser blocks saving data, so the account cannot be saved.");
  }
};

const sessionEmail = () => {
  try { return localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || ""; } catch { return ""; }
};

function currentUser() {
  const email = sessionEmail();
  return email ? getUsers().find(user => user.email === email) || null : null;
}

const toHex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");

async function hashPassword(password, salt) {
  if (!(window.crypto && crypto.subtle)) throw new Error("Sign in needs a secure page (https). Open the site over https.");
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    {name: "PBKDF2", salt: encoder.encode(salt), iterations: 120000, hash: "SHA-256"}, key, 256);
  return toHex(bits);
}

function startSession(email, remember) {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, email);
  } catch {
    throw new Error("This browser blocks saving data, so you cannot stay signed in.");
  }
}

const auth = {
  async signUp({name, email, password, remember}) {
    const users = getUsers();
    if (users.some(user => user.email === email)) throw new Error("An account with this email already exists. Please sign in.");
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPassword(password, salt);
    users.push({name, email, salt, hash, created: Date.now()});
    saveUsers(users);
    startSession(email, remember);
  },

  async signIn({email, password, remember}) {
    const user = getUsers().find(item => item.email === email);
    const hash = user ? await hashPassword(password, user.salt) : "";
    if (!user || hash !== user.hash) throw new Error("The email or password is not right.");
    startSession(email, remember);
  },

  signOut() {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch { /* nothing to clear */ }
    state = {}; // the booking belongs to the person who made it
    save();
    location.href = SIGNIN_PAGE;
  }
};

/* ---------- Page guards ---------- */
// data-needs-auth: signed-in people only. data-guest-only: for the sign in and sign up pages.
// data-needs-trip: needs a trip, so without one go back to the first page.

const pageBody = document.body;

if (pageBody.hasAttribute("data-needs-auth") && !currentUser()) location.replace(SIGNIN_PAGE);
else if (pageBody.hasAttribute("data-guest-only") && currentUser()) location.replace(HOME_PAGE);
else if (pageBody.hasAttribute("data-needs-trip") && !state.trip) location.replace(HOME_PAGE);

/** Shows the person's name and a Sign out button in the header. */
function mountUserBox() {
  const user = currentUser();
  const bar = document.querySelector(".bar");
  if (!user || !bar) return;

  const box = el("div", "", "userbox");
  const signOut = el("button", "Sign out", "light signout");
  signOut.type = "button";
  signOut.onclick = auth.signOut;
  box.append(el("span", user.name[0].toUpperCase(), "avatar"), el("span", user.name, "username"), signOut);
  bar.append(box);
}

mountUserBox();

/* ---------- Server calls ---------- */

/**
 * Talks to the Lambda through API Gateway.
 * GET when `body` is missing, POST with a JSON body otherwise.
 * Throws an Error whose message is safe to show to the person.
 */
async function api(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const options = {signal: controller.signal};
  if (body) {
    Object.assign(options, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(body)
    });
  }
  try {
    const response = await fetch(API + path, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The server took too long to answer. Try again.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

let busy = false;

/**
 * Runs an async task with every button disabled and a status message.
 * A second call while one is running is ignored, so a double tap cannot send twice.
 */
async function run(task) {
  if (busy) return;
  busy = true;
  const buttons = [...document.querySelectorAll("button")];
  const wasDisabled = buttons.map(b => b.disabled);
  buttons.forEach(b => { b.disabled = true; });
  document.body.setAttribute("aria-busy", "true");
  $("msg").className = "";
  $("msg").textContent = "Loading\u2026";
  try {
    await task();
    $("msg").textContent = "";
  } catch (error) {
    $("msg").textContent = error instanceof TypeError
      ? "Could not connect. Check your internet and try again."
      : error.message;
  } finally {
    buttons.forEach((b, i) => { b.disabled = wasDisabled[i]; });
    document.body.removeAttribute("aria-busy");
    busy = false;
  }
}

// Round a "lat,lng" text to about 1 km before it leaves the device.
const coarse = pick => pick
  ? pick.split(",").map(n => Number(n).toFixed(COARSE_DECIMALS)).join(",")
  : "";

const findGroups = () => api("/groups?" + new URLSearchParams({
  station: state.trip.station,
  date: state.trip.date,
  time: state.trip.time
}));

async function createGroup() {
  const group = await api("/groups", {...state.trip, ...(state.pick && {pickup: coarse(state.pick)})});
  state.groupId = group.id;
  state.fullGroup = null;
  save();
  location.href = "joined.html";
}

document.querySelectorAll("[data-new]").forEach(button => { button.onclick = () => run(createGroup); });
document.querySelectorAll("[data-back]").forEach(button => {
  button.onclick = () => {
    state.groupId = null;
    save();
    location.href = HOME_PAGE;
  };
});

/* ---------- Pointer effects: tilting glass cards and a moving background ---------- */

function startPointerEffects() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;

  const root = document.documentElement;
  let active = null;

  const reset = card => ["--rx", "--ry", "--mx", "--my"].forEach(name => card.style.removeProperty(name));

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    root.style.setProperty("--px", (event.clientX / innerWidth - .5).toFixed(3));
    root.style.setProperty("--py", (event.clientY / innerHeight - .5).toFixed(3));

    const card = event.target.closest ? event.target.closest(".card") : null;
    if (active && active !== card) { reset(active); active = null; }
    if (!card) return;

    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--ry", ((x - .5) * TILT_MAX_DEG).toFixed(2) + "deg");
    card.style.setProperty("--rx", ((.5 - y) * TILT_MAX_DEG).toFixed(2) + "deg");
    card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    active = card;
  }, {passive: true});

  document.addEventListener("pointerleave", () => { if (active) { reset(active); active = null; } });
}

startPointerEffects();

/* ---------- Light snowfall ---------- */

function startSnow() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = el("div", "", "snow");
  box.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 22; i++) {
    const flake = el("i");
    const size = 2 + Math.random() * 4;
    flake.style.cssText =
      `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${.4 + Math.random() * .5};` +
      `animation-duration:${9 + Math.random() * 10}s,${3 + Math.random() * 3}s;` +
      `animation-delay:-${Math.random() * 15}s,-${Math.random() * 5}s`;
    box.append(flake);
  }
  document.body.append(box);
}

startSnow();

/* ---------- App install and offline support ---------- */

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
}

// Show an "Install app" button in the header when the browser allows it (Chrome, Edge, Android).
let installEvent = null;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installEvent = event;
  const bar = document.querySelector(".bar");
  if (!bar || $("install")) return;
  const button = el("button", "Install app", "light install");
  button.id = "install";
  button.type = "button";
  button.onclick = async () => {
    button.hidden = true;
    installEvent.prompt();
    await installEvent.userChoice.catch(() => {});
    installEvent = null;
  };
  bar.insertBefore(button, bar.querySelector(".userbox, .authnav, .season"));
});

window.addEventListener("appinstalled", () => { const b = $("install"); if (b) b.hidden = true; });

// Tell the person when the connection drops or comes back.
function showConnection() {
  const note = $("msg");
  if (!note) return;
  if (!navigator.onLine) { note.className = ""; note.textContent = "You are offline. Reconnect to find or join a ride."; }
  else if (note.textContent.startsWith("You are offline")) note.textContent = "";
}
window.addEventListener("offline", showConnection);
window.addEventListener("online", showConnection);
