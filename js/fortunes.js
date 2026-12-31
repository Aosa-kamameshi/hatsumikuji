export function drawWeighted(items, random = Math.random) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError("おみくじデータがありません。");
  }

  const totalWeight = items.reduce((total, item) => {
    if (!Number.isFinite(item.weight) || item.weight <= 0) {
      throw new TypeError("おみくじの重みは正の数である必要があります。");
    }
    return total + item.weight;
  }, 0);

  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError("抽選値は0以上1未満である必要があります。");
  }

  let threshold = sample * totalWeight;
  for (const item of items) {
    if (threshold < item.weight) return item;
    threshold -= item.weight;
  }

  return items.at(-1);
}

export function renderReadings(readings, container) {
  container.replaceChildren(
    ...readings.map(({ label, message }) => {
      const article = document.createElement("article");
      article.className = "reading-item";

      const heading = document.createElement("h5");
      heading.textContent = label;

      const description = document.createElement("p");
      description.textContent = message;
      article.append(heading, description);
      return article;
    }),
  );
}

export function createShareText(fortune, focusAction, publicUrl = "") {
  const link = publicUrl ? `\n${publicUrl}` : "";
  return `初みくじは「${fortune.name}」${fortune.grade}。\n${fortune.message}\n今年の小さな一歩：${focusAction}${link}\nあなたはどんな縁を引きましたか？\n#初みくじ #つながりの初春`;
}
