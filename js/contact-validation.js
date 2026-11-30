const fieldDefinitions = [
	{
		id: "userName",
		aliases: ["username"],
		errorIds: ["nameError"],
		message: "Введіть ім’я (не менше 2 символів)"
	},
	{
		id: "userEmail",
		aliases: ["email"],
		errorIds: ["emailError"],
		message: "Введіть коректну електронну адресу"
	},
	{
		id: "userPhone",
		aliases: ["phone"],
		errorIds: ["phoneError"],
		message: "Вкажіть повний номер телефону у форматі +380XXXXXXXXX"
	},
	{
		id: "userMessage",
		aliases: ["message"],
		errorIds: ["messageError"],
		message: "Повідомлення має містити щонайменше 10 символів"
	},
	{
		id: "privacyConsent",
		aliases: ["agreement"],
		errorIds: ["privacyConsentError"],
		message: "Необхідно дати згоду"
	}
];

function isUsernameValid(value) {
	return /^[\p{L}\s'’ʼ-]{2,50}$/u.test(value.trim());
}

function isEmailValid(value) {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isPhoneValid(value) {
	return /^\+380\d{9}$/.test(value.trim());
}

function phoneCaretPosition(value, digitCount) {
	let digitsSeen = 0;
	let position = value.startsWith("+") ? 1 : 0;

	while (position < value.length && digitsSeen < digitCount) {
		if (/\d/.test(value[position])) {
			digitsSeen += 1;
		}
		position += 1;
	}

	return position;
}

function normalizePhoneInput(
	control,
	selectionStart = control.selectionStart ?? control.value.length,
	selectionEnd = control.selectionEnd ?? selectionStart,
	forceSelectionUpdate = false
) {
	const value = control.value;
	const prefix = value.trimStart().startsWith("+") ? "+" : "";
	const digits = value.replace(/\D/g, "");
	const nationalNumber = !prefix && digits.startsWith("0");
	const normalized = nationalNumber
		? `+38${digits.slice(0, 10)}`
		: `${prefix}${digits.slice(0, 12)}`;
	const digitsBeforeStart = value.slice(0, selectionStart).replace(/\D/g, "").length;
	const digitsBeforeEnd = value.slice(0, selectionEnd).replace(/\D/g, "").length;
	const prefixDigits = nationalNumber ? 2 : 0;

	if (value === normalized && !forceSelectionUpdate) {
		return;
	}

	control.value = normalized;
	control.setSelectionRange(
		phoneCaretPosition(normalized, digitsBeforeStart ? digitsBeforeStart + prefixDigits : 0),
		phoneCaretPosition(normalized, digitsBeforeEnd ? digitsBeforeEnd + prefixDigits : 0)
	);
}

function isMessageValid(value) {
	const length = Array.from(value.trim()).length;
	return length >= 10 && length <= 500;
}

function isAgreementValid(control) {
	return control.checked;
}

const fieldValidators = {
	userName: (control) => isUsernameValid(control.value),
	userEmail: (control) => isEmailValid(control.value),
	userPhone: (control) => isPhoneValid(control.value),
	userMessage: (control) => isMessageValid(control.value),
	privacyConsent: (control) => isAgreementValid(control)
};
const validationStateCache = new WeakMap();

function findControl(form, definition) {
	return [definition.id, ...definition.aliases]
		.map((id) => form.elements.namedItem(id))
		.find(Boolean);
}

function findError(form, definition) {
	return definition.errorIds
		.map((id) => form.querySelector(`[id="${id}"]`))
		.find(Boolean);
}

function validateField(control, definition, error) {
	const isValid = fieldValidators[definition.id](control);
	if (validationStateCache.get(control) === isValid) {
		return isValid;
	}
	validationStateCache.set(control, isValid);
	const field = control.closest(".contact-field, .form-field, .contact-consent, .form-consent");

	control.classList.toggle("border-red-500", !isValid);
	control.classList.toggle("border-green-500", isValid);
	control.setAttribute("aria-invalid", String(!isValid));
	field.classList.toggle("is-invalid", !isValid);
	field.classList.toggle("is-valid", isValid);
	error.textContent = isValid ? "" : definition.message;
	error.classList.toggle("hidden", isValid);
	error.classList.toggle("block", !isValid);

	return isValid;
}

// Attach validation to the current and legacy feedback form IDs.
document.querySelectorAll("#feedbackForm, .contact-form").forEach((form) => {
	const fields = fieldDefinitions.map((definition) => {
		const control = findControl(form, definition);
		const error = findError(form, definition);

		if (!control || !error) {
			return null;
		}

		return { control, definition, error };
	}).filter(Boolean);
	if (!fields.length) return;
	const successDialog = document.getElementById("successDialog");
	const closeDialogButton = document.getElementById("successDialogClose");
	const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
	const submissionStatus = document.createElement("p");
	let returnFocusTarget;
	let isSubmitting = false;

	submissionStatus.className = "form-submit-error text-red-500 text-sm";
	submissionStatus.setAttribute("role", "alert");
	submissionStatus.setAttribute("aria-live", "assertive");
	submissionStatus.hidden = true;
	if (submitButton) {
		submitButton.insertAdjacentElement("afterend", submissionStatus);
	}

	if (successDialog && closeDialogButton) {
		closeDialogButton.addEventListener("click", () => {
			if (typeof successDialog.close === "function") {
				successDialog.close();
			} else {
				successDialog.removeAttribute("open");
			}
		});

		successDialog.addEventListener("close", () => {
			returnFocusTarget?.focus();
		});
	}

	fields.forEach(({ control, definition, error }) => {
		const validateAfterInteraction = () => {
			control.dataset.touched = "true";
			validateField(control, definition, error);
		};

		if (definition.id === "userPhone") {
			control.maxLength = 13;
			control.addEventListener("input", () => {
				normalizePhoneInput(control);
				validateAfterInteraction();
			});
		} else {
			control.addEventListener("input", validateAfterInteraction);
		}
		control.addEventListener("change", validateAfterInteraction);
		control.addEventListener("blur", () => {
			validateAfterInteraction();
		});
	});

	form.addEventListener("submit", (event) => {
		let firstInvalidField;

		fields.forEach(({ control, definition, error }) => {
			control.dataset.touched = "true";
			if (!validateField(control, definition, error) && !firstInvalidField) {
				firstInvalidField = control;
			}
		});

		if (firstInvalidField) {
			event.preventDefault();
			firstInvalidField.focus();
			return;
		}

		event.preventDefault();
		if (isSubmitting) {
			return;
		}

		isSubmitting = true;
		submissionStatus.hidden = true;
		submissionStatus.textContent = "";
		returnFocusTarget = event.submitter ?? submitButton;

		const originalButtonNodes = submitButton
			? Array.from(submitButton.childNodes, (node) => node.cloneNode(true))
			: [];
		if (submitButton) {
			submitButton.disabled = true;
			submitButton.setAttribute("aria-busy", "true");
			submitButton.replaceChildren(document.createTextNode("Надсилання… "));
			const spinner = document.createElement("i");
			spinner.className = "fas fa-spinner fa-spin";
			spinner.setAttribute("aria-hidden", "true");
			submitButton.append(spinner);
		}

		(async () => {
			try {
				let response;
				try {
					response = await fetch(form.action, {
						method: "POST",
						headers: {
							"Accept": "application/json"
						},
						body: new FormData(form)
					});
				} catch {
					submissionStatus.textContent = "Не вдалося з’єднатися з Formspree. Перевірте підключення до інтернету та спробуйте ще раз.";
					submissionStatus.hidden = false;
					return;
				}

				if (!response.ok) {
					let errorMessage = "Formspree не прийняв повідомлення. Перевірте поля та спробуйте ще раз.";
					try {
						const result = await response.json();
						const validationMessages = Array.isArray(result.errors)
							? result.errors
								.map((error) => error.message)
								.filter((message) => typeof message === "string")
							: [];
						if (validationMessages.length) {
							errorMessage = validationMessages.join(" ");
						}
					} catch {
						// Keep the generic message when Formspree doesn't return JSON.
					}
					submissionStatus.textContent = errorMessage;
					submissionStatus.hidden = false;
					return;
				}

				form.reset();
				fields.forEach(({ control, error }) => {
					control.classList.remove("border-red-500", "border-green-500");
					control.removeAttribute("aria-invalid");
					control.removeAttribute("data-touched");
					control.closest(".contact-field, .form-field, .contact-consent, .form-consent")
						?.classList.remove("is-invalid", "is-valid");
					error.textContent = "";
					error.classList.add("hidden");
					error.classList.remove("block");
				});

				if (successDialog && closeDialogButton && typeof successDialog.showModal === "function") {
					successDialog.showModal();
					successDialog.querySelector("h2")?.focus();
				}
			} catch (error) {
				console.error("Contact form submission failed:", error);
				submissionStatus.textContent = "Не вдалося надіслати повідомлення. Спробуйте ще раз пізніше.";
				submissionStatus.hidden = false;
			} finally {
				isSubmitting = false;
				if (submitButton) {
					submitButton.disabled = false;
					submitButton.removeAttribute("aria-busy");
					submitButton.replaceChildren(
						...originalButtonNodes.map((node) => node.cloneNode(true))
					);
				}
			}
		})();
	});
});
