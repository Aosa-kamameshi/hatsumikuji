export async function mountShrineScene(container) {
  const response = await fetch(new URL("../assets/shrine-dawn.svg", import.meta.url));
  if (!response.ok) {
    throw new Error(`境内イラストの読み込みに失敗しました (${response.status})`);
  }

  const source = await response.text();
  const documentSource = new DOMParser().parseFromString(source, "image/svg+xml");
  const svg = documentSource.documentElement;
  if (svg.localName !== "svg" || documentSource.querySelector("parsererror")) {
    throw new Error("境内イラストの形式を読み取れませんでした。");
  }

  const scene = document.importNode(svg, true);
  container.replaceChildren(scene);
  return scene;
}

export function createFortuneCard(fortune, action) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("結果カードを描画できません。");

  const colors = {
    paper: "#fbf6ed",
    ink: "#352d29",
    muted: "#76695f",
    accent: fortune.accent,
    gold: "#c59b63",
  };

  context.fillStyle = colors.paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = colors.accent;
  context.fillRect(0, 0, canvas.width, 22);
  context.strokeStyle = "#ded0bc";
  context.lineWidth = 2;
  context.strokeRect(54, 54, 972, 1242);

  context.fillStyle = colors.ink;
  context.textAlign = "center";
  context.font = '600 34px "Yu Mincho", "Hiragino Mincho ProN", serif';
  context.fillText("初みくじ　|　2027", 540, 126);

  drawTorii(context, 540, 315, colors.accent, colors.gold);

  context.fillStyle = colors.muted;
  context.font = '500 25px "Yu Gothic", Meiryo, sans-serif';
  context.fillText("あなたに届いた運勢", 540, 480);

  context.fillStyle = colors.accent;
  context.font = '700 112px "Yu Mincho", "Hiragino Mincho ProN", serif';
  context.fillText(fortune.grade, 540, 605);

  context.fillStyle = colors.ink;
  context.font = '600 38px "Yu Mincho", "Hiragino Mincho ProN", serif';
  context.fillText(fortune.name, 540, 665);

  context.strokeStyle = colors.gold;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(285, 700);
  context.lineTo(795, 700);
  context.stroke();

  context.textAlign = "left";
  context.fillStyle = colors.ink;
  context.font = '400 29px "Yu Mincho", "Hiragino Mincho ProN", serif';
  drawWrappedText(context, fortune.message, 130, 755, 820, 45, 2);

  context.fillStyle = colors.accent;
  context.font = '600 25px "Yu Gothic", Meiryo, sans-serif';
  context.fillText("今年の小さな一歩", 130, 865);
  context.fillStyle = colors.ink;
  context.font = '400 28px "Yu Mincho", "Hiragino Mincho ProN", serif';
  drawWrappedText(context, action, 130, 910, 820, 43, 2);

  context.textAlign = "center";
  context.fillStyle = colors.muted;
  context.font = '400 20px "Yu Gothic", Meiryo, sans-serif';
  context.fillText("あなたはどんな縁を引きましたか？", 540, 1095);
  context.font = '400 18px "Yu Gothic", Meiryo, sans-serif';
  context.fillText("#初みくじ　#つながりの初春", 540, 1134);
  return canvas;
}

function drawTorii(context, centerX, centerY, red, gold) {
  context.save();
  context.translate(centerX, centerY);
  context.fillStyle = red;
  context.beginPath();
  context.moveTo(-178, -72);
  context.quadraticCurveTo(0, -104, 178, -72);
  context.lineTo(168, -42);
  context.quadraticCurveTo(0, -72, -168, -42);
  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(-143, -33);
  context.lineTo(143, -33);
  context.lineTo(133, -10);
  context.lineTo(-133, -10);
  context.closePath();
  context.fill();

  context.fillRect(-116, -41, 28, 173);
  context.fillRect(88, -41, 28, 173);

  context.fillStyle = gold;
  context.fillRect(-128, 27, 256, 7);
  context.restore();
}

function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const lines = [];
  let line = "";

  for (const character of text) {
    const candidate = line + character;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = character;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);

  lines.slice(0, maxLines).forEach((value, index) => {
    context.fillText(value, x, y + index * lineHeight);
  });
}
