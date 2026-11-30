const squadFilters = document.querySelector(".squad-filters");
const squadGrid = document.querySelector(".squad-grid");
const emptyRosterMessage = document.querySelector("[data-roster-empty]");

if (squadFilters && squadGrid && emptyRosterMessage) {
  const filterButtons = Array.from(squadFilters.querySelectorAll("[data-filter]"));
  const playerCards = Array.from(squadGrid.querySelectorAll("[data-position]"));

  squadFilters.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest("[data-filter]");
    if (!button || !squadFilters.contains(button)) return;

    const filter = button.dataset.filter;
    let visiblePlayers = 0;

    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.setAttribute("aria-pressed", String(isActive));
      filterButton.classList.toggle("button-primary", isActive);
    });

    playerCards.forEach((playerCard) => {
      const isVisible = filter === "all" || playerCard.dataset.position === filter;
      if (playerCard.hidden === isVisible) {
        playerCard.hidden = !isVisible;
      }
      if (isVisible) visiblePlayers += 1;
    });

    emptyRosterMessage.hidden = visiblePlayers > 0;
  });
}
