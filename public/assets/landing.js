/* SPARK landing page: menu, example videos, contact form, WhatsApp. Works without the 3D, which lives in landing-3d.js. */
/* טופס צור קשר: נשלח לשרת של SPARK (FORM_ENDPOINT). אם ממלאים WEB3FORMS_KEY,
   הפניות יגיעו במקום זה למייל דרך web3forms.com ולא ייכנסו למערכת. */
/* The system's server. When this page is served by the server itself (the NAS, or localhost)
   it calls it directly; anywhere else (Vercel) it calls the NAS's public address. */
const API_BASE = location.hostname === "localhost" || location.hostname.endsWith(".ts.net") ? "" : "https://spark.taildf6d08.ts.net";
const CONFIG = {
  WEB3FORMS_KEY: "",
  FORM_ENDPOINT: API_BASE + "/api/leads",
  EMAIL_SUBJECT: "פנייה חדשה מהאתר של SPARK",
  /* מספר הוואטסאפ של הסטודיו (ספרות בלבד, עם 972). הכפתורים מופיעים איתו גם כשהשרת לא זמין,
     והשרת מחליף אותו אם המספר המחובר השתנה. */
  WHATSAPP: "972792015879",
};

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
$("#year").textContent = new Date().getFullYear();

/* ---------- stop all motion (accessibility; remembered on this device) ---------- */
export const motion = { still: matchMedia("(prefers-reduced-motion: reduce)").matches };
try { const v = localStorage.getItem("spark.still"); if (v) motion.still = v === "1"; } catch (e) {}
const showStill = () => $$("[data-motion]").forEach((b) => { b.textContent = motion.still ? "הפעלת אנימציות" : "עצירת אנימציות"; b.setAttribute("aria-pressed", String(motion.still)); });
$$("[data-motion]").forEach((b) => b.addEventListener("click", () => {
  motion.still = !motion.still; showStill();
  try { localStorage.setItem("spark.still", motion.still ? "1" : "0"); } catch (e) {}
}));
showStill();

/* ---------- menu: a sheet on phones; the bar steps aside while reading down ---------- */
const nav = $("#nav"), menuBtn = $("#menuBtn");
const setMenu = (open) => { nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.setAttribute("aria-label", open ? "סגירת התפריט" : "פתיחת התפריט"); };
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", (e) => { if (!nav.contains(e.target) || e.target.closest("a")) setMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); } });
let lastY = 0;
addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - lastY) > 6) { nav.classList.toggle("off", y > lastY && y > 80); lastY = y; } }, { passive: true });

/* ---------- example videos: one plays at a time, with sound, and stops when it leaves the screen ---------- */
const clips = $$(".reel video");
const stop = (v) => { v.pause(); v.closest("figure").classList.remove("on"); };
export const stopClips = () => clips.forEach(stop);
clips.forEach((v) => v.nextElementSibling.addEventListener("click", () => {
  if (!v.paused) return stop(v);
  stopClips(); v.closest("figure").classList.add("on"); v.play().catch(() => stop(v));
}));
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting && !e.target.paused) stop(e.target); }));
clips.forEach((v) => seen.observe(v));
$$("[data-go]").forEach((b) => b.addEventListener("click", () => $(".reel").scrollBy({ left: b.dataset.go * 300, behavior: motion.still ? "auto" : "smooth" })));

/* ---------- contact form ---------- */
const form = $("#leadForm"), statusEl = $("#formStatus"), btn = $("#submitBtn");

function setErr(id, msg) {
  const input = $("#f-" + id), e = $("#e-" + id);
  if (e) e.textContent = msg || "";
  if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  return !msg;
}
/* an Israeli mobile has exactly 10 digits (05X-XXXXXXX): one missing digit used to pass, and the confirmation never arrived */
function phoneError(phone) {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return "כתבו מספר טלפון, כדי שנוכל לחזור אליכם.";
  const local = digits.startsWith("972") ? "0" + digits.slice(3) : digits;
  if (local.startsWith("05") ? local.length !== 10 : local.startsWith("0") ? local.length < 9 || local.length > 10 : digits.length < 10 || digits.length > 15)
    return "המספר לא נראה תקין. מספר נייד הוא 10 ספרות, למשל 050-1234567";
  return "";
}
function validate(d) {
  const ok = [
    setErr("name", d.name.length < 2 ? "כתבו שם, כדי שנדע איך לפנות אליכם." : ""),
    setErr("phone", phoneError(d.phone)),
  ];
  const firstBad = ["name", "phone"][ok.indexOf(false)];
  if (firstBad) $("#f-" + firstBad).focus();
  return ok.every(Boolean);
}
/* a server that never answers would leave the button on "שולח..." forever: give up after 15 seconds */
function fetchTimeout(url, opts, ms = 15000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  return fetch(url, { ...opts, signal: ac.signal }).finally(() => clearTimeout(t));
}
async function sendLead(d) {
  if (CONFIG.WEB3FORMS_KEY) {
    const r = await fetchTimeout("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: CONFIG.WEB3FORMS_KEY, subject: CONFIG.EMAIL_SUBJECT, from_name: "SPARK · אתר",
        "שם": d.name, "טלפון": d.phone, "סוג פרויקט": d.type, "הודעה": d.message || "-" }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.success !== false) return "web3forms";
    throw new Error("web3forms failed");
  }
  if (CONFIG.FORM_ENDPOINT) {
    const r = await fetchTimeout(CONFIG.FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d) });
    if (r.ok) return "endpoint";
    /* the server explains a refusal in Hebrew (too many requests, invalid phone): show it */
    const j = await r.json().catch(() => ({}));
    const err = new Error("endpoint failed"); err.userMsg = j.error; throw err;
  }
  console.warn("SPARK: contact form has no destination. Set CONFIG.WEB3FORMS_KEY or CONFIG.FORM_ENDPOINT.");
  const err = new Error("not configured"); err.userMsg = "הטופס עוד לא מחובר לתיבת הדואר. נסו שוב מאוחר יותר."; throw err;
}
/* a plan's button picks the project type and notes the plan in the message */
document.querySelectorAll("[data-plan-type]").forEach((a) => a.addEventListener("click", () => {
  /* after a lead was sent the form is hidden behind the thank-you: bring it back for the new plan */
  if (form.hidden) { $("#sent").hidden = true; form.hidden = false; }
  form.type.value = a.dataset.planType;
  if (!form.message.value.trim() || form.message.dataset.fromPlan) { form.message.value = a.dataset.planMsg; form.message.dataset.fromPlan = "1"; }
  setTimeout(() => $("#f-name").focus({ preventScroll: true }), 1000);
}));
form.message.addEventListener("input", () => delete form.message.dataset.fromPlan);
form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid") === "true") setErr(e.target.name, ""); });
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.textContent = "";
  if (form.hp_check.value) return;
  const fd = new FormData(form);
  const d = { name: (fd.get("name") || "").trim(), phone: (fd.get("phone") || "").trim(), type: fd.get("type") || "", message: (fd.get("message") || "").trim() };
  if (!validate(d)) return;
  btn.disabled = true; btn.textContent = "שולח...";
  try {
    const via = await sendLead(d);
    if (via === "endpoint" && CONFIG.FORM_ENDPOINT === API_BASE + "/api/leads") $("#sentNote").textContent = "הודעה מאיתנו כבר בדרך אליכם בוואטסאפ. אפשר לענות לה ישר שם ולספר קצת על העסק, וככה נכין את הדוגמה מהר יותר.";
    form.hidden = true; $("#sent").hidden = false; form.reset(); $("#sentTitle").focus();
  } catch (err) {
    statusEl.textContent = err.userMsg || "השליחה לא הצליחה. נסו שוב, או כתבו לנו ישירות בוואטסאפ.";
  } finally { btn.disabled = false; btn.textContent = "שלחו ונחזור אליכם בוואטסאפ"; }
});
$("#againBtn").addEventListener("click", () => { $("#sent").hidden = true; form.hidden = false; $("#f-name").focus(); });

/* ---------- WhatsApp: CONFIG.WHATSAPP right away, then the number the SPARK server is linked to ---------- */
function showWhatsApp(number) {
  $$("[data-wa]").forEach((a) => { a.href = `https://wa.me/${number}?text=${encodeURIComponent("היי SPARK, אשמח לשמוע פרטים על פרויקט")}`; });
}
showWhatsApp(CONFIG.WHATSAPP);
fetch(API_BASE + "/api/public/info").then((r) => (r.ok ? r.json() : null)).then((info) => { if (info && info.whatsapp) showWhatsApp(info.whatsapp); }).catch(() => {});
/* the round button would sit on the form's send button: hide it there (the 3D page does this itself) */
new IntersectionObserver((es) => { if (!document.body.classList.contains("fly")) document.body.classList.toggle("at-form", es[0].isIntersecting); }).observe($("#contact"));
