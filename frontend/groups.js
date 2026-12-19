/**
 * groups.js: matching groups page.
 * Shows the groups near the leaving time, each with a Join button.
 * Relies on common.js: $, el, day, api, state, save, run, findGroups, MAX_SEATS.
 */
(() => {
  "use strict";

  const isFull = group => group.seats >= MAX_SEATS;

  // Join a group. If somebody took the last seat first, remember it and show "Group full".
  async function joinGroup(group) {
    try {
      await api(`/groups/${group.id}/join`, {
        name: state.trip.name,
        ...(state.pick && {pickup: coarse(state.pick)})
      });
      state.groupId = group.id;
      state.fullGroup = null;
    } catch (error) {
      if (error.message !== "Group full") throw error;
      state.groupId = null;
      state.fullGroup = group;
    }
    save();
    location.href = "joined.html";
  }

  function renderGroup(group) {
    const card = el("div", "", "card");
    const button = el("button", isFull(group) ? "Group full" : "Join");
    button.disabled = isFull(group);
    button.onclick = () => run(() => joinGroup(group));
    card.append(
      el("p", group.time, "time"),
      el("p", `${group.station}, ${day(group.date)}`),
      el("p", `Members: ${group.members.join(", ")}`),
      el("p", `${group.seats} of ${MAX_SEATS} seats filled`),
      button
    );
    return card;
  }

  async function showGroups() {
    const groups = await findGroups();
    if (!groups.length) return location.replace("nomatch.html");
    $("list").replaceChildren(...groups.map(renderGroup));
  }

  if (state.trip) run(showGroups);
})();