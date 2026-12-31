const fortunes = [
  {
    name: "共鳴の縁",
    weight: 12,
    message: "好きなものを語る声が、思いがけない誰かの心にもひびきそう。",
    details: { リアルの縁: "共通の趣味の場へ", ことば: "「好き」をひとつ話す", 一緒にすること: "おすすめを交換する", 自分時間: "ときめきをメモする" },
    color: "あたたかな朱",
    number: "7",
    action: "好きなものをひとつ誰かに紹介する",
  },
  {
    name: "結びの縁",
    weight: 18,
    message: "少し間が空いた相手とも、ひとことから自然に結び直せる一年。",
    details: { リアルの縁: "会いたい人に連絡を", ことば: "近況をひとこと添える", 一緒にすること: "お茶の約束をする", 自分時間: "返事を急がず待つ" },
    color: "結びの紅",
    number: "3",
    action: "久しぶりの人に近況を送る",
  },
  {
    name: "和みの縁",
    weight: 22,
    message: "気を張らずに過ごせる相手との時間が、心に余白をつくります。",
    details: { リアルの縁: "近しい人とゆっくり", ことば: "「ありがとう」を伝える", 一緒にすること: "ごはんを囲む", 自分時間: "ひと息つく日をつくる" },
    color: "やわらかな若草",
    number: "5",
    action: "身近な人とゆっくり話す",
  },
  {
    name: "めぐりの縁",
    weight: 20,
    message: "いつもの道を少し変えると、新しい会話の入口に出会えそう。",
    details: { リアルの縁: "気になる場所に寄り道", ことば: "まずは挨拶から", 一緒にすること: "小さな催しをのぞく", 自分時間: "帰り道を楽しむ" },
    color: "澄んだ藍",
    number: "8",
    action: "行ったことのない場所をひとつ訪ねる",
  },
  {
    name: "芽吹きの縁",
    weight: 16,
    message: "新しいことを誰かと試すと、まだ知らない自分の芽が見つかります。",
    details: { リアルの縁: "初心者歓迎の場へ", ことば: "「一緒にどう？」と誘う", 一緒にすること: "初めてを体験する", 自分時間: "小さく準備する" },
    color: "芽吹く萌黄",
    number: "2",
    action: "興味のあることに誰かを誘う",
  },
  {
    name: "自分結びの縁",
    weight: 12,
    message: "自分をいたわる時間が、誰かと心地よくつながる土台になります。",
    details: { リアルの縁: "会いたい人を選んで", ことば: "無理なときは伝える", 一緒にすること: "気楽な予定をひとつ", 自分時間: "好きなことに没頭する" },
    color: "静かな藤",
    number: "1",
    action: "自分がほっとする時間を先に予定する",
  },
];

const stageCopy = {
  welcome: ["HATSUMIKUJI / 01", "初詣の支度はできましたか？", "鳥居をくぐって、今年の縁を迎えにいきましょう。"],
  prayer: ["RITUAL / 01", "まずは、鈴をひとつ。", "願いごとは声にしなくても大丈夫。"],
  chiming: ["RITUAL / 02", "願いを、鈴の余韻に。", "音が静まるまで、少しだけお待ちください。"],
  box: ["RITUAL / 03", "縁を選ぶ準備ができました。", "箱を振って、一本のおみくじを迎えます。"],
  shaking: ["RITUAL / 04", "からん、ころん…", "いくつもの縁が混ざり合っています。"],
  drawn: ["RITUAL / 05", "一本、たしかに選ばれました。", "番号を確かめたら、そっとひらいて。"],
  revealed: ["YOUR FORTUNE / 06", "あなたに届いた一枚。", "この縁を、今年の小さなきっかけに。"],
};

const game = document.querySelector("#game-stage");
const stageTitle = document.querySelector("#stage-title");
const stageOverline = document.querySelector("#stage-overline");
const stageDescription = document.querySelector("#stage-description");
const stageStatus = document.querySelector("#stage-status");
const progress = document.querySelector("#ritual-progress");
const stepItems = [...progress.querySelectorAll("[data-step]")];
const panels = [...document.querySelectorAll("[data-panel]")];
const fortunePaper = document.querySelector("#fortune-paper");
const shareFeedback = document.querySelector("#share-feedback");
const bellButton = document.querySelector("#bell-button");
const shakeButton = document.querySelector("#shake-button");
const openButton = document.querySelector("#open-button");
const shareButton = document.querySelector("#share-button");

let currentFortune;
let stageTimer;

function chooseFortune() {
  const totalWeight = fortunes.reduce((sum, fortune) => sum + fortune.weight, 0);
  let choice = Math.random() * totalWeight;

  for (const fortune of fortunes) {
    choice -= fortune.weight;
    if (choice < 0) return fortune;
  }

  return fortunes[fortunes.length - 1];
}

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

  const stageNumber = {
    prayer: 1,
    chiming: 1,
    box: 2,
    shaking: 2,
    drawn: 3,
    revealed: 4,
  }[stage];

  progress.hidden = stage === "welcome";
  for (const item of stepItems) {
    const itemStep = Number(item.dataset.step);
    item.toggleAttribute("data-complete", stageNumber !== undefined && itemStep < stageNumber);
    if (itemStep === stageNumber) {
      item.setAttribute("aria-current", "step");
    } else {
      item.removeAttribute("aria-current");
    }
  }
}

function renderFortune(fortune) {
  document.querySelector("#fortune-name").textContent = fortune.name;
  document.querySelector("#fortune-message").textContent = fortune.message;
  document.querySelector("#fortune-action").textContent = fortune.action;
  document.querySelector("#lucky-color").textContent = fortune.color;
  document.querySelector("#lucky-number").textContent = fortune.number;

  const details = document.querySelector("#fortune-details");
  details.replaceChildren(
    ...Object.entries(fortune.details).map(([label, text]) => {
      const item = document.createElement("p");
      item.className = "fortune-detail";
      const heading = document.createElement("span");
      heading.textContent = label;
      const description = document.createElement("strong");
      description.textContent = text;
      item.append(heading, description);
      return item;
    }),
  );
}

function startRitual() {
  setStage("prayer", "鳥居をくぐりました。鈴を鳴らして、願いを込めましょう。");
  bellButton.focus();
}

function ringBell() {
  setStage("chiming", "鈴が鳴りました。願いを込めています。");
  stageTimer = window.setTimeout(() => {
    setStage("box", "願いを結びました。次は、おみくじ箱を振ります。");
    shakeButton.focus();
  }, 1450);
}

function shakeBox() {
  currentFortune = chooseFortune();
  document.querySelector("#stick-number").textContent = currentFortune.number;
  setStage("shaking", "おみくじ箱を振っています。");
  stageTimer = window.setTimeout(() => {
    setStage("drawn", `第${currentFortune.number}番のおみくじを引きました。`);
    openButton.focus();
  }, 1650);
}

function openFortune() {
  renderFortune(currentFortune);
  document.querySelector("#result-date").textContent = new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
  shareFeedback.textContent = "";
  setStage("revealed", `おみくじの結果は${currentFortune.name}です。`);
  fortunePaper.classList.remove("is-opening");
  void fortunePaper.offsetWidth;
  fortunePaper.classList.add("is-opening");
  shareButton.focus();
}

function resetRitual() {
  window.clearTimeout(stageTimer);
  currentFortune = undefined;
  setStage("welcome", "最初から引き直せます。");
  document.querySelector("#start-button").focus();
}

function getShareText() {
  const details = [...document.querySelectorAll(".fortune-detail")]
    .map((item) => `${item.querySelector("span").textContent}: ${item.querySelector("strong").textContent}`)
    .join(" / ");

  return `初みくじの結果は「${currentFortune.name}」！\n${currentFortune.message}\n${details}\n今年の小さなきっかけ: ${currentFortune.action}\n縁カラー: ${currentFortune.color} / 縁ナンバー: ${currentFortune.number}\n#初みくじ #つながりの初春`;
}

async function shareFortune() {
  const text = getShareText();
  if (navigator.share) {
    try {
      await navigator.share({ title: "初みくじ", text });
      shareFeedback.textContent = "共有しました。";
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }

  if (!navigator.clipboard?.writeText) {
    shareFeedback.textContent = "共有機能を利用できません。結果を画面からご確認ください。";
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    shareFeedback.textContent = "結果をコピーしました。";
  } catch {
    shareFeedback.textContent = "コピーできませんでした。結果を画面からご確認ください。";
  }
}

document.querySelector("#today-date").textContent = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "long",
  day: "numeric",
}).format(new Date());
document.querySelector("#start-button").addEventListener("click", startRitual);
bellButton.addEventListener("click", ringBell);
shakeButton.addEventListener("click", shakeBox);
openButton.addEventListener("click", openFortune);
document.querySelector("#reset-button").addEventListener("click", resetRitual);
shareButton.addEventListener("click", shareFortune);
