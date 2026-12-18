(() => {
  "use strict";
  if (window.self !== window.top) return;
  const $ = sel => document.querySelector(sel);
  const form = $("form"), submit = $("#submit"), again = $("#again");
  const ticket = $("#ticket"), person = $("#person"), result = $("#result");
  const storage = "tin_handover_v1";
  // A private organizer invitation is never part of a request URL or a public build.
  const invitation = location.hash.slice(1);
  history.replaceState(null, "", location.pathname);
  let auth;
  try {
    if (/^[0-9a-f]{64}$/.test(invitation)) localStorage.setItem(storage, invitation);
    auth = localStorage.getItem(storage);
  } catch {
    $("#locked").textContent = "Permite salvarea pe acest dispozitiv și redeschide invitația.";
    return;
  }
  if (!auth) return;
  form.hidden = false;
  $("#locked").hidden = true;
  let verified = null, busy = false, confirmAfter = 0;
  const date = value => new Date(value).toLocaleDateString("ro-RO", {day:"numeric",month:"long",year:"numeric"});
  function say(text, tone = "") {
    result.dataset.tone = tone;
    result.textContent = text;
  }
  function reset(clear) {
    verified = null;
    ticket.readOnly = person.readOnly = false;
    submit.hidden = false;
    submit.textContent = "Verifică premiul";
    again.hidden = true;
    if (clear) form.reset();
    say("");
  }
  window.addEventListener("pageshow", event => { if (event.persisted) reset(true); });
  again.onclick = () => {
    reset(!verified);
    ticket.focus();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || submit.hidden || (verified && performance.now() < confirmAfter)) return;
    const params = verified || {p_ticket: Number(ticket.value.replace(" ", "")), p_number: Number(person.value)};
    if (!params.p_number || params.p_ticket < 10000000) {
      say("Verifică ambele numere.", "bad");
      return;
    }
    const confirming = !!verified;
    busy = true;
    submit.disabled = true;
    ticket.readOnly = person.readOnly = true;
    again.hidden = true;
    say("Se verifică în registru…");
    try {
      const r = await window.TIN_PRIZES.rpc("handover", {p_auth:auth, ...params, p_confirm:confirming});
      if (r.status === "denied") {
        localStorage.removeItem(storage);
        form.hidden = true;
        $("#locked").hidden = false;
        $("#locked").textContent = "Acces indisponibil. Redeschide invitația privată.";
        return;
      }
      if (!confirming && r.status === "ready") {
        verified = params;
        confirmAfter = performance.now() + 650; // A double tap on Verify must never hand out the prize.
        say("Premiul nu a fost ridicat. Verifică satul pe telefonul copilului, apoi confirmă predarea.");
        submit.textContent = "Confirmă predarea";
        again.textContent = "Corectează numerele";
        again.hidden = false;
        return;
      }
      if (confirming && r.status === "delivered") {
        say("Predare înregistrată. Poți da premiul participantului nr. " + params.p_number + ".", "good");
      } else if (r.status === "claimed") {
        say("Premiu deja ridicat" + (r.date ? " pe " + date(r.date) : "") + ". Nu îl preda din nou.", "bad");
      } else if (r.status === "duplicate") {
        say("Participantul nr. " + params.p_number + " a primit deja un premiu. Nu îl preda din nou.", "bad");
      } else if (r.status === "unknown" || r.status === "invalid") {
        reset(false);
        say("Număr negăsit. Verifică cifrele de pe telefon și din listă.", "bad");
        return;
      } else throw Error();
      verified = null;
      submit.hidden = true;
      again.textContent = "Altă verificare";
      again.hidden = false;
      again.focus();
    } catch {
      reset(false);
      say("Nu avem confirmarea registrului. Verifică din nou înainte de a da premiul.", "bad");
    } finally {
      submit.disabled = false;
      busy = false;
    }
  };
})();
