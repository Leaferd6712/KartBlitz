import "./style.css";
import { team, entry, pitSide } from "./pits.ts";
import { pack } from "./trial.ts";
import { minimap } from "./map.ts";
import { audio } from "./audio.ts";
import { join } from "./online.ts";
import { circuit, tracks } from "./track.ts";
import { car, idle, dt, step } from "./sim.ts";
import { view } from "./view.ts";
const canvas = document.querySelector("canvas")!;
const ui = document.querySelector("main")!;
document.querySelector("#revision")!.textContent =
  import.meta.env.VITE_REVISION?.slice(0, 8) || "LOCAL";
const keys = new Set<string>();

window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => keys.clear();
import { Race, rank, standard, award, type Mode } from "./race.ts";
import { compounds, zoneAt, type Car } from "./sim.ts";
import { mint } from "./model.ts";
const saveKey = "kartblitz3d-v1";
const data = {
  races: 0,
  brakes: 0,
  energy: 0,
  driver: crypto
    .getRandomValues(new Uint32Array(1))[0]
    .toString(36)
    .slice(-6)
    .padStart(6, "0")
    .toUpperCase(),
  adaptive: true,
  scale: 100,
  track: 0,
  quality: 0,
  paint: { ...mint },
  coins: 0,
  power: 0,
  grid: 4,
  laps: 1,
  weather: 0,
  difficulty: 1,
  tyre: 1,
  wing: 0,
  volume: 60,
  keys: ["KeyW", "KeyS", "KeyA", "KeyD", "KeyX", "KeyC", "KeyP"],
  ...JSON.parse(localStorage.getItem(saveKey) || "{}"),
};
data.paint = { ...mint, ...data.paint };
function save() {
  localStorage.setItem(saveKey, JSON.stringify(data));
}
save();
function menu() {
  const t = circuit(data.track),
    game = view(canvas, t, data.quality, data.paint, !!data.blur);
  let race: Race | null = null,
    paused = false,
    stamp = 0,
    acc = 0,
    diagnostics = false,
    frames = 0,
    fps = 0,
    fpsTime = 0;
  let online: ReturnType<typeof join> | undefined;
  let sound: ReturnType<typeof audio> | undefined;
  const map = minimap(t);
  let factor = data.scale / 100,
    lowFrames = 0;
  game.setScale(factor);
  let lastPos: Car[] = [];
  const endpoint = () =>
    data.server ||
    import.meta.env.VITE_ROOM_URL ||
    (location.protocol === "https:" ? "" : "ws://127.0.0.1:8789");
  let actions = "",
    submission = "";
  function records(submit = false) {
    const out = document.querySelector<HTMLElement>("#remote")!;
    if (!endpoint()) {
      out.textContent = "Set a room server in Online to access shared records.";
      return;
    }
    out.textContent = "Connecting…";
    const socket = new WebSocket(new URL("/records/v1", endpoint()));
    let received = false;
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          track: t.id,
          weather: data.weather,
          tyre: data.tyre,
          wing: data.wing,
          driver: data.driver,
          actions: submit ? submission : undefined,
        }),
      );
    socket.onmessage = (e) => {
      try {
        const entries = JSON.parse(e.data);
        out.textContent =
          entries
            .map(
              (o: { driver: string; ticks: number }, i: number) =>
                i + 1 + "  " + o.driver + "  " + time(o.ticks),
            )
            .join(" | ") || "No shared laps yet.";
        received = true;
      } catch {
        out.textContent = "Invalid response";
      }
    };
    socket.onclose = () => {
      if (!received)
        out.textContent =
          "No verified result. Check room service and lap validity.";
    };
  }
  const showcase = car();
  showcase.s = 22;
  const ghost = car(23);
  const boardKey = () =>
    "kb3d:times:1:" +
    t.id +
    ":" +
    data.weather +
    ":" +
    data.tyre +
    ":" +
    data.wing;
  const board = (): number[] =>
    JSON.parse(localStorage.getItem(boardKey()) || "[]");
  const medal = (ticks: number) =>
    !ticks
      ? "—"
      : (t.length * 60) / ticks > 35
        ? "Gold"
        : (t.length * 60) / ticks > 27
          ? "Silver"
          : "Bronze";
  const trialKey = () =>
    "kb3d:ghost:1:" +
    t.id +
    ":" +
    data.weather +
    ":" +
    data.tyre +
    ":" +
    data.wing;
  const time = (ticks: number) =>
    ticks
      ? Math.floor(ticks / 3600) +
        ":" +
        ((ticks % 3600) / 60).toFixed(3).padStart(6, "0")
      : "—";
  const btn = (
    label: string,
    action: () => void,
    parent: Element = ui.querySelector("article")!,
  ) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  };
  function panel(title: string, html = "") {
    ui.className = "panel";
    ui.scrollTop = 0;
    ui.innerHTML =
      "<article><small>KB / 3D  &nbsp; · &nbsp; " +
      data.coins +
      " coins</small><h2>" +
      title +
      "</h2>" +
      html +
      "</article>";
  }
  function select(
    label: string,
    k: string,
    values: (string | number)[],
    offset = 0,
  ) {
    const l = document.createElement("label"),
      s = document.createElement("select");
    l.textContent = label;
    values.forEach((v, i) => s.add(new Option(String(v), String(i + offset))));
    s.value = String(data[k]);
    s.onchange = () => {
      data[k] = Number(s.value);
      save();
      if (["track", "quality"].includes(k)) location.reload();
    };
    l.append(s);
    ui.querySelector("article")!.append(l);
  }
  function stage(parent: Element) {
    const container = document.createElement("div");
    container.className = "stage";
    container.innerHTML =
      "<small>Your race machine</small><b>Drag to explore your kart</b>";
    container.append(canvas);
    parent.append(container);
    canvas.setAttribute("aria-label", "Drag to rotate your Formula car");
  }
  function home() {
    ui.className = "paddock";
    ui.scrollTop = 0;
    ui.innerHTML = `<div class="deck">
    <article class="identity">
     <header><small>● &nbsp;The paddock</small><b class="coins">Coins ${data.coins}</b><b class="saved">Saved here</b></header>
     <h1>KART<span>BLITZ</span></h1>
     <small>Small karts. Big racing.</small><div class="checks"></div>
    </article>
    <article class="choices"><small>Buckle up. Boost on.</small>
    <h2>Let’s race!</h2><p>Chase a personal best or take on the grid.<br>Your next race starts here.</p>
    <div class="modes"></div><div class="guide"><small>On the grid</small>New to the grid? <button class="help">Try the driving guide.</button> Keyboard or touch. Hold X to boost.</div>
    <details><summary>More options</summary></details>
    </article></div>`;
    const left = ui.querySelector(".identity")!,
      modes = ui.querySelector(".modes")!;
    stage(left);
    select("Circuit", "track", tracks);
    const subtitle = document.createElement("div");
    subtitle.className = "circuit";
    subtitle.textContent =
      tracks[t.id] + " · " + (t.length / 1000).toFixed(2) + " km";
    left.append(subtitle);
    const row = document.createElement("div");
    row.className = "rivals";
    left.append(row);
    btn("Shootout", () => start("Shootout"), row);
    btn("Split screen", () => start("Split screen"), row);
    btn("Online", lobby, row);
    const icons = [
      "M5 21V4l6-1 8 2v11l-8-2-6 1M6 9l5-1 8 2M11 3v11m4-10v11",
      "M9 2h6M12 2v3M18 7l2-2M12 9v5l3 1M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
      "M5 21V3l7 1 8-1v12l-8 1-7-1M5 8l7 1 8-1M12 4v12",
      "M21 4l-5 5-3-3 5-5a7 7 0 0 0-9 8l-7 8a3 3 0 0 0 4 4l8-8a7 7 0 0 0 7-9Z",
      "M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 8 6 7M18 5h4q0 8-6 7M12 14v6M7 21h10",
      "M9 3h6l1 3 3 1 2 5-2 4-3 1-1 4H9l-1-4-3-1-2-4 2-5 3-1ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    ];
    function mode(label: string, action: () => void) {
      const i = modes.childElementCount;
      const button = btn(label, action, modes);
      button.setAttribute("aria-label", label);
      button.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
        icons[i] +
        '"/></svg><span>' +
        label +
        "</span>";
    }
    mode("Quick race", () => start("Quick race"));
    mode("Time trial", () => start("Time trial"));
    mode("Custom race", custom);
    mode("Garage", () => garage());
    mode("Leaderboard", boards);
    mode("Settings", settings);
    ui.querySelector<HTMLButtonElement>(".help")!.onclick = guide;
    btn("Driving guide", guide, ui.querySelector("details")!);
    btn("Lap records", boards, ui.querySelector("details")!);
  }
  function boards() {
    panel(
      "Leaderboard",
      "<p>" + tracks[t.id] + " · " + compounds[data.tyre] + "</p>",
    );
    btn("Shared records", () => {
      panel("Verified laps", '<p id="remote"></p>');
      records();
      btn("Back", home);
    });
    btn("Lap records", () => {
      panel(
        "Local time trials",
        "<p>" +
          tracks[t.id] +
          " · " +
          ["Clear", "Rain", "Changing"][data.weather] +
          " · " +
          compounds[data.tyre] +
          "</p>" +
          (board()
            .map(
              (v, i) =>
                "<p>" +
                (i + 1) +
                " &nbsp; " +
                time(v) +
                " · " +
                medal(v) +
                "</p>",
            )
            .join("") || "<p>Set a valid lap to record a time.</p>"),
      );
      btn("Back", home);
    });
    btn("Back", home);
  }
  function lobby() {
    panel(
      "Online lobby",
      '<p>Choose the same circuit as your host. Up to 12 human drivers.</p><label>Room<input id="room" maxlength="16" value="sprint"></label><label>Server<input id="server" type="url"></label><p id="error"></p>',
    );
    const server = document.querySelector<HTMLInputElement>("#server")!;
    server.value = endpoint();
    btn("Join room", () => {
      const name = document.querySelector<HTMLInputElement>("#room")!.value;
      try {
        if (
          !/^[a-zA-Z0-9_-]{1,16}$/.test(name) ||
          !/^wss?:\/\//.test(server.value)
        )
          throw Error();
        online = join(t, name, server.value, () => input());
        data.server = server.value;
        save();
        start("Online");
      } catch {
        document.querySelector("#error")!.textContent =
          "Use a room name and a valid WebSocket server address.";
      }
    });
    btn("Back", home);
  }
  function custom() {
    if (t.id >= 6 && data.races < t.id - 5) {
      panel(
        "Circuit progression",
        "<p>Finish " +
          (t.id - 5 - data.races) +
          " more race(s) to unlock custom events here. Practice and quick races are always available.</p>",
      );
      btn("Quick race", () => start("Quick race"));
      btn("Back", home);
      return;
    }
    panel("Race weekend");
    select(
      "Grid",
      "grid",
      Array.from({ length: 19 }, (_, i) => 4 + i),
      4,
    );
    select(
      "Laps",
      "laps",
      Array.from({ length: 10 }, (_, i) => i + 1),
      1,
    );
    select("Drivers", "difficulty", ["Rookie", "Club", "Pro"]);
    select("Conditions", "weather", ["Clear", "Rain", "Changing"]);
    select("Tyres", "tyre", compounds);
    select("Downforce", "wing", ["Low", "Balanced", "High"], -1);
    btn("Start race", () => start("Custom race")).className = "primary";
    btn("Back", home);
  }
  function guide() {
    panel(
      "Driving guide",
      "<p>Follow the road and brake before bends. Keep inside the white lines for valid timed laps. Use Boost on straights and DRS when the zone lights up. Press the pit key (default P, comma for player two) before the marked entry. The crew guides you into your team box. Click each of the four tyre buttons to fit weather-appropriate tyres. Press the pit key again before entry to cancel.</p><p>R restarts · Esc pauses · F3 shows performance. Change driving keys in Settings.</p><p>Preview news · New 3D circuits, dynamic weather and racing rivals. Progress is saved on this device only.</p>",
    );
    btn("Back", home);
  }
  function garage(upgrades = false) {
    panel("Garage");
    ui.className = "panel garage";
    const card = ui.querySelector("article")!;
    const tabs = document.createElement("div");
    tabs.className = "tabs";
    card.append(tabs);
    btn("Upgrades", () => garage(true), tabs).className = upgrades
      ? "active"
      : "";
    btn("Paints", () => garage(false), tabs).className = !upgrades
      ? "active"
      : "";
    stage(card);
    if (!upgrades) {
      const paints = document.createElement("div");
      paints.className = "paints";
      card.append(paints);
      for (const k of ["body", "accent", "helmet", "rims", "wing"] as const) {
        const l = document.createElement("label"),
          el = document.createElement("input");
        el.type = "color";
        el.value = data.paint[k];
        l.textContent = k;
        el.oninput = () => {
          data.paint[k] = el.value;
          if (game.models[0]) {
            game.models[0][k].color.set(el.value);
          }
          save();
        };
        l.append(el);
        const block = document.createElement("div");
        block.append(l);
        for (const color of [
          "#ffffff",
          "#17dcc4",
          "#50acff",
          "#ffca41",
          "#ff405f",
          "#bc73ef",
          "#141928",
        ]) {
          const swatch = btn(
            "",
            () => {
              el.value = color;
              el.dispatchEvent(new Event("input"));
            },
            block,
          );
          swatch.style.background = color;
          swatch.setAttribute("aria-label", k + " " + color);
        }
        paints.append(block);
      }
      const number = document.createElement("input");
      number.type = "number";
      number.min = "1";
      number.max = "99";
      number.value = data.paint.number;
      const l = document.createElement("label");
      l.textContent = "Number";
      l.append(number);
      ui.querySelector("article")!.append(l);
      number.onchange = () => {
        data.paint.number = Math.max(
          1,
          Math.min(99, Math.round(+number.value)),
        );
        save();
      };
      for (const f of ["Gloss", "Matte", "Metallic"])
        btn(f, () => {
          data.paint.finish = f;
          sessionStorage.setItem("kbReturn", "garage");
          save();
          location.reload();
        }).className = f === data.paint.finish ? "primary" : "";
      for (const pattern of ["Twin", "Flare", "Clean"])
        btn(pattern, () => {
          data.paint.stripe = pattern;
          sessionStorage.setItem("kbReturn", "garage");
          save();
          location.reload();
        }).className = pattern === data.paint.stripe ? "primary" : "";
    } else {
      for (const k of ["brakes", "energy"]) {
        const amount = (data[k] + 1) * 100;
        btn(k + " · " + (data[k] === 3 ? "Max" : amount + " CR"), () => {
          if (data.coins >= amount && data[k] < 3) {
            data.coins -= amount;
            data[k]++;
            save();
            garage(true);
          }
        }).disabled = data.coins < amount || data[k] === 3;
      }
      const cost = 150 * (1 + data.power);
      btn(
        data.power === 4 ? "Power · Max" : "Upgrade engine · " + cost + " CR",
        () => {
          if (data.coins >= cost && data.power < 4) {
            data.coins -= cost;
            data.power++;
            save();
            garage(true);
          }
        },
      ).disabled = data.power === 4 || data.coins < cost;
    }
    btn("Save & return", () => location.reload());
  }
  const labels = ["Gas", "Brake", "Left", "Right", "Boost", "DRS", "Pit"];
  function settings() {
    panel("Settings");
    select(
      "Volume",
      "volume",
      Array.from({ length: 101 }, (_, i) => i + "%"),
    );
    select("Graphics", "quality", [
      "Low · 720p cap",
      "Medium · Native",
      "High · FX",
    ]);
    const renderScale = document.createElement("input");
    renderScale.type = "range";
    renderScale.min = "50";
    renderScale.max = "100";
    renderScale.step = "5";
    renderScale.value = data.scale;
    const l = document.createElement("label"),
      caption = document.createElement("span");
    caption.textContent = "Scale " + data.scale + "%";
    renderScale.oninput = () => {
      factor = Number(renderScale.value) / 100;
      data.scale = Number(renderScale.value);
      caption.textContent = "Scale " + data.scale + "%";
      game.setScale(factor);
      save();
    };
    l.append(caption, renderScale);
    ui.querySelector("article")!.append(l);
    btn("Adaptive scale " + (data.adaptive ? "on" : "off"), () => {
      data.adaptive = !data.adaptive;
      save();
      settings();
    });
    btn("High · motion blur " + (data.blur ? "on" : "off"), () => {
      data.blur = !data.blur;
      save();
      location.reload();
    });
    select("Conditions", "weather", ["Clear", "Rain", "Changing"]);
    select("Tyres", "tyre", compounds);
    labels.forEach((name, i) => {
      const b = btn(name + " · " + data.keys[i].replace("Key", ""), () => {
        b.textContent = "Press a key";
        document.onkeydown = (e) => {
          e.preventDefault();
          document.onkeydown = null;
          if (
            !["KeyR", "Escape", "F3"].includes(e.code) &&
            !data.keys.includes(e.code)
          )
            data.keys[i] = e.code;
          save();
          settings();
        };
      });
    });
    btn("Back", () => {
      document.onkeydown = null;
      home();
    });
  }
  const wheels = [0, 0];
  function service(c: ReturnType<typeof car>, i = 0) {
    let box = ui.querySelector<HTMLDivElement>("#stop" + i);
    if (!c.inLane && c.pit !== -1) {
      box?.remove();
      wheels[i] = 0;
      return;
    }
    if (!box) {
      box = document.createElement("div");
      box.id = "stop" + i;
      box.className = "stop";
      box.append(document.createElement("b"));
      for (const [n, name] of [
        "Front left",
        "Front right",
        "Rear left",
        "Rear right",
      ].entries()) {
        const b = btn(
          name,
          () => {
            if (!paused) {
              wheels[i] |= 1 << n;
              b.disabled = true;
            }
          },
          box,
        );
      }
      ui.append(box);
    }
    const remaining = Math.ceil((c.lap + 1) * t.length + entry - c.s);
    const message =
      c.pit > 0
        ? c.changed === 15
          ? "Fitting tyres"
          : "Change all four tyres"
        : c.inLane
          ? c.pit === 0
            ? "Pit exit"
            : "Entering pits"
          : "Pit entry " +
            (pitSide(t) > 0 ? "left" : "right") +
            " · " +
            (remaining < -3
              ? Math.ceil(t.length + remaining)
              : Math.max(0, remaining)) +
            " m";
    box.firstElementChild!.textContent =
      (race?.players === 2 ? "P" + (i + 1) + " · " : "") +
      "Team " +
      (team(c.id) + 1) +
      " · " +
      message;
    if (c.pit <= 0) wheels[i] = 0;
    box.querySelectorAll("button").forEach((b, n) => {
      b.hidden = c.pit <= 0;
      b.disabled = paused || !!((wheels[i] | c.changed) & (1 << n));
    });
  }
  function input(i = 0) {
    const codes = i
      ? [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Slash",
          "Period",
          "Comma",
        ]
      : data.keys;
    const k = (n: number) => +keys.has(codes[n]);
    return {
      gas: k(0),
      brake: k(1),
      steer: k(2) - k(3),
      boost: !!k(4),
      zone: !!k(5),
      pit: !!k(6),
      wheels: wheels[i],
    };
  }
  function start(mode: Mode) {
    wheels.fill(0);
    document.body.prepend(canvas);
    canvas.setAttribute("aria-label", "Race circuit");
    ui.className = mode === "Split screen" ? "split" : "racing";
    sound ??= audio();
    void sound.resume();
    sound.signal(880);
    const quick = mode === "Quick race" || mode === "Shootout";
    race = new Race(t, {
      ...standard,
      mode,
      grid: mode === "Shootout" ? 2 : quick ? 4 : data.grid,
      laps: quick ? 1 : data.laps,
      difficulty: quick ? 0 : data.difficulty,
      weather: quick ? 0 : data.weather,
      wing: quick ? 0 : data.wing,
      tyre: quick ? 1 : data.tyre,
      power: data.power * 0.45,
    });
    if (["Quick race", "Custom race", "Shootout"].includes(mode)) {
      race.cars[0].brakes = data.brakes;
      race.cars[0].energy = data.energy;
    }
    if (mode === "Time trial") {
      const pb = JSON.parse(localStorage.getItem(trialKey()) || "null");
      if (pb) {
        race.best = pb.best;
        race.ghost = pb.frames;
      }
    }
    paused = false;
    keys.clear();
    acc = 0;
    lastPos = [];
    actions = "";
    submission = "";
    ui.innerHTML =
      "<output></output><aside></aside><nav></nav><section></section>";
    const toolbar = ui.querySelector("section")!;
    if (!online) {
      const hud = ui.querySelector("output")!;
      hud.className = "hud";
      hud.innerHTML =
        '<div class="rank"></div><div class="trackName"></div><div class="laps"></div><div class="telemetry"><strong></strong><div></div><meter min="0" max="100" aria-label="Boost"></meter><div></div><meter min="0" max="100" aria-label="Tyres"></meter></div><div class="positions"></div>';
      hud.children[1].textContent = tracks[t.id];
    }
    if (online) btn("Start grid", () => online?.start(), toolbar);
    else
      btn(
        mode === "Time trial" ? "End session" : "Pause",
        () => (mode === "Time trial" && !paused ? results() : pause()),
        toolbar,
      );
    if (!online) btn("Restart", () => start(mode), toolbar);
    btn("Exit", () => location.reload(), toolbar);
    const nav = ui.querySelector("nav")!;
    for (const i of [2, 3, 4, 5, 6, 1, 0]) {
      const b = btn(
        ["GO", "BRAKE", "◀", "▶", "BOOST", "DRS", "PIT"][i],
        () => {},
        nav,
      );
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        keys.add(data.keys[i]);
      };
      b.onlostpointercapture = () => keys.delete(data.keys[i]);
    }
  }
  function pause() {
    paused = !paused;
    if (paused) sound?.mute();
    ui.querySelector("section button")!.textContent = paused
      ? "Resume"
      : race?.opts.mode === "Time trial"
        ? "End session"
        : "Pause";
  }
  function results() {
    sound?.mute();
    if (!race) return;
    const order = [...race.cars].sort(rank),
      pos = order.indexOf(race.cars[0]) + 1;
    const mode = race.opts.mode;
    const pay = mode === "Time trial" ? 0 : award(pos, order.length);
    data.coins += pay;
    if (pay) data.races++;
    save();
    panel(
      mode === "Time trial" ? "Session results" : "Finish · P" + pos,
      "<p>" +
        tracks[t.id] +
        " · " +
        mode +
        "</p><p>Best valid lap " +
        time(race.best || race.cars[0].best) +
        " · " +
        medal(race.best || race.cars[0].best) +
        " · +" +
        pay +
        " CR</p>" +
        order
          .map(
            (c, i) =>
              "<div>" +
              (i + 1) +
              " &nbsp; " +
              (c.id ? "Driver " + (c.id + 1) : "You") +
              " &nbsp; " +
              (c.finish ? time(c.finish) : "Lap " + (c.lap + 1)) +
              "</div>",
          )
          .join(""),
    );
    if (submission && endpoint()) {
      const out = document.createElement("p");
      out.id = "remote";
      out.textContent = "Driver " + data.driver + " · Last valid lap";
      ui.querySelector("article")!.append(out);
      btn("Submit replay", () => records(true));
    }
    btn("Restart", () => start(mode));
    btn("Main menu", () => location.reload());
    race = null;
  }
  window.onkeydown = (e) => {
    if (e.repeat) return;
    if (e.code === "F3") {
      e.preventDefault();
      diagnostics = !diagnostics;
    }
    if (!race) return;
    keys.add(e.code);
    if (online) return;
    if (e.code === "KeyR") start(race.opts.mode);
    if (e.code === "Escape") pause();
  };
  function render(now: number) {
    const delta = Math.max(0, now - stamp);
    stamp = now;
    frames++;
    if (now - fpsTime >= 1000) {
      fps = Math.round((frames * 1000) / (now - fpsTime));
      frames = 0;
      fpsTime = now;
      if (race && !paused && data.adaptive) {
        lowFrames = fps < 48 ? lowFrames + 1 : 0;
        if (lowFrames >= 3) {
          factor = Math.max(0.5, factor - 0.1);
          lowFrames = 0;
        } else if (fps >= 59)
          factor = Math.min(data.scale / 100, factor + 0.025);
        game.setScale(factor);
      }
    }
    if (!race) {
      if (canvas.closest(".stage"))
        game.draw([showcase], 0, 0, false, true, now);
    } else {
      if (online) {
        const field = online.cars;
        if (field.length) {
          map(field);
          game.draw(field);
          service(field[0]);
          sound?.update(field, t.length, 0, data.volume, t.id);
        }
        const c = field[0];
        ui.querySelector("output")!.textContent =
          online.status +
          (c
            ? " · P" +
              ([...field].sort(rank).indexOf(c) + 1) +
              " · " +
              Math.round(c.v * 3.6) +
              " KM/H"
            : "");
        ui.querySelector("section button")!.toggleAttribute(
          "hidden",
          !online.host,
        );
        requestAnimationFrame(render);
        return;
      }
      const r = race,
        c = r.cars[0];
      if (!paused) acc += Math.min(0.25, delta * 0.001);
      while (acc >= dt && !r.done) {
        lastPos = r.cars.map((v) => ({ ...v }));
        const best = r.best,
          lap = c.lap;
        const controls = input();
        if (r.opts.mode === "Time trial" && actions.length <= 72000)
          actions += pack(controls);
        r.update(r.players === 2 ? [controls, input(1)] : [controls]);
        if (
          r.opts.mode === "Time trial" &&
          lap !== c.lap &&
          c.last &&
          actions.length <= 72000
        )
          submission = actions;
        if (r.opts.mode === "Time trial" && lap !== c.lap && c.last)
          localStorage.setItem(
            boardKey(),
            JSON.stringify(
              [...board(), c.last].sort((a, b) => a - b).slice(0, 10),
            ),
          );
        if (r.best !== best)
          localStorage.setItem(
            trialKey(),
            JSON.stringify({ best: r.best, frames: r.ghost }),
          );
        acc -= dt;
      }
      if (!paused) sound?.update(r.cars, t.length, r.rain, data.volume, t.id);
      const cars = r.cars.map((o, i) => {
          const p = lastPos[i];
          return p
            ? {
                ...o,
                s: p.s + ((o.s - p.s) * acc) / dt,
                d: p.d + ((o.d - p.d) * acc) / dt,
                yaw: p.yaw + ((o.yaw - p.yaw) * acc) / dt,
                turn: p.turn + ((o.turn - p.turn) * acc) / dt,
                pitch: p.pitch + ((o.pitch - p.pitch) * acc) / dt,
                roll: p.roll + ((o.roll - p.roll) * acc) / dt,
              }
            : o;
        }),
        f = r.ghost[Math.floor(c.ticks / 3)];
      if (f) {
        ghost.s = f[0];
        ghost.d = f[1];
        cars.push(ghost);
      }
      game.draw(cars, r.wet(c), r.rain, r.players === 2, false, now);
      service(c);
      if (r.players === 2) service(r.cars[1], 1);
      map(r.cars);
      const order = [...r.cars].sort(rank);
      const [position, , clock, dash, standings] =
        ui.querySelector("output")!.children;
      position.textContent = `${paused ? "PAUSED · " : ""}P${order.indexOf(c) + 1}/${order.length}   LAP ${c.lap + 1}`;
      clock.textContent = `TIME  ${time(c.ticks)}\nBEST  ${time(r.best || c.best)}`;
      const [speed, boost, energy, tyre, wear] = dash.children;
      speed.textContent = ` ${Math.round(c.v * 3.6)} KM/H ${c.invalid ? "INVALID" : ""} ${c.pit ? "PIT" : ""}`;
      boost.textContent = `ERS  ${Math.floor(c.charge)}% ${zoneAt(c.s, t) && r.wet(c) < 0.38 ? "DRS" : ""}`;
      (energy as HTMLMeterElement).value = c.charge;
      tyre.textContent =
        compounds[c.tyre] + "  " + Math.round(100 - 100 * c.wear) + "%";
      (wear as HTMLMeterElement).value = 100 - 100 * c.wear;
      standings.textContent = diagnostics
        ? `${fps} FPS · ${Math.round(factor * 100)}% · ${game.renderer.info.render.calls} calls`
        : order
            .slice(0, 4)
            .map(
              (driver, i) =>
                `${i + 1}    ${driver === c ? "You" : "Driver " + (driver.id + 1)}`,
            )
            .join("\n");
      if (f && game.models[1]) {
        game.models[1].group.traverse((o) => {
          if ("material" in o) {
            const m = (o as import("three").Mesh)
              .material as import("three").Material;
            if (!m.userData.ghost) {
              const clone = m.clone();
              clone.transparent = true;
              clone.depthWrite = false;
              clone.opacity = 0.28;
              clone.userData.ghost = true;
              (o as import("three").Mesh).material = clone;
            }
          }
        });
      }
      if (r.players === 2) {
        const b = r.cars[1];
        ui.querySelector("aside")!.textContent =
          "P2 · ARROWS · " +
          Math.round(b.v * 3.6) +
          " KM/H · LAP " +
          (b.lap + 1) +
          " · " +
          time(b.ticks);
      }
      if (r.done) results();
    }
    requestAnimationFrame(render);
  }
  if (sessionStorage.getItem("kbReturn") === "garage") {
    sessionStorage.removeItem("kbReturn");
    garage();
  } else home();
  requestAnimationFrame(render);
}
if (!canvas.getContext("webgl2"))
  ui.innerHTML =
    "<article>WebGL 2 is unavailable. Check browser graphics acceleration.</article>";
else {
  const search = new URLSearchParams(location.search);
  const stress = Number(search.get("grid"));
  if (stress === 12 || stress === 22) {
    const t = circuit(stress === 22 ? 3 : 0);
    const game = view(canvas, t, stress === 22 ? 2 : 0);
    const field = Array.from({ length: stress }, (_, i) => car(stress - 1 - i));
    const benchmark = search.has("race")
      ? new Race(t, {
          ...standard,
          laps: 100,
          grid: stress,
          weather: stress === 22 ? 1 : 2,
        })
      : null;
    let credit = 0;
    let started = 0;
    ui.innerHTML = "<output></output>";
    const times: number[] = [];
    let last = 0;
    function runGrid(now: number) {
      if (!started) started = now;
      if (last && now - started > 2000) times.push(now - last);
      credit += last ? Math.min(250, now - last) : 0;
      last = now;
      if (benchmark) {
        while (credit >= 1000 * dt) {
          benchmark.update([]);
          credit -= 1000 * dt;
        }
      } else for (const c of field) c.s += 0.25;
      game.draw(
        benchmark ? [...benchmark.cars].reverse() : field,
        benchmark
          ? benchmark.wet(benchmark.cars.at(-1)!)
          : stress === 22
            ? 1
            : 0,
        benchmark ? benchmark.rain : stress === 22 ? 1 : 0,
        false,
        false,
        now,
      );
      const sorted = times.slice(-600).sort((a, b) => a - b);
      ui.querySelector("output")!.textContent =
        stress +
        " CARS · " +
        times.length +
        " FRAMES · P95 " +
        (sorted[Math.floor(sorted.length * 0.95)] || 0).toFixed(1) +
        " ms";
      if (times.length > 600) times.shift();
      requestAnimationFrame(runGrid);
    }
    requestAnimationFrame(runGrid);
  } else menu();
}
