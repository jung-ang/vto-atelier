import {setAssetImage} from '../shared/io/asset-store.js';
import {wornProductData} from './worn-product-data.js';

export function mountWornProduct(catalogReady) {
  const viewport = document.getElementById('studioViewport');
  const dialog = document.getElementById('wardrobeDialog');
  const upper = document.getElementById('wardrobeUpper');
  const card = document.createElement('aside');
  card.id = 'wornProductInfo';
  card.className = 'worn-product';
  card.setAttribute('aria-label', '착용 중인 상의');
  card.hidden = true;
  card.innerHTML = `
    <span class="worn-product__photo"><img alt=""></span>
    <div class="worn-product__body">
      <p class="worn-product__brand"></p>
      <h3 class="worn-product__title"></h3>
      <p class="worn-product__details"></p>
      <p class="worn-product__price"></p>
      <details class="worn-product__more">
        <summary>상품 상세</summary>
        <p class="worn-product__description"></p>
        <dl class="worn-product__specs"></dl>
        <a class="worn-product__store" target="_blank" rel="noopener noreferrer"></a>
      </details>
      <button type="button" class="worn-product__wear" hidden>입기</button>
    </div>`;
  viewport.append(card);
  const part = name => card.querySelector('.worn-product__' + name);
  const photo = part('photo'), image = photo.firstElementChild;
  const body = part('body'), brand = part('brand'), title = part('title'), details = part('details');
  const price = part('price'), store = part('store'), wear = part('wear');
  const more = part('more'), description = part('description'), specs = part('specs');
  const widePicker = matchMedia('(min-width: 860px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let catalog = new Map(), preview, pending, displayed, lastBounds, beforeToggle;
  let expanded = false, disposed = false, touchChoice = false, transition, thumbnail;

  function render() {
    const asset = upper.dataset.asset;
    const equipped = catalog.get(asset) || asset;
    const entry = expanded ? (preview || equipped) : (pending === undefined ? equipped : pending);
    card.hidden = !entry || (dialog.open && !expanded);
    wear.hidden = !expanded || !touchChoice || !preview?.choose;
    if (card.hidden || displayed === entry) return;
    const info = wornProductData(entry);
    if (!info) { card.hidden = true; return; }
    if (transition && String(info.thumbnail) !== String(thumbnail)) endTransition();
    displayed = entry;
    thumbnail = info.thumbnail;
    title.textContent = info.title;
    brand.textContent = info.brand;
    details.textContent = info.size ? '사이즈 ' + info.size : '';
    details.hidden = !info.size;
    price.textContent = info.price || '';
    price.hidden = !info.price;
    store.textContent = info.store || '';
    store.hidden = !info.store;
    if (info.storeUrl) store.href = info.storeUrl;
    else store.removeAttribute('href');
    description.textContent = info.description || '';
    const rows = (info.specs || []).map(([label, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      row.append(term, detail);
      return row;
    });
    specs.replaceChildren(...rows);
    more.hidden = !info.description && !rows.length && !info.store;
    if (expanded) card.scrollTop = 0;
    photo.hidden = !info.thumbnail;
    if (info.thumbnail) setAssetImage(image, info.thumbnail);
  }
  function bounds() {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const frame = transition?.frame || photo;
    const previous = transition?.previous;
    const visible = previous && Number(getComputedStyle(previous).opacity) >= .5 ? previous : frame.firstElementChild;
    return {rect, picture:frame.getBoundingClientRect(), src:visible?.currentSrc, thumbnail:visible?.dataset.thumbnail || thumbnail};
  }
  function endTransition() {
    if (!transition) return;
    for (const animation of transition.animations) animation.cancel();
    transition.frame?.remove();
    transition = undefined;
    delete card.dataset.moving;
    card.style.removeProperty('overflow');
    card.style.removeProperty('max-width');
    card.style.removeProperty('max-height');
    photo.style.removeProperty('visibility');
  }
  function pictureBox({rect, picture}) {
    return {left:(picture.left - rect.left - card.clientLeft) + 'px', top:(picture.top - rect.top - card.clientTop) + 'px',
      width:picture.width + 'px', height:picture.height + 'px'};
  }
  function moveCard(from, to) {
    const start = from.rect, end = to.rect;
    const timing = {duration:360, easing:'cubic-bezier(.3,0,.2,1)', fill:'both'};
    const animations = [];
    transition = {animations};
    card.dataset.moving = '';
    card.style.overflow = 'clip';
    card.style.maxWidth = card.style.maxHeight = 'none';
    card.style.width = start.width + 'px';
    card.style.height = start.height + 'px';
    const origin = card.getBoundingClientRect();
    card.style.removeProperty('width');
    card.style.removeProperty('height');
    const transform = 'translate(' + (start.left - origin.left) + 'px,' + (start.top - origin.top) + 'px)';
    const movement = card.animate([
      {width:start.width + 'px', height:start.height + 'px', transform},
      {width:end.width + 'px', height:end.height + 'px', transform:'translate(0,0)'}
    ], timing);
    animations.push(movement, body.animate([{opacity:0}, {opacity:0, offset:.42}, {opacity:1}], timing));
    if (from.picture.width && to.picture.width && thumbnail) {
      const frame = photo.cloneNode(false);
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:absolute;z-index:1;max-height:none;pointer-events:none';
      const current = image.cloneNode(false);
      if (String(from.thumbnail) !== String(thumbnail)) current.removeAttribute('src');
      setAssetImage(current, thumbnail);
      frame.append(current);
      card.append(frame);
      photo.style.visibility = 'hidden';
      transition.frame = frame;
      animations.push(frame.animate([pictureBox(from), pictureBox(to)], timing));
      if (from.src && String(from.thumbnail) !== String(thumbnail)) {
        const previous = image.cloneNode(false);
        previous.src = from.src;
        previous.dataset.thumbnail = from.thumbnail;
        previous.style.cssText = 'position:absolute;inset:0';
        frame.append(previous);
        transition.previous = previous;
        animations.push(previous.animate([{opacity:1}, {opacity:1, offset:.23}, {opacity:0}], timing));
      }
    }
    movement.onfinish = () => { if (transition?.animations === animations) endTransition(); };
  }
  function saveBounds() { beforeToggle = bounds(); }
  function setDetailLayout() { more.open = expanded && widePicker.matches; }
  function syncPlacement() {
    const next = dialog.open && dialog.dataset.fittingTab === 'inner';
    if (expanded === next) { render(); return; }
    const from = beforeToggle || bounds() || lastBounds;
    beforeToggle = undefined;
    endTransition();
    expanded = next;
    card.setAttribute('aria-label', expanded ? '상의 상품 상세' : '착용 중인 상의');
    setDetailLayout();
    if (expanded) dialog.insertBefore(card, document.getElementById('studioClothesPanel'));
    else {
      viewport.append(card);
      preview = undefined;
      touchChoice = false;
    }
    render();
    const to = bounds();
    lastBounds = to;
    if (!from || !to || reducedMotion.matches) return;
    moveCard(from, to);
  }
  function inspect(variant, touch) {
    preview = variant;
    touchChoice = touch;
    render();
  }
  async function equip(variant, choose) {
    pending = variant;
    try { await choose(); }
    finally { pending = undefined; if (!disposed) render(); }
  }
  function bindChoice(button, variant) {
    let pointerType = '';
    button.setAttribute('aria-details', card.id);
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') inspect(variant, false);
    });
    button.addEventListener('pointerdown', event => { pointerType = event.pointerType; });
    button.addEventListener('focus', () => inspect(variant, pointerType === 'touch'));
    button.onclick = event => {
      const touch = (event.pointerType || pointerType) === 'touch' && event.detail !== 0;
      pointerType = '';
      if (touch) inspect(variant, true);
      else equip(variant, variant.choose);
    };
  }
  wear.onclick = () => { if (preview?.choose) equip(preview, preview.choose); };
  dialog.addEventListener('beforetoggle', saveBounds);
  const placement = new MutationObserver(syncPlacement);
  placement.observe(dialog, {attributes:true, attributeFilter:['open','data-fitting-tab']});
  const selection = new MutationObserver(render);
  selection.observe(upper, {attributes:true, attributeFilter:['data-asset']});
  const size = new ResizeObserver(() => { if (!transition) lastBounds = bounds(); });
  size.observe(card);
  reducedMotion.addEventListener('change', endTransition);
  widePicker.addEventListener('change', setDetailLayout);
  catalogReady.then(entries => {
    if (disposed) return;
    catalog = new Map(entries.map(entry => [entry.id, entry]));
    render();
  });
  syncPlacement();
  return {
    bindChoice, equip,
    start(variant) { preview = variant; touchChoice = false; render(); },
    destroy() {
      disposed = true;
      selection.disconnect();
      placement.disconnect();
      size.disconnect();
      dialog.removeEventListener('beforetoggle', saveBounds);
      reducedMotion.removeEventListener('change', endTransition);
      widePicker.removeEventListener('change', setDetailLayout);
      endTransition();
      card.remove();
    },
  };
}
