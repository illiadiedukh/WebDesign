const initializedWidgets = new WeakSet();
const initializedIds = new Set(
	Array.from(document.querySelectorAll("[id]"), (element) => element.id)
);
const idCounts = Array.from(document.querySelectorAll("[id]")).reduce((counts, element) => {
	counts.set(element.id, (counts.get(element.id) || 0) + 1);
	return counts;
}, new Map());
let widgetSequence = 0;

const sectorBaseClasses = [
	"border",
	"text-sm",
	"font-bold",
	"transition-all",
	"duration-150",
	"cursor-pointer",
	"bg-slate-800/80",
	"border-slate-700",
	"text-slate-200",
];

const sectorHighlightClasses = [
	"ring-4",
	"ring-[#0EFF02]",
	"scale-105",
	"z-10",
	"shadow-lg",
	"shadow-[#0EFF02]/40",
];

function initializeTicketWidget(root) {
	if (initializedWidgets.has(root)) return;

	const form = root.querySelector("[data-ticket-form]");
	const title = root.querySelector(".ticket-widget-title");
	const matchSelect = root.querySelector("[data-ticket-match]");
	const categorySelect = root.querySelector("[data-ticket-category]");
	const countInput = root.querySelector("[data-ticket-count]");
	const totalPrice = root.querySelector("[data-ticket-total]");
	const errorMessage = root.querySelector("[data-ticket-error]");
	const submitButton = root.querySelector("[data-ticket-submit]");
	const confirmDialog = root.querySelector("[data-ticket-dialog]");
	const confirmTitle = root.querySelector("[data-ticket-dialog-title]");
	const confirmText = root.querySelector("[data-ticket-confirm-text]");
	const confirmClose = root.querySelector("[data-ticket-dialog-close]");
	const sectorButtons = Array.from(root.querySelectorAll(".stadium-sector[data-sector]"));
	const labels = [
		[root.querySelector('label[for="matchSelect"]'), matchSelect],
		[root.querySelector('label[for="ticketCategory"]'), categorySelect],
		[root.querySelector('label[for="ticketCount"]'), countInput],
	];

	const requiredElements = [
		form,
		title,
		matchSelect,
		categorySelect,
		countInput,
		totalPrice,
		errorMessage,
		submitButton,
		confirmDialog,
		confirmTitle,
		confirmText,
		confirmClose,
		...labels.flat(),
	];

	if (requiredElements.some((element) => !element) || sectorButtons.length === 0) {
		console.error("Віджет квитків має неповну розмітку.", root);
		return;
	}

	initializedWidgets.add(root);
	widgetSequence += 1;
	const idPrefix = `ticket-widget-${widgetSequence}`;

	function assignUniqueId(element, suffix) {
		const currentId = element.id;
		if (currentId && (idCounts.get(currentId) || 0) === 1) {
			initializedIds.add(currentId);
			return currentId;
		}

		const baseId = `${idPrefix}-${suffix}`;
		let id = baseId;
		let duplicateIndex = 1;

		while (initializedIds.has(id) && document.getElementById(id) !== element) {
			id = `${baseId}-${duplicateIndex}`;
			duplicateIndex += 1;
		}

		element.id = id;
		initializedIds.add(id);
		return id;
	}

	const titleId = assignUniqueId(title, "title");
	assignUniqueId(root, "root");
	assignUniqueId(form, "form");
	assignUniqueId(matchSelect, "match");
	assignUniqueId(categorySelect, "category");
	assignUniqueId(countInput, "count");
	assignUniqueId(totalPrice, "total");
	const errorId = assignUniqueId(errorMessage, "error");
	assignUniqueId(submitButton, "submit");
	assignUniqueId(confirmDialog, "dialog");
	const confirmTitleId = assignUniqueId(confirmTitle, "dialog-title");
	assignUniqueId(confirmText, "confirmation");
	assignUniqueId(confirmClose, "dialog-close");

	root.setAttribute("aria-labelledby", titleId);
	confirmDialog.setAttribute("aria-labelledby", confirmTitleId);
	countInput.setAttribute("aria-describedby", errorId);
	labels.forEach(([label, control]) => {
		label.htmlFor = control.id;
	});

	const availability = new Map();
	const sectorButtonsById = new Map();
	let awaitingConfirmation = false;
	let lastValidationSignature = "";
	let returnFocusTarget = null;

	sectorButtons.forEach((button) => {
		const sectorId = button.dataset.sector;
		if (!availability.has(sectorId)) {
			availability.set(sectorId, {
				capacity: 40,
				free: sectorId === "ultras" ? 0 : 40,
			});
			sectorButtonsById.set(sectorId, button);
		} else {
			console.error(`Повторюється ідентифікатор сектора "${sectorId}".`, root);
			button.disabled = true;
		}

		button.dataset.baseAriaLabel =
			button.dataset.baseAriaLabel ||
			button.getAttribute("aria-label") ||
			button.textContent.trim();
		button.classList.add("stadium-sector", ...sectorBaseClasses);
		button.type = "button";
	});

	function getSelectedSector() {
		return availability.get(categorySelect.value);
	}

	function getSelectedCategoryOption() {
		return categorySelect.options[categorySelect.selectedIndex] || null;
	}

	function getSectorPrice() {
		const option = getSelectedCategoryOption();
		return option ? Number(option.dataset.price) : Number.NaN;
	}

	function getBookingState() {
		const count = parseInt(countInput.value, 10);
		const sector = getSelectedSector();
		const availableSeats = sector ? sector.free : 0;
		const categoryOption = getSelectedCategoryOption();
		const price = getSectorPrice();
		const isWholeNumber =
			countInput.value.trim() !== "" &&
			Number.isInteger(Number(countInput.value));
		const isCountInvalid =
			Number.isNaN(count) ||
			count < 1 ||
			count > 10 ||
			count > availableSeats ||
			!isWholeNumber ||
			!countInput.validity.valid;
		const isSelectionInvalid =
			!sector ||
			!matchSelect.value ||
			!matchSelect.validity.valid ||
			!categorySelect.value ||
			!categorySelect.validity.valid ||
			!categoryOption ||
			categoryOption.disabled;
		const isPriceInvalid = !Number.isFinite(price) || price < 0;

		return {
			count,
			sector,
			availableSeats,
			price,
			isCountInvalid,
			isSelectionInvalid,
			isPriceInvalid,
			isValid: !isCountInvalid && !isSelectionInvalid && !isPriceInvalid,
		};
	}

	function applyOccupancyClasses(button, state) {
		button.classList.remove(
			"bg-slate-800/80",
			"border-slate-700",
			"text-slate-200",
			"bg-amber-500/30",
			"border-amber-500/60",
			"text-amber-300",
			"bg-red-900/50",
			"border-red-500/60",
			"text-red-400",
			"sector-state-free",
			"sector-state-low",
			"sector-state-full",
			"opacity-60",
			"pointer-events-none"
		);

		const baseLabel = button.dataset.baseAriaLabel;
		let statusElement = button.querySelector(".sector-status");

		if (button.dataset.sector === "ultras") {
			statusElement?.remove();
			button.classList.add("sector-state-full");
			button.disabled = true;
			button.setAttribute("aria-label", `${baseLabel} — місць немає`);
			return;
		}

		if (!statusElement) {
			statusElement = document.createElement("span");
			statusElement.className = "sector-status";
			statusElement.classList.add("text-white");
			statusElement.style.color = "#FFFFFF";
			button.append(statusElement);
		}

		if (state.free === 0) {
			button.classList.add("sector-state-full");
			button.disabled = true;
			statusElement.textContent = "";
			button.setAttribute("aria-label", `${baseLabel} — місць немає`);
		} else if (state.free / state.capacity <= 0.25) {
			button.classList.add("sector-state-low");
			button.disabled = false;
			statusElement.textContent = `${state.free} місць`;
			button.setAttribute("aria-label", `${baseLabel} — мало вільних місць`);
		} else {
			button.classList.add("sector-state-free");
			button.disabled = false;
			statusElement.textContent = `${state.free} місць`;
			button.setAttribute("aria-label", `${baseLabel} — ${state.free} вільних місць`);
		}
	}

	function updateSectorColors() {
		sectorButtonsById.forEach((button, sectorId) => {
			const state = availability.get(sectorId);
			applyOccupancyClasses(button, state);
		});

		Array.from(categorySelect.options).forEach((option) => {
			const state = availability.get(option.value);
			if (state) option.disabled = state.free === 0;
		});

		const selectedOption = getSelectedCategoryOption();
		if (selectedOption?.disabled) {
			const availableOption = Array.from(categorySelect.options).find(
				(option) => !option.disabled
			);
			if (availableOption) {
				categorySelect.value = availableOption.value;
				highlightSelectedSector();
			}
		}
	}

	function highlightSelectedSector() {
		sectorButtonsById.forEach((button, sectorId) => {
			sectorHighlightClasses.forEach((className) => {
				button.classList.remove(className);
			});

			const isSelected = sectorId === categorySelect.value;
			if (isSelected) {
				sectorHighlightClasses.forEach((className) => {
					button.classList.add(className);
				});
			}
			button.setAttribute("aria-pressed", String(isSelected));
		});
	}

	function validateAndCalculate() {
		const booking = getBookingState();
		const validationSignature = [
			booking.count,
			booking.availableSeats,
			booking.price,
			matchSelect.validity.valid,
			categorySelect.validity.valid,
			awaitingConfirmation,
			booking.isValid,
		].join("|");

		if (validationSignature === lastValidationSignature) return;
		lastValidationSignature = validationSignature;

		if (!booking.isValid) {
			errorMessage.classList.remove("hidden");
			if (booking.isCountInvalid) {
				const rawCount = countInput.value.trim();
				errorMessage.textContent =
					rawCount === ""
						? "Вкажіть кількість квитків від 1 до 10."
						: !Number.isInteger(Number(rawCount))
							? "Вкажіть ціле число квитків."
							: "Вкажіть кількість квитків від 1 до 10, не більшу за залишок у секторі.";
			} else if (booking.isPriceInvalid) {
				errorMessage.textContent = "Не вдалося визначити ціну вибраного сектора.";
			} else {
				errorMessage.textContent = "Виберіть доступний матч і сектор.";
			}
			totalPrice.textContent = "—";
			countInput.toggleAttribute("aria-invalid", booking.isCountInvalid);
			categorySelect.toggleAttribute("aria-invalid", booking.isSelectionInvalid);
			matchSelect.toggleAttribute("aria-invalid", !matchSelect.validity.valid);
			submitButton.disabled = true;
			submitButton.classList.add("cursor-not-allowed");
			return;
		}

		errorMessage.classList.add("hidden");
		countInput.removeAttribute("aria-invalid");
		categorySelect.removeAttribute("aria-invalid");
		matchSelect.removeAttribute("aria-invalid");
		totalPrice.textContent = `${booking.price * booking.count} грн`;
		submitButton.disabled = awaitingConfirmation;
		submitButton.classList.toggle("cursor-not-allowed", awaitingConfirmation);
	}

	function syncFromCategory() {
		highlightSelectedSector();
		validateAndCalculate();
	}

	sectorButtonsById.forEach((button, sectorId) => {
		button.addEventListener("click", () => {
			const state = availability.get(sectorId);
			if (!state || state.free === 0) return;

			categorySelect.value = sectorId;
			categorySelect.dispatchEvent(new Event("change", { bubbles: true }));
		});
	});

	categorySelect.addEventListener("change", syncFromCategory);
	matchSelect.addEventListener("change", validateAndCalculate);
	countInput.addEventListener("input", validateAndCalculate);
	countInput.addEventListener("change", validateAndCalculate);

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		if (awaitingConfirmation) return;

		const booking = getBookingState();
		if (!booking.isValid) {
			validateAndCalculate();
			return;
		}

		const selectedMatch = matchSelect.selectedOptions[0];
		const selectedCategory = getSelectedCategoryOption();
		if (!selectedMatch || !selectedCategory) {
			validateAndCalculate();
			return;
		}

		const total = booking.price * booking.count;
		const ticketNoun =
			booking.count === 1
				? "квиток"
				: booking.count >= 2 && booking.count <= 4
					? "квитки"
					: "квитків";
		booking.sector.free -= booking.count;
		awaitingConfirmation = true;
		returnFocusTarget = submitButton;
		updateSectorColors();
		highlightSelectedSector();
		validateAndCalculate();

		confirmText.textContent =
			`Ви забронювали ${booking.count} ${ticketNoun} на матч ` +
			`«${selectedMatch.textContent.trim()}» у секторі ` +
			`«${selectedCategory.textContent.trim()}». Сума: ${total} грн.`;

		if (typeof confirmDialog.showModal === "function") {
			confirmDialog.showModal();
			confirmTitle?.focus();
		} else {
			confirmDialog.setAttribute("open", "");
		}
	});

	function closeConfirmation() {
		if (confirmDialog.open && typeof confirmDialog.close === "function") {
			confirmDialog.close();
			return;
		}

		confirmDialog.removeAttribute("open");
		awaitingConfirmation = false;
		validateAndCalculate();
		returnFocusTarget?.focus();
	}

	confirmClose.addEventListener("click", closeConfirmation);
	confirmDialog.addEventListener("close", () => {
		awaitingConfirmation = false;
		validateAndCalculate();
		returnFocusTarget?.focus();
	});
	confirmDialog.addEventListener("cancel", () => {
		awaitingConfirmation = false;
		validateAndCalculate();
		returnFocusTarget?.focus();
	});

	updateSectorColors();
	syncFromCategory();
}

document.querySelectorAll("[data-ticket-widget]").forEach(initializeTicketWidget);
