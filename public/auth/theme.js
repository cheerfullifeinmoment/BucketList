(function () {
  var root = document.documentElement;
  var theme = "system";
  var palette = "";

  try {
    var raw = localStorage.getItem("bucketlist:state");
    var state = raw ? JSON.parse(raw) : null;
    if (state && typeof state.theme === "string") theme = state.theme;
    if (state && typeof state.palette === "string") palette = state.palette;
  } catch (error) {
    // Storage can be unavailable or hold malformed JSON; keep the defaults.
  }

  if (["light", "dark", "system"].indexOf(theme) === -1) theme = "system";
  var dark = theme === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : theme === "dark";
  root.classList.toggle("dark", dark);
  if (["terracotta", "indigo", "plum", "pine"].indexOf(palette) !== -1) {
    root.dataset.palette = palette;
  }
})();
