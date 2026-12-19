/**
 * index.js: first page. The booking form, the date list and the pickup location.
 * Relies on common.js: $, el, state, save, run, findGroups.
 * Note: this file uses only plain ASCII characters, so it cannot be garbled by copy and paste.
 */
(() => {
  "use strict";

  const DAYS_AHEAD = 25;         // today plus the next 25 days (matches the Lambda)
  const NEAREST_LIMIT_KM = 40;   // farther than this from every station: use the hostel main gate
  const HYDERABAD = {lat: [16.8, 18.1], lng: [77.9, 79.3]}; // same box the Lambda accepts
  const GATE_NOTE = "Your group meets at the hostel main gate.";
  const FIELDS = ["name", "station", "date", "time"];
  const PIN = "\uD83D\uDCCD"; // the round pin emoji

  // Approximate station positions, used only to find the nearest one.
  const STATION_SPOTS = {
    Secunderabad: [17.4337, 78.5013], Kacheguda: [17.3896, 78.4985], Nampally: [17.3907, 78.4695],
    Begumpet: [17.4443, 78.4660], Lingampalli: [17.4930, 78.3180], "Hitec City": [17.4435, 78.3770],
    Malkajgiri: [17.4510, 78.5260], Sanathnagar: [17.4570, 78.4440], "Moula Ali": [17.4620, 78.5580],
    Cherlapalli: [17.4710, 78.5870], Falaknuma: [17.3317, 78.4684], Vidyanagar: [17.4040, 78.5130]
  };

  const pad = n => String(n).padStart(2, "0");
  const toRad = deg => deg * Math.PI / 180;
  const inBounds = (lat, lng) =>
    lat >= HYDERABAD.lat[0] && lat <= HYDERABAD.lat[1] && lng >= HYDERABAD.lng[0] && lng <= HYDERABAD.lng[1];

  /* ---------- Date list ---------- */

  const toISODate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  function buildDateOptions() {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i <= DAYS_AHEAD; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const weekday = d.toLocaleDateString("en-IN", {weekday: "short"});
      const dayMonth = d.toLocaleDateString("en-IN", {day: "numeric", month: "short"});
      const option = el("option", `${i ? weekday : "Today"}, ${dayMonth}`);
      option.value = toISODate(d);
      fragment.append(option);
    }
    $("date").append(fragment);
  }

  function restoreSavedTrip() {
    const trip = state.trip;
    if (!trip || !trip.date) return;
    if (trip.date < $("date").options[1].value) return; // the saved date has already passed
    FIELDS.forEach(key => { if (trip[key]) $(key).value = trip[key]; });
  }

  /* ---------- Pickup location ---------- */
  // The exact spot stays in this browser. The server keeps only an area about 1 km wide.

  // Haversine distance in km between two [lat, lng] points.
  function distanceKm([lat1, lng1], [lat2, lng2]) {
    const a = Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  }

  function nearestStation(here) {
    return Object.entries(STATION_SPOTS)
      .map(([name, position]) => ({name, km: distanceKm(here, position)}))
      .sort((a, b) => a.km - b.km)[0];
  }

  function showPick(lat, lng) {
    const bbox = [lng - .004, lat - .003, lng + .004, lat + .003].join(",");
    $("pickframe").src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
    $("pickname").textContent = "My current location";
    $("pickmap").classList.add("on");
    $("clearloc").hidden = false;
    $("locate").textContent = `${PIN} Update location`;
  }

  // Go back to the hostel main gate and tell the person why.
  function useGate(note = GATE_NOTE) {
    state.pick = "";
    save();
    $("pickname").textContent = "Hostel main gate";
    $("locnote").textContent = note;
    $("pickmap").classList.remove("on");
    $("clearloc").hidden = true;
    $("locate").textContent = `${PIN} Use my location`;
  }

  function onPosition({coords}) {
    const {latitude: lat, longitude: lng} = coords;
    const {name, km} = nearestStation([lat, lng]);
    if (km > NEAREST_LIMIT_KM || !inBounds(lat, lng)) {
      return useGate(`You seem far from these stations. ${GATE_NOTE}`);
    }
    $("station").value = name;
    state.pick = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    save();
    showPick(lat, lng);
    $("locnote").textContent =
      `Nearest station: ${name}, about ${km.toFixed(1)} km away. Your group sees only an approximate area.`;
  }

  function onPositionError(error) {
    useGate(error.code === 1
      ? "Location is blocked. Allow Location for this site in your browser settings and try again."
      : "Could not get your location. Try again or use the hostel main gate.");
  }

  function locate() {
    if (!navigator.geolocation) return useGate(`This browser can't share a location. ${GATE_NOTE}`);
    $("locnote").textContent = "Finding your location. Allow it when your browser asks.";
    navigator.geolocation.getCurrentPosition(onPosition, onPositionError, {enableHighAccuracy: true, timeout: 15000});
  }

  function restoreSavedPick() {
    if (!state.pick) return;
    const [lat, lng] = state.pick.split(",").map(Number);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return useGate();
    showPick(lat, lng);
    $("locnote").textContent = "Pickup set to your live location. Your group sees only an approximate area.";
  }

  /* ---------- Form ---------- */

  const showMessage = text => { $("msg").textContent = text; };
  const readTrip = () => Object.fromEntries(FIELDS.map(key => [key, $(key).value.trim()]));

  function onSubmit(event) {
    event.preventDefault();
    showMessage("");

    const trip = readTrip();
    if (Object.values(trip).some(value => !value)) return showMessage("Please fill in every field.");
    if (new Date(`${trip.date}T${trip.time}`) < new Date()) return showMessage("That date or time has passed.");

    state.trip = trip;
    state.groupId = null;
    state.fullGroup = null;
    save();

    run(async () => {
      const groups = await findGroups();
      location.href = groups.length ? "groups.html" : "nomatch.html";
    });
  }

  /* ---------- Start ---------- */

  // Greet the signed-in person and fill in their name when the trip has none yet.
  function greetUser() {
    const user = currentUser();
    if (!user) return;
    $("greet").textContent = `Hi ${user.name}, where are you headed?`;
    if (!$("name").value) $("name").value = user.name;
  }

  buildDateOptions();
  restoreSavedTrip();
  restoreSavedPick();
  greetUser();

  $("locate").onclick = locate;
  $("clearloc").onclick = () => useGate();
  $("trip").onsubmit = onSubmit;
})();