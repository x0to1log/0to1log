/**
 * Home quiz card: one question about a front page story. Picking an option marks the right answer,
 * shows the explanation and locks the card. Nothing is saved or sent: the home page is cached and
 * the same for every visitor.
 */
function bindQuiz(card: HTMLElement): void {
  if (card.dataset.bound === 'true') return;
  card.dataset.bound = 'true';
  const options = Array.from(card.querySelectorAll<HTMLButtonElement>('.home-quiz-option'));
  const result = card.querySelector<HTMLElement>('[data-home-quiz-result]');

  options.forEach((option) => {
    option.addEventListener('click', () => {
      const right = option.dataset.correct === 'true';
      options.forEach((other) => {
        other.disabled = true;
        if (other.dataset.correct === 'true') other.classList.add('is-correct');
      });
      if (!right) option.classList.add('is-wrong');
      card.dataset.answered = right ? 'right' : 'wrong';
      if (result) result.hidden = false;
    });
  });
}

function bindAll(): void {
  document.querySelectorAll<HTMLElement>('[data-home-quiz]').forEach(bindQuiz);
}

bindAll();
document.addEventListener('astro:page-load', bindAll);
