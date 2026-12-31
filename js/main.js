import { playMotion } from "./animations.js";
import { createFortuneCard, mountShrineScene } from "./illustrations.js";
import { createShareText, drawWeighted, renderReadings } from "./fortunes.js";

const stageCopy = {
  welcome: ["HATSUMIKUJI / 2027", "初詣の支度はできましたか？", "鳥居をくぐり、願いをひとつ預けて、今年の縁を迎えましょう。"],
  arrival: ["RITUAL / 01", "まずは、鳥居の前で一礼。", "ひと呼吸おいて、静かな境内へ進みます。"],
  wish: ["RITUAL / 02", "今年、大切にしたい願いは？", "言葉にしても、心にしまっても大丈夫です。"],
  prayer: ["RITUAL / 03", "願いを、鈴の音にのせて。", "心に浮かべたことを、ゆっくり唱えてみましょう。"],
  praying: ["RITUAL / 03", "鈴の余韻に、願いを結んでいます。", "ひと呼吸。願いは、ここに預けました。"],
  oracle: ["RITUAL / 04", "神さまから、ひとこと。", "心に残る一節だけ、持ち帰ってください。"],
  drawing: ["RITUAL / 05", "おみくじ箱を三度ゆすって。", "ひと振りずつ、今年の縁を迎える支度をします。"],
  drawn: ["RITUAL / 05", "一本のおみくじが結ばれました。", "番号を確かめたら、そっとひらいて。"],
  revealed: ["YOUR FORTUNE / 2027", "あなたに届いた一枚。", "結果は、これからの一年を楽しむための小さなきっかけです。"],
};

const focusLabels = {
  connection: "人との縁",
  challenge: "新しい一歩",
  care: "心と体",
};

const game = document.querySelector("#game-stage");
const stageTitle = document.querySelector("#stage-title");
const stageOverline = document.querySelector("#stage-overline");
const stageDescription = document.querySelector("#stage-description");
const stageStatus = document.querySelector("#stage-status");
const progress = document.querySelector("#ritual-progress");
const progressItems = [...progress.querySelectorAll("[data-step]")];
const panels = [...document.querySelectorAll("[data-panel]")];
const appError = document.querySelector("#app-error");
const shareFeedback = document.querySelector("#share-feedback");
const wishInput = document.querySelector("#wish-input");
const wishLength = document.querySelector("#wish-length");
const wishForm = document.querySelector("#wish-form");
const enterButton = document.querySelector("#enter-button");
const prayerButton = document.querySelector("#prayer-button");
const continueButton = document.querySelector("#continue-button");
const shakeButton = document.querySelector("#shake-button");
const openButton = document.querySelector("#open-button");
const shareButton = document.querySelector("#share-button");
const saveButton = document.querySelector("#save-button");
const resetButton = document.querySelector("#reset-button");

const state = {
  fortunes: [],
  oracleLines: {},
  focus: "connection",
  wish: "",
  fortune: null,
  shakeCount: 0,
  timer: 0,
  scene: null,
};

function setStage(stage, announcement = "") {
  game.dataset.stage = stage;
  const [overline, title, description] = stageCopy[stage];
  stageOverline.textContent = overline;
  stageTitle.textContent = title;
  stageDescription.textContent = description;
  stageStatus.textContent = announcement;

  for (const panel of panels) {
    panel.hidden = panel.dataset.panel !== stage;
  }

  const stepForStage = {
    arrival: 1,
    wish: 2,
    prayer: 2,
    praying: 2,
    oracle: 3,
    drawing: 4,
    drawn: 4,
    revealed: 5,
  }[stage];

  progress.hidden = stage === "welcome";
  for (const item of progressItems) {
    const step = Number(item.dataset.step);
    item.toggleAttribute("data-complete", stepForStage !== undefined && step < stepForStage);
    if (step === stepForStage) {
      item.setAttribute("aria-current", "step");
    } else {
      item.removeAttribute("aria-current");
    }
  }
}

function updateWishPreview() {
  const wish = state.wish.trim();
  document.querySelector("#wish-preview").textContent = wish
    ? `「${wish}」`
    : "言葉にしない願いも、大切にお預かりします。";
}

function getSelectedFocus() {
  return wishForm.querySelector('input[name="focus"]:checked').value;
}

function chooseOracleLine() {
  const options = state.oracleLines[state.focus];
  if (!Array.isArray(options) || options.length === 0) {
    throw new Error(`「${focusLabels[state.focus]}」のことばがありません。`);
  }
  return options[Math.floor(Math.random() * options.length)];
}

function showFortune(fortune) {
  const action = fortune.actions[state.focus];
  if (!action) throw new Error(`「${focusLabels[state.focus]}」の行動案がありません。`);

  game.style.setProperty("--fortune-accent", fortune.accent);
  document.querySelector("#fortune-grade").textContent = fortune.grade;
  document.querySelector("#fortune-name").textContent = fortune.name;
  document.querySelector("#fortune-message").textContent = fortune.message;
  document.querySelector("#fortune-action").textContent = action;
  document.querySelector("#result-date").textContent = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
  renderReadings(fortune.readings, document.querySelector("#fortune-readings"));
  shareFeedback.textContent = "";
  setStage("revealed", `おみくじの結果は${fortune.name}、運勢は${fortune.grade}です。`);
  void playMotion(document.querySelector("#fortune-paper"), "is-opening", 700);
  resetButton.focus();
  document.querySelector("#fortune-paper").scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });
}

function getPublicUrl() {
  if (!["http:", "https:"].includes(window.location.protocol)) return "";
  if (["localhost", "127.0.0.1"].includes(window.location.hostname)) return "";
  return window.location.href;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("結果画像を作成できませんでした。"));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createCardAndText() {
  const action = state.fortune.actions[state.focus];
  const canvas = createFortuneCard(state.fortune, action);
  const text = createShareText(state.fortune, action, getPublicUrl());
  return { canvas, text };
}

async function shareFortune() {
  shareButton.disabled = true;
  shareFeedback.textContent = "結果カードを準備しています。";

  try {
    const { canvas, text } = createCardAndText();
    const blob = await canvasToBlob(canvas);

    const file = new File([blob], `hatsumikuji-${state.fortune.id}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] }) && navigator.share) {
      await navigator.share({ title: "初みくじ", text, files: [file] });
      shareFeedback.textContent = "結果カードを共有しました。";
      return;
    }

    downloadBlob(blob, file.name);

    if (!navigator.clipboard?.writeText) {
      shareFeedback.textContent = "結果画像を保存しました。投稿文は画面の結果をご確認ください。";
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      shareFeedback.textContent = "結果画像を保存し、投稿文をコピーしました。画像を添えて投稿できます。";
    } catch (error) {
      console.error("投稿文のコピーに失敗しました。", error);
      shareFeedback.textContent = "結果画像を保存しましたが、投稿文をコピーできませんでした。";
    }
  } catch (error) {
    if (error.name === "AbortError") {
      shareFeedback.textContent = "共有をキャンセルしました。";
      return;
    }
    console.error("結果カードを共有できませんでした。", error);
    shareFeedback.textContent = "共有できませんでした。画像保存をお試しください。";
  } finally {
    shareButton.disabled = false;
  }
}

async function saveFortuneImage() {
  saveButton.disabled = true;
  shareFeedback.textContent = "結果画像を作成しています。";

  try {
    const { canvas } = createCardAndText();
    const blob = await canvasToBlob(canvas);
    downloadBlob(blob, `hatsumikuji-${state.fortune.id}.png`);
    shareFeedback.textContent = "結果画像を保存しました。";
  } catch (error) {
    console.error("結果画像を保存できませんでした。", error);
    shareFeedback.textContent = "結果画像を保存できませんでした。もう一度お試しください。";
  } finally {
    saveButton.disabled = false;
  }
}

function resetRitual() {
  window.clearTimeout(state.timer);
  state.wish = "";
  state.fortune = null;
  state.shakeCount = 0;
  shakeButton.disabled = false;
  wishForm.reset();
  wishLength.textContent = "0";
  shareFeedback.textContent = "";
  setStage("welcome", "最初から参拝できます。");
  document.querySelector("#start-button").focus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleUnexpectedError(error) {
  console.error("初みくじの準備に失敗しました。", error);
  appError.hidden = false;
  appError.textContent = "初みくじの準備ができませんでした。ローカルサーバーから開いて、ページを再読み込みしてください。";
}

async function initialize() {
  const dataUrl = new URL("../data/fortunes.json", import.meta.url);
  const oracleUrl = new URL("../data/oracle.json", import.meta.url);
  const [fortunesResponse, oracleResponse] = await Promise.all([fetch(dataUrl), fetch(oracleUrl)]);

  if (!fortunesResponse.ok || !oracleResponse.ok) {
    throw new Error("おみくじのデータを読み込めませんでした。");
  }

  [state.fortunes, state.oracleLines] = await Promise.all([
    fortunesResponse.json(),
    oracleResponse.json(),
  ]);
  if (!Array.isArray(state.fortunes) || state.fortunes.length === 0) {
    throw new Error("おみくじの結果が登録されていません。");
  }

  try {
    state.scene = await mountShrineScene(document.querySelector("#shrine-illustration"));
  } catch (error) {
    console.error("境内イラストを読み込めませんでした。", error);
    appError.hidden = false;
    appError.textContent = "境内のイラストを読み込めませんでした。参拝体験は続けられます。";
  }

  document.querySelector("#start-button").addEventListener("click", () => {
    setStage("arrival", "境内に着きました。鳥居の前で一礼しましょう。");
    enterButton.focus();
  });

  enterButton.addEventListener("click", () => {
    setStage("wish", "鳥居をくぐりました。大切にしたい願いを思い浮かべましょう。");
    wishInput.focus();
  });

  wishInput.addEventListener("input", () => {
    wishLength.textContent = String(wishInput.value.length);
  });

  wishForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.wish = wishInput.value.trim();
    state.focus = getSelectedFocus();
    updateWishPreview();
    setStage("prayer", "願いを預けました。鈴の音にのせて、心の中で唱えましょう。");
    prayerButton.focus();
  });

  prayerButton.addEventListener("click", async () => {
    prayerButton.disabled = true;
    setStage("praying", "鈴が鳴り、願いを余韻に結んでいます。");
    try {
      const bell = state.scene?.querySelector("#bell-group");
      if (bell) await playMotion(bell, "is-ringing", 2400);
      else await new Promise((resolve) => {
        state.timer = window.setTimeout(resolve, 1700);
      });

      document.querySelector("#oracle-text").textContent = chooseOracleLine();
      setStage("oracle", "神さまからのことばが届きました。");
      continueButton.focus();
    } catch (error) {
      handleUnexpectedError(error);
    } finally {
      prayerButton.disabled = false;
    }
  });

  continueButton.addEventListener("click", () => {
    state.shakeCount = 0;
    document.querySelectorAll("#shake-progress li").forEach((item) => item.removeAttribute("data-complete"));
    document.querySelector("#shake-count").textContent = "あと3回";
    setStage("drawing", "おみくじ箱を三度ゆすります。");
    shakeButton.focus();
  });

  shakeButton.addEventListener("click", async () => {
    shakeButton.disabled = true;
    state.shakeCount += 1;
    document.querySelector(`#shake-progress li:nth-child(${state.shakeCount})`)?.setAttribute("data-complete", "");
    const remaining = 3 - state.shakeCount;
    document.querySelector("#shake-count").textContent = remaining > 0
      ? `あと${remaining}回。箱を振ってください。`
      : "願いと縁が結ばれました。";
    stageStatus.textContent = `${state.shakeCount}回目。おみくじ箱を振っています。`;

    try {
      const box = state.scene?.querySelector("#fortune-box");
      if (box) await playMotion(box, "is-shaking", 560);
      else await new Promise((resolve) => {
        state.timer = window.setTimeout(resolve, 450);
      });

      if (state.shakeCount === 3) {
        state.fortune = drawWeighted(state.fortunes);
        const number = state.scene?.querySelector("#fortune-number");
        if (number) number.textContent = state.fortune.number;
        const stick = state.scene?.querySelector("#fortune-stick");
        setStage("drawn", `第${state.fortune.number}番のおみくじが出ました。`);
        document.querySelector("#drawn-number").textContent = `第 ${state.fortune.number} 番`;
        if (stick) await playMotion(stick, "is-rising", 760);
        openButton.focus();
      } else {
        shakeButton.disabled = false;
        shakeButton.focus();
      }
    } catch (error) {
      handleUnexpectedError(error);
      shakeButton.disabled = false;
    }
  });

  openButton.addEventListener("click", () => {
    showFortune(state.fortune);
  });

  shareButton.addEventListener("click", shareFortune);
  saveButton.addEventListener("click", saveFortuneImage);
  resetButton.addEventListener("click", resetRitual);

  document.querySelector("#today-date").textContent = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

initialize().catch(handleUnexpectedError);
