const apps = {
  ai: { name: "Aether AI", type: "ai" },
  mail: { name: "Aether Mail", title: "Your personal inbox", copy: "Aether Mail will use your Aether OS account. Your in-system address will look like username.aether.mail." },
  video: { name: "Aether Video", title: "A place for everyone's videos", copy: "The video library and upload system will connect to the Aether OS backend." },
  files: { name: "My Files", title: "Your private workspace", copy: "Your files will be stored privately in your account when cloud storage is connected." }
};
const appWindow = document.querySelector("#app-window");
const windowName = document.querySelector("#window-name");
const windowContent = document.querySelector("#window-content");
let activeApp = null;

function openApp(id) {
  const app = apps[id];
  if (!app) return;
  activeApp = id;
  windowName.textContent = app.name;
  windowContent.replaceChildren();
  if (app.type === "ai") {
    const frame = document.createElement("iframe");
    frame.className = "ai-frame";
    frame.title = "Aether AI";
    frame.src = "https://aetherai32.netlify.app/";
    frame.allow = "clipboard-read; clipboard-write";
    windowContent.append(frame);
  } else {
    const wrapper = document.createElement("div");
    wrapper.className = "app-placeholder";
    const card = document.createElement("section");
    card.className = "placeholder-card";
    const heading = document.createElement("h2");
    heading.textContent = app.title;
    const paragraph = document.createElement("p");
    paragraph.textContent = app.copy;
    card.append(heading, paragraph);
    wrapper.append(card);
    windowContent.append(wrapper);
  }
  appWindow.hidden = false;
}
function closeApp() {
  appWindow.hidden = true;
  windowContent.replaceChildren();
  activeApp = null;
}
document.querySelectorAll("[data-app]").forEach(button => {
  button.addEventListener("click", () => openApp(button.dataset.app));
});
document.querySelector("#close-window").addEventListener("click", closeApp);
document.querySelector("#minimize-window").addEventListener("click", () => appWindow.hidden = true);
document.querySelector("#launcher").addEventListener("click", () => {
  appWindow.hidden ? openApp("ai") : closeApp();
});
function updateClock() {
  const now = new Date();
  const time = now.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
  document.querySelector("#clock").textContent = time;
  document.querySelector("#dock-time").textContent = time;
}
updateClock();
setInterval(updateClock, 30000);