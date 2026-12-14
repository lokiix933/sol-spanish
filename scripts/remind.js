// Sends Sol's daily "time for Spanish" push notification to every subscribed device.
const webpush = require("web-push");
// Each device is stored as its own repo secret named PUSH_SUB_<DEVICE>.
const all = JSON.parse(process.env.ALL_SECRETS || "{}");
const subs = Object.keys(all).filter(k => k.startsWith("PUSH_SUB_")).map(k => { try { return JSON.parse(all[k]); } catch (e) { return null; } }).filter(Boolean);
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
Promise.all(subs.map(s => webpush.sendNotification(s, payload, { TTL: 6 * 3600 })
  .then(() => console.log("sent", s.endpoint.slice(0, 40)))
  .catch(e => console.log("failed", e.statusCode, s.endpoint.slice(0, 40)))))
  .then(() => console.log("done", subs.length));
