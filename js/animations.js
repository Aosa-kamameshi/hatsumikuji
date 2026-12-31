export function playMotion(element, className, duration) {
  element.classList.remove(className);
  void element.getBoundingClientRect();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return Promise.resolve();
  }

  element.classList.add(className);

  return new Promise((resolve) => {
    let timeoutId;
    const finish = (event) => {
      if (event && event.target !== element) return;
      window.clearTimeout(timeoutId);
      element.removeEventListener("animationend", finish);
      element.classList.remove(className);
      resolve();
    };

    element.addEventListener("animationend", finish);
    timeoutId = window.setTimeout(finish, duration + 120);
  });
}
