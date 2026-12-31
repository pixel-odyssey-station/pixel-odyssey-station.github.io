/* Connects Odyssey Station to its backend. Every page loads this file. */

/* ===== Paste your backend address between the quotes ===== */
window.STATION_URL = "https://odyssey-station.glideofiron.workers.dev";

/* Counts who is on the website. Sends a random ID and the page's title, nothing else. */
(() => {
  const url = (window.STATION_URL = window.STATION_URL.trim().replace(
    /\/+$/,
    "",
  ));
  if (!url) return;
  if (!url.startsWith("https://"))
    return console.error("station.js: the address must start with https://");
  let id;
  try {
    id = localStorage.getItem("station-visitor");
  } catch (e) {}
  if (!id) {
    id = crypto.randomUUID();
    try {
      localStorage.setItem("station-visitor", id);
    } catch (e) {}
  }
  let last = 0;
  const ping = () => {
    if (document.hidden || Date.now() - last < 110000) return;
    last = Date.now();
    fetch(url + "/ping", {
      method: "POST",
      body: JSON.stringify({ id, page: document.title }),
    }).catch(() => {});
  };
  ping();
  setInterval(ping, 120000);
  document.addEventListener("visibilitychange", ping);
})();
