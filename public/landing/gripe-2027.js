const form = document.querySelector(".lead-form");
const submit = form.querySelector("button");
const feedback = form.querySelector("[role=status]");
const phone = form.elements.phone;
const submitLabel = submit.textContent;
const whatsapp = document.querySelector('[data-wa="wa_rodape"]');

function showWhatsApp(message) {
  const link = document.createElement("a");
  link.href = whatsapp.href;
  link.className = "btn";
  link.textContent = "Abrir o WhatsApp";
  feedback.replaceChildren(message, document.createElement("br"), link);
}

phone.addEventListener("input", () => phone.setCustomValidity(""));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  if (!/^(55)?[1-9]\d{9,10}$/.test(phone.value.replace(/\D/g, ""))) {
    phone.setCustomValidity("Informe o número de WhatsApp com DDD.");
    phone.reportValidity();
    return;
  }
  submit.disabled = true;
  submit.textContent = "Enviando…";
  feedback.hidden = true;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
    });
    const result = await response.json();
    if (response.ok && result.status === "ok") {
      form.reset();
      form.replaceChildren(feedback);
      showWhatsApp("Cadastro realizado! Continue a conversa pelo WhatsApp.");
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "generate_lead" });
      window.location.assign(whatsapp.href);
    } else if (response.status === 429) {
      feedback.textContent = "Aguarde um minuto e tente novamente.";
    } else if (response.status === 400) {
      feedback.textContent =
        "Confira seu nome, WhatsApp e e-mail e tente novamente.";
    } else {
      throw new Error("Cadastro indisponível");
    }
  } catch {
    showWhatsApp("Não conseguimos confirmar o cadastro. Tente novamente ou fale com a equipe.");
  } finally {
    submit.disabled = false;
    submit.textContent = submitLabel;
    feedback.hidden = false;
    feedback.focus();
  }
});
