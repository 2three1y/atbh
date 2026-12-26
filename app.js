// Handsome Evaluation Intake. Client-side only. Storage: localStorage.
const CONFIG = {
  ACCESS_CODE: "2three1y", // Reviewer access code. Light client-side gate, not real security.
  STORAGE_KEY: "atbh.submissions.v1",
  MIN_CASE_LENGTH: 20,
};

const $ = (sel) => document.querySelector(sel);
const STATUS_LABEL = { pending: "Awaiting verdict", accepted: "Accepted", denied: "Denied" };

function load() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save(list) {
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(list));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function showView(name) {
  const isApply = name === "apply";
  $("#view-apply").hidden = !isApply;
  $("#view-review").hidden = isApply;
  $("#nav-apply").setAttribute("aria-pressed", String(isApply));
  $("#nav-review").setAttribute("aria-pressed", String(!isApply));
  const heading = isApply ? "#apply-heading" : "#review-heading";
  $(heading).setAttribute("tabindex", "-1");
  $(heading).focus();
}

// Field-level errors. Each error is a role=alert paragraph linked via aria-describedby.
function setError(id, message) {
  const el = $(`#${id}-error`);
  const input = $(`#${id}`);
  if (!el || !input) return;
  if (message) {
    el.textContent = message;
    el.hidden = false;
    input.setAttribute("aria-invalid", "true");
  } else {
    el.textContent = "";
    el.hidden = true;
    input.removeAttribute("aria-invalid");
  }
}

function isHttpsUrl(text) {
  try {
    const u = new URL(text);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

function validate(form) {
  const handle = form.handle.value.trim();
  const brief = form.brief.value.trim();
  const photo = form.photo.value.trim();

  setError("f-handle", handle ? "" : "Enter a call sign or handle. The reviewer needs something to shout.");
  setError("f-brief", !brief
    ? "Make the case. The reviewer is waiting."
    : brief.length < CONFIG.MIN_CASE_LENGTH
      ? `Persuade us a little more. ${CONFIG.MIN_CASE_LENGTH - brief.length} more character(s) needed.`
      : "");
  // Photo is optional, but if it looks like a link it must be a secure one.
  const looksLikeLink = /^[a-z]+:\/\//i.test(photo) || /^www\./i.test(photo);
  setError("f-photo", photo && looksLikeLink && !isHttpsUrl(photo) ? "Links must start with https://. Fix it and resubmit." : "");

  const bad = ["f-handle", "f-brief", "f-photo"].map((id) => $(`#${id}`)).find((el) => el.getAttribute("aria-invalid") === "true");
  if (bad) bad.focus();
  return !bad;
}

$("#f-rating").addEventListener("input", (e) => {
  $("#f-rating-value").textContent = `${e.target.value} out of 10`;
});

$("#f-brief").addEventListener("input", (e) => {
  const n = e.target.value.trim().length;
  $("#f-brief-count").textContent = `${n} character(s) so far.`;
});

$("#apply-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (!validate(form)) {
    $("#form-status").textContent = "Not yet. Fix the highlighted fields and resubmit.";
    return;
  }
  const entry = {
    id: uid(),
    handle: form.handle.value.trim(),
    beacon: form.beacon.value.trim(),
    brief: form.brief.value.trim(),
    move: form.move.value.trim(),
    rating: Number(form.rating.value),
    photo: form.photo.value.trim(),
    status: "pending",
    submittedAt: new Date().toISOString(),
  };
  save([...load(), entry]);
  form.reset();
  $("#f-rating-value").textContent = "5 out of 10";
  $("#f-brief-count").textContent = "0 character(s) so far.";
  $("#form-status").textContent = "";
  $("#confirm").hidden = false;
  $("#confirm h3").focus();
});

$("#btn-export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(load(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "atbh-submissions.json";
  a.click();
  URL.revokeObjectURL(url);
  $("#data-status").textContent = "Export started. Check your downloads.";
});

$("#file-import").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const incoming = JSON.parse(await file.text());
    if (!Array.isArray(incoming)) throw new Error("not a list");
    const existing = load();
    const ids = new Set(existing.map((x) => x.id));
    const fresh = incoming.filter((x) => x && x.id && !ids.has(x.id));
    save([...existing, ...fresh]);
    $("#data-status").textContent = `Imported ${fresh.length} new file(s).`;
  } catch {
    $("#data-status").textContent = "That file did not import. Use a file made by Export.";
  }
  e.target.value = "";
});

let unlocked = false;

$("#unlock-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#f-code");
  if (input.value === CONFIG.ACCESS_CODE) {
    unlocked = true;
    input.value = "";
    $("#unlock-error").hidden = true;
    input.removeAttribute("aria-invalid");
    $("#lock-panel").hidden = true;
    $("#cockpit").hidden = false;
    render();
    $("#review-heading").focus();
  } else {
    $("#unlock-error").hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }
});

$("#btn-lock").addEventListener("click", () => {
  unlocked = false;
  $("#cockpit").hidden = true;
  $("#lock-panel").hidden = false;
  $("#f-code").focus();
});

$("#filter-status").addEventListener("change", render);

function setStatus(id, status) {
  save(load().map((x) => (x.id === id ? { ...x, status } : x)));
  const handle = load().find((x) => x.id === id)?.handle || "Candidate";
  render();
  $("#count").textContent = `${handle} ${status === "accepted" ? "accepted" : "denied"}. ${$("#count").textContent}`;
  const btn = document.querySelector(`#list [data-id="${id}"][data-action="${status === "accepted" ? "accept" : "deny"}"]`);
  if (btn) btn.focus();
}

function render() {
  if (!unlocked) return;
  const filter = $("#filter-status").value;
  const all = load();
  const items = all.filter((x) => filter === "all" || x.status === filter);
  $("#count").textContent = `Showing ${items.length} of ${all.length} candidate(s).`;
  const list = $("#list");
  list.replaceChildren();
  if (items.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Nothing here yet. The gallery is suspiciously empty.";
    list.append(li);
    return;
  }
  for (const s of items) {
    const li = document.createElement("li");
    li.className = "submission";
    const h = document.createElement("h3");
    h.textContent = s.handle + " ";
    const badge = document.createElement("span");
    badge.className = `badge badge-${s.status}`;
    badge.textContent = STATUS_LABEL[s.status] || s.status;
    h.append(badge);
    li.append(h);

    const dl = document.createElement("dl");
    const rows = [
      ["The case", s.brief],
      ["Radiance index", `${s.rating} out of 10`],
      ["Verification beacon", s.beacon || "Withheld"],
      ["Signature move", s.move || "Not provided"],
      ["Visual evidence", s.photo || "Not provided"],
      ["Submitted", new Date(s.submittedAt).toLocaleString()],
    ];
    for (const [k, v] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      dl.append(dt, dd);
    }
    li.append(dl);

    const actions = document.createElement("div");
    actions.className = "actions";
    const accept = document.createElement("button");
    accept.type = "button";
    accept.className = "btn btn-accept";
    accept.dataset.id = s.id;
    accept.dataset.action = "accept";
    accept.textContent = `Accept ${s.handle}`;
    accept.setAttribute("aria-pressed", String(s.status === "accepted"));
    accept.addEventListener("click", () => setStatus(s.id, "accepted"));
    const deny = document.createElement("button");
    deny.type = "button";
    deny.className = "btn btn-deny";
    deny.dataset.id = s.id;
    deny.dataset.action = "deny";
    deny.textContent = `Deny ${s.handle}`;
    deny.setAttribute("aria-pressed", String(s.status === "denied"));
    deny.addEventListener("click", () => setStatus(s.id, "denied"));
    actions.append(accept, deny);
    li.append(actions);
    list.append(li);
  }
}

$("#nav-apply").addEventListener("click", () => showView("apply"));
$("#nav-review").addEventListener("click", () => showView("review"));
