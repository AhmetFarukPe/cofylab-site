/* /r/?id=community-123: one recipe from the Community, read live. A deleted or
 * hidden recipe simply does not arrive. The person who wrote it is not asked
 * for and not shown. */
{
  const APP = 'https://apps.apple.com/app/cofylab/id6844527074', MAIL = 'cofylabreview@gmail.com';
  const { get, recipe, page, logo } = window.cofyRecipes, main = document.getElementById('main');
  document.querySelector('.logo').innerHTML = logo;
  const say = (title, text, link) => {
    main.innerHTML = '<div class="wait"><img src="../assets/bean-medium.webp?v=f8148f10" alt=""><h1></h1><p></p></div>';
    main.querySelector('h1').textContent = title; main.querySelector('p').textContent = text;
    main.firstElementChild.append(link);
  };
  const home = () => { const a = document.createElement('a'); a.className = 'btn gold'; a.href = '../'; a.textContent = 'Go to CofyLab'; return a; };
  const gone = () => { document.title = 'Recipe not found · CofyLab'; say('This recipe is no longer here.', 'It was deleted or hidden, or the link is not complete.', home()); };

  const id = new URLSearchParams(location.search).get('id') ?? '';
  const load = async () => {
    if (!/^community-[0-9]{1,20}$/.test(id)) return gone();
    let rows;
    try { rows = await get(`recipes?select=coffee_id,coffee,bean_name&coffee_id=eq.${id}&limit=1`); } catch {
      const again = document.createElement('button'); again.type = 'button'; again.className = 'btn gold'; again.textContent = 'Try again';
      again.addEventListener('click', () => { again.disabled = true; again.textContent = 'Loading'; load(); });
      return say('The recipe did not load.', 'Check your connection, then try again.', again);
    }
    let d = null; try { d = recipe(rows[0]); } catch { /* an unreadable recipe is shown as missing */ }
    if (!d) return gone();
    document.title = `${d.name} · CofyLab`;
    const seen = new Set(), inside = [...d.layers].reverse().filter((l) => !seen.has(l.n) && seen.add(l.n)).map((l) => [l.n, l.c]);
    const numbers = [...[...d.layers].reverse().filter((l) => l.note).map((l) => [l.n, l.note]), ...d.params, ...(d.bean ? [['Coffee', d.bean]] : [])];
    main.innerHTML = page({ ...d, line: d.sub || 'From the CofyLab Community', inside, numbers }, APP,
      `<p class="report">Something wrong with this recipe? <a href="mailto:${MAIL}?subject=${encodeURIComponent(`Report a Community recipe (${id})`)}">Report it</a></p>`);
  };
  load();
  window.cofyReady = true;
}
