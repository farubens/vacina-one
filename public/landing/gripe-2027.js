const form = document.querySelector(".lead-form");
const submit = form.querySelector("button");
const feedback = form.querySelector("[role=status]");
const phone = form.elements.phone;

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
      feedback.textContent =
        "Cadastro realizado! Você receberá as novidades da Campanha de Gripe 2027 da VacinaOne.";
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "generate_lead" });
    } else if (response.status === 429) {
      feedback.textContent = "Aguarde um minuto e tente novamente.";
    } else if (response.status === 400) {
      feedback.textContent =
        "Confira seu nome, WhatsApp e e-mail e tente novamente.";
    } else {
      throw new Error("Cadastro indisponível");
    }
  } catch {
    feedback.textContent =
      "Não conseguimos confirmar o cadastro. Tente novamente ou fale com a equipe pelo WhatsApp no rodapé.";
  } finally {
    submit.disabled = false;
    submit.textContent = "Cadastrar meu interesse";
    feedback.hidden = false;
    feedback.focus();
  }
});
