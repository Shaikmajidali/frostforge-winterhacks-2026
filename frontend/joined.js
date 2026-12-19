/**
 * joined.js: result page.
 * Shows "You joined" (or "Group full"), the live member list,
 * and the trip card with a countdown once all seats are filled.
 * Relies on common.js: $, el, day, state, save, run, findGroups, MAX_SEATS.
 */
(() => {
  "use strict";

  const JOINED = "You joined";
  const FULL = "Group full";
  const POLL_MS = 8000; // how often the member list refreshes

  let pollTimer = null;
  let countdownTimer = null;

  const findMine = async () => (await findGroups()).find(group => group.id === state.groupId);

  /* ---------- Timers ---------- */

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(refresh, POLL_MS);
  }

  function stopPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
  }

  const stopCountdown = () => clearInterval(countdownTimer);

  async function refresh() {
    if (document.hidden) return; // do not poll from a background tab
    try {
      const group = await findMine();
      if (group) render(JOINED, group);
    } catch { /* a missed refresh is fine, the next one will try again */ }
  }

  /* ---------- Summary ---------- */

  function describeTrip(group) {
    const hasOwnPickups = Object.keys(group.pickups || {}).length > 0;
    return `Leaving ${group.time} on ${day(group.date)} for ${group.station}. ` + (hasOwnPickups
      ? "The auto picks up each member at the pickup they chose."
      : `Meet at: ${group.meet}.`);
  }

  function describeMembers(group) {
    return `Members: ${group.members.join(", ")}. ${group.seats} of ${MAX_SEATS} seats filled. ` +
      (group.seats >= MAX_SEATS ? "Your group is full and ready to go." : "Waiting for more students.");
  }

  function render(title, group) {
    const joined = title === JOINED;
    $("title").textContent = title;
    $("info").textContent = describeTrip(group);
    $("people").textContent = joined
      ? describeMembers(group)
      : "This group is full. Go back to start to search again or create a new group.";

    const full = joined && group.seats >= MAX_SEATS; // the trip card appears when every seat is taken
    $("ridecard").classList.toggle("on", full);
    if (full) {
      renderTripCard(group);
      stopPolling(); // nothing more to wait for
    } else {
      stopCountdown();
      if (joined) startPolling();
    }
  }

  /* ---------- Trip card ---------- */

  const mapsPoint = point => "https://www.google.com/maps?q=" + encodeURIComponent(point);

  function buildStops(group, pickups, shared) {
    const rows = [];
    if (!shared.length || group.members.some(m => !pickups[m])) rows.push(["dot", "Hostel main gate"]);
    shared.forEach(m => rows.push(["dot", `${m}'s pickup area`, pickups[m]]));
    rows.push(["flag", `${group.station} station`]);

    return rows.map(([kind, label, point]) => {
      const item = el("li");
      item.append(el("i", "", kind), el("span", label));
      if (point) {
        const link = el("a", "View");
        link.href = mapsPoint(point);
        link.target = "_blank";
        link.rel = "noopener";
        item.append(link);
      }
      return item;
    });
  }

  function routeUrl(points, place) {
    return "https://www.google.com/maps/dir/?api=1" +
      (points.length ? "&origin=" + points[0] : "") +
      (points.length > 1 ? "&waypoints=" + encodeURIComponent(points.slice(1).join("|")) : "") +
      "&destination=" + encodeURIComponent(place);
  }

  function embedUrl(points, place) {
    return "https://maps.google.com/maps?output=embed" +
      (points.length ? "&saddr=" + points[0] + "&daddr=" : "&q=") + encodeURIComponent(place);
  }

  function buildAvatar(name) {
    const chip = el("div", "", "member");
    chip.append(el("b", name[0]), el("span", name));
    return chip;
  }

  // Message the rider sends to an auto driver on WhatsApp.
  function shareText(group, pickups) {
    const me = group.members.find(m => m.toLowerCase() === (state.trip.name || "").toLowerCase());
    const spot = m => mapsPoint(m === me && state.pick ? state.pick : pickups[m]);
    return [
      `Auto needed for ${group.members.length} students`,
      `To: ${group.station} railway station, Hyderabad`,
      `Leaving: ${$("where").textContent.replace("Leaving ", "")}`,
      ...group.members.map(m => `${m}: ` + (pickups[m] ? "pickup " + spot(m) : "Hostel main gate")),
      "Route: " + $("maplink").href
    ].join("\n");
  }

  function startCountdown(end) {
    const digits = document.querySelectorAll("#clock b");
    const draw = () => {
      const s = Math.max(0, Math.floor((end - new Date()) / 1000));
      [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60]
        .forEach((n, i) => { digits[i].textContent = String(n).padStart(2, "0"); });
      $("left").textContent = s ? "" : "It is time to go. Meet at the hostel main gate.";
    };
    stopCountdown();
    draw();
    countdownTimer = setInterval(draw, 1000);
  }

  function renderTripCard(group) {
    const end = new Date(`${group.date}T${group.time}`);
    const place = `${group.station} railway station, Hyderabad`;
    const pickups = group.pickups || {};
    const shared = group.members.filter(m => pickups[m]);
    const points = shared.map(m => pickups[m]);

    $("dest").textContent = `Trip to ${group.station} station`;
    $("where").textContent = "Leaving " + end.toLocaleString("en-IN",
      {weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit"});
    $("stops").replaceChildren(...buildStops(group, pickups, shared));
    $("avatars").replaceChildren(...group.members.map(buildAvatar));
    $("maplink").href = routeUrl(points, place);

    const src = embedUrl(points, place);
    if ($("mapframe").getAttribute("src") !== src) $("mapframe").src = src; // avoid reloading the map on every refresh

    $("share").onclick = () => window.open(
      "https://wa.me/?text=" + encodeURIComponent(shareText(group, pickups)), "_blank", "noopener");

    startCountdown(end);
  }

  /* ---------- Start ---------- */

  async function load() {
    if (state.groupId) {
      const group = await findMine();
      if (group) return render(JOINED, group);
      state.groupId = null; // the group is gone, for example its time has passed
      save();
    }
    if (state.fullGroup) return render(FULL, state.fullGroup);
    location.replace("index.html");
  }

  if (state.trip) run(load);
})();