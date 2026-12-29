/* Questions with a few choices and a reply to each of them. A wrong choice says why, and the reader can choose again. Nothing is kept. */
const Quiz = { start(root) { root.querySelectorAll('.quiz').forEach(q => {
  const l = [...q.querySelectorAll('button')], out = q.querySelector('.rep');
  l.forEach(b => { b.onclick = () => {
    const right = b.dataset.right != null; l.forEach(o => { o.setAttribute('aria-pressed', o === b); }); b.classList.add(right ? 'ok' : 'no');
    const w = document.createElement('b'); w.textContent = right ? 'Right. ' : 'Not quite. '; out.replaceChildren(w, b.nextElementSibling.content.cloneNode(true)); }; });
}); } };
Quiz.start(document);
