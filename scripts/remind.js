// Sends Sol's daily "time for Spanish" push notification to every subscribed device.
const webpush = require("web-push");
// Each device is stored as its own repo secret named PUSH_SUB_<DEVICE>. The app hands out the
// subscription as base64 JSON; plain JSON is accepted too.
const all = JSON.parse(process.env.ALL_SECRETS || "{}");
const parse = v => { v = String(v || "").trim(); try { return JSON.parse(v); } catch (e) {} try { return JSON.parse(Buffer.from(v, "base64").toString("utf8")); } catch (e) {} return null; };
let bad = 0;
const subs = Object.keys(all).filter(k => k.startsWith("PUSH_SUB_")).map(k => {
  const s = parse(all[k]);
  if (!s || !s.endpoint || !s.keys) { console.log("::error::" + k + " isn't a valid subscription code"); bad++; return null; }
  s._name = k; return s;
}).filter(Boolean);
webpush.setVapidDetails("mailto:sol-app@users.noreply.github.com", process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
const msgs = [
  ["¡Hola! Sol here ☀️", "Your Spanish lesson is waiting. Just 5 minutes keeps the streak alive."],
  ["¿Practicamos? 🔥", "Don't let your streak go cold. One quick lesson?"],
  ["Tus tarjetas te esperan", "You've got flashcards due. Ten minutes and your brain will thank you."],
  ["¡Vamos, campeón!", "Little and often beats a big cram. Open Sol for today's lesson."],
  ["¿Un cuento corto?", "Read a short story or play a podcast episode. Easy input still counts."],
  ["Sol misses you 🌞", "Your Spanish won't learn itself… ¡venga! Five minutes."],
  ["Hora del español ⏰", "Your daily goal is waiting. Keep the streak going!"],
  ["¡Ánimo!", "Every day you practise, Spanish gets a bit easier. Today's lesson is ready."]
];
const [title, body] = msgs[Math.floor(Math.random() * msgs.length)];
const payload = JSON.stringify({ title, body, url: "./spanish-app.html" });
let sent = 0;
Promise.all(subs.map(s => { const { _name, ...sub } = s; return webpush.sendNotification(sub, payload, { TTL: 6 * 3600 })
  .then(() => { sent++; console.log("sent", _name); })
  .catch(e => { bad++; console.log("::error::" + _name + " failed (" + e.statusCode + ")" + ([404, 410].includes(e.statusCode) ? ": subscription expired, turn reminders on again in the app and send the new code" : "")); }); }))
  .then(() => { console.log("done", sent, "of", subs.length); if (bad || !subs.length) process.exitCode = 1; });
