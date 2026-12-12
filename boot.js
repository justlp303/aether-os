(() => {
  const screen = document.getElementById("aether-boot");
  const logoNode = document.getElementById("aether-boot-logo");
  const logNode = document.getElementById("aether-boot-log");
  const progress = document.getElementById("aether-boot-progress");
  const skip = document.getElementById("aether-boot-skip");
  if (!screen || !logoNode || !logNode || !progress) return;

  const logo = "       ___           ___           ___       ___           ___           ___           ___     \n     /\\__\\         /\\  \\         /\\__\\     /\\  \\         /\\  \\         /\\__\\         /\\  \\    \n    /:/ _/_       /::\\  \\       /:/  /    /::\\  \\       /::\\  \\       /::|  |       /::\\  \\   \n   /:/ /\\__\\     /:/\\:\\  \\     /:/  /    /:/\\:\\  \\     /:/\\:\\  \\     /:|:|  |      /:/\\:\\  \\  \n  /:/ /:/ _/_   /::\\~\\:\\  \\   /:/  /    /:/  \\:\\  \\   /:/  \\:\\  \\   /:/|:|__|__   /::\\~\\:\\  \\ \n /:/_/:/ /\\__\\ /:/\\:\\ \\:\\__\\ /:/__/    /:/__/ \\:\\__\\ /:/__/ \\:\\__\\ /:/ |::::\\__\\ /:/\\:\\ \\:\\__\\\n \\:/:/ /:/  / \\:\\~\\:\\ \\/__/ \\:\\  \\    \\:\\  \\  \\/__/ \\:\\  \\ /:/  / \\/__/~~/:/  / \\:\\~\\:\\ \\/__/\n  \\::/_/:/  /   \\:\\ \\:\\__\\    \\:\\  \\    \\:\\  \\        \\:\\  /:/  /        /:/  /   \\:\\ \\:\\__\\  \n   \\:/:/  /     \\:\\ \\/__/     \\:\\  \\    \\:\\  \\        \\:\\/:/  /        /:/  /     \\:\\ \\/__/  \n    \\::/  /       \\:\\__\\        \\:\\  \\    \\:\\__\\        \\::/  /        /:/  /       \\:\\__\\    \n     \\/__/         \\/__/         \\/__/     \\/__/         \\/__/         \\/__/         \\/__/    \n                                          ___           ___                                   \n                                         /\\  \\         /\\  \\                                  \n                                         \\:\\  \\       /::\\  \\                                 \n                                          \\:\\  \\     /:/\\:\\  \\                                \n                                          /::\\  \\   /:/  \\:\\  \\                               \n                                         /:/\\:\\__\\ /:/__/ \\:\\__\\                              \n                                        /:/  \\/__/ \\:\\  \\ /:/  /                              \n                                       /:/  /       \\:\\  /:/  /                               \n                                       \\/__/         \\:\\/:/  /                                \n                                                      \\::/  /                                 \n                                                       \\/__/                                  \n               ___           ___           ___           ___           ___           ___      \n              /\\  \\         /\\  \\         /\\__\\         /\\  \\         /\\  \\     \n             /::\\  \\       /::\\  \\        \\:\\  \\       /:/  /        /::\\  \\       /::\\  \\    \n            /:/\\:\\  \\     /:/\\:\\  \\        \\:\\  \\       /:/__/        /:/\\:\\  \\     /:/\\:\\  \\   \n           /::\\~\\:\\  \\   /::\\~\\:\\  \\       /::\\  \\   /::\\  \\ ___   /::\\~\\:\\  \\   /::\\~\\:\\  \\  \n          /:/\\:\\ \\:\\__\\ /:/\\:\\ \\:\\__\\     /:/\\:\\__\\ /:/\\:\\  /\\__\\ /:/\\:\\ \\:\\__\\ /:/\\:\\ \\:\\__\\ \n          \\/__\\:\\/:/  / \\:\\~\\:\\ \\/__/    /:/  \\/__/ \\/__\\:\\/:/  / \\:\\~\\:\\ \\/__/ \\/_|::\\/:/  / \n               \\::/  /   \\:\\ \\:\\__\\     /:/  /           \\::/  /   \\:\\ \\:\\__\\      |:|::/  /  \n               /:/  /     \\:\\ \\/__/     \\/__/            /:/  /     \\:\\ \\/__/      |:|\\/__/   \n              /:/  /       \\:\\__\\                       /:/  /       \\:\\__\\        |:|  |     \n              \\/__/         \\/__/                       \\/__/         \\/__/         \\|__|";
  const messages = [
    "INITIALIZING AETHER CORE",
    "CHECKING SYSTEM FILES .............. OK",
    "LOADING USER ENVIRONMENT ........... OK",
    "CONNECTING TO AETHER SERVICES ...... OK",
    "PREPARING APPLICATIONS ............. OK",
    "STARTING DESKTOP ENVIRONMENT ....... OK",
    "AETHER OS IS READY."
  ];
  let skipped = false;
  const finish = () => {
    if (skipped) return;
    skipped = true;
    progress.style.width = "100%";
    screen.classList.add("boot-finished");
    window.setTimeout(() => screen.remove(), 650);
  };
  skip.addEventListener("click", finish);

  logoNode.textContent = logo;
  const typeLine = (line) => new Promise(resolve => {
    let i = 0;
    const timer = window.setInterval(() => {
      if (skipped) { window.clearInterval(timer); resolve(); return; }
      logNode.textContent += line.charAt(i++);
      if (i >= line.length) {
        window.clearInterval(timer);
        logNode.textContent += "\\n";
        resolve();
      }
    }, line.length > 30 ? 7 : 22);
  });

  (async () => {
    await new Promise(resolve => window.setTimeout(resolve, 450));
    for (let i = 0; i < messages.length; i++) {
      if (skipped) return;
      await typeLine("> " + messages[i]);
      progress.style.width = Math.round(((i + 1) / messages.length) * 100) + "%";
      await new Promise(resolve => window.setTimeout(resolve, 160));
    }
    if (!skipped) {
      logNode.textContent += "\\n> WELCOME TO AETHER.\\n";
      await new Promise(resolve => window.setTimeout(resolve, 700));
      finish();
    }
  })();
})();