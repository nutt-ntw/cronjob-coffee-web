// Run with node tests/scroll.cjs. Exercise app.js using a virtual frame clock.
// Tests scroll positions, scene selection and morph progress, not GPU speed.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const app = new vm.Script(read('app.js'), { filename: 'app.js' });
const heights = [...read('style.css').matchAll(/\.journey\s*\{[^}]*height:\s*([\d.]+)svh/g)];
const height = 800;
const storyAt = (h, reduced) => Math.round(h * Number(heights.at(reduced ? -1 : 0)[1]) / 100);
const noop = () => {};

function browser({ fps, reduced }, start = 0, h = height, width = 1320, hash = '') {
  const dt = 1000 / fps, frames = new Map(), timers = new Map(), nodes = new Map(), listeners = {};
  let now = 1000, id = 0, y = start, pending = false, writes = 0, shape = 0;
  let story = storyAt(h, reduced), renders = 0, measure, push = 0;
  function listen(type, fn) { (listeners[type] ??= []).push(fn); }
  // The source and target of the transition come from independent, pinned
  // layout boxes. Use a horizontal journey on desktop and a vertical one on mobile.
  function rect(name) {
    const tall = width < h, side = tall ? .86 * width : Math.min(.44 * width, .76 * h);
    const stageTop = Math.min(0, story - y), storyTop = stageTop + Math.max(0, story - h - y);
    if (name === '.visual') return {
      left: (tall ? .5 : .72) * width - side / 2, top: stageTop + (tall ? .68 : .5) * h - side / 2,
      width: side, height: side
    };
    if (name === '.story figure') return {
      left: .05 * width, top: storyTop + (tall ? .06 : .12) * h,
      width: (tall ? .9 : .41) * width, height: (tall ? .39 : .76) * h
    };
    return { left: 0, top: name === '.story' ? storyTop : stageTop, width, height: h };
  }
  function node(name) {
    if (!nodes.has(name)) nodes.set(name, {
      children: [], dataset: {}, style: { setProperty: noop }, attributes: {},
      classList: { toggle: noop, add: noop, remove: noop },
      hidden: name === '#mobile-nav', open: false, addEventListener: noop,
      focus() { if (!this.inert && this.style.visibility !== 'hidden') document.activeElement = this; },
      closest: () => null, querySelector: sel => node(name + ' ' + sel),
      setAttribute(k, v) { this.attributes[k] = v; },
      append(child) { this.children.push(child); },
      get clientHeight() { return h; },
      get scrollHeight() { return story + 3 * h; },
      get offsetTop() { return name === '.story' ? story : 0; },
      get offsetHeight() { return name === '.journey' ? story : name === '.story' ? 3 * h : h; },
      getBoundingClientRect: () => rect(name)
    });
    return nodes.get(name);
  }
  const links = ['#home', '#bean', '#story'].map(hash => Object.assign(node('a' + hash), { hash }));
  const document = {
    documentElement: node('html'), body: node('body'), hidden: false,
    addEventListener: listen, createElement: tag => node(tag + ++id), querySelector: node,
    querySelectorAll: sel => sel === 'a[href^="#"]' ? links : []
  };
  function fire(type, props) {
    const event = { target: document.body, timeStamp: now, preventDefault() { this.defaultPrevented = true; }, ...props };
    for (const fn of listeners[type] || []) fn(event);
    return event;
  }
  // Echo both user and app scrolls on the next frame. Include integer scroll offsets at 120 Hz.
  function move(next) {
    assert.ok(Number.isFinite(next), 'invalid scroll offset');
    next = Math.max(0, Math.min(story + 2 * h, fps === 120 ? Math.round(next) : next));
    if (next !== y) { y = next; pending = true; }
  }
  const location = { hash };
  function updateURL(state, title, url) { location.hash = url && url.includes('#') ? '#' + url.split('#')[1] : ''; }
  const win = {
    document, innerHeight: h, innerWidth: width, location,
    history: { pushState: updateURL, replaceState: updateURL },
    performance: { now: () => now }, addEventListener: listen,
    matchMedia: q => ({ matches: reduced && q.includes('prefers-reduced-motion'), addEventListener: noop }),
    ResizeObserver: class { constructor(fn) { measure = fn; } observe() {} },
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame: key => frames.delete(key),
    setTimeout(fn, delay) { timers.set(++id, {fn, at:now+delay}); return id; },
    clearTimeout: key => timers.delete(key),
    get scrollY() { return y; },
    scrollTo(x, top) { writes++; move(typeof x === 'object' ? x.top : top); },
    coffeeSound: { tick: noop, enter: noop, morph: noop },
    createMachine: (el, audio, pref, drinks) => ({ render() { renders++; }, cancel: noop, brew: noop, drink: () => drinks[0] }),
    createRoastCloud: () => ({ render(value, time, x, y, closeup) { shape = value; push = closeup; renders++; } }),
    createSnowfall: () => ({ resize: noop, render(now, still) {
      assert.equal(still, reduced, 'snow ignored motion preference');
      renders++;
    } })
  };
  function resize(nextHeight, scrollFirst = false) {
    h = win.innerHeight = nextHeight;
    story = storyAt(h, reduced);
    move(y);
    // A shorter document can clamp scrollY before ResizeObserver fires.
    if (scrollFirst && pending) { pending = false; fire('scroll'); }
    fire('resize');
    measure();
  }
  // The browser toolbar can collapse while the layout keeps its 100svh height.
  function resizeViewport(nextHeight) {
    win.innerHeight = nextHeight;
    fire('resize');
  }
  function wait(ms, sample) {
    const end = now + ms;
    while (now < end - 1e-6) {
      now += dt;
      if (pending) { pending = false; fire('scroll'); }
      for (const [key, timer] of timers) {
        if (now >= timer.at) { timers.delete(key); timer.fn(); }
      }
      for (const [key, fn] of [...frames]) if (frames.delete(key)) fn(now);
      if (sample) sample(y, shape);
    }
  }
  function wheelEvent(deltaY) {
    if (!fire('wheel', { deltaY, deltaX: 0, deltaMode: 0 }).defaultPrevented) move(y + deltaY);
  }
  function wheel(deltaY) {
    wheelEvent(deltaY);
    wait(dt);
  }
  // A precision trackpad sends multiple wheel events before the browser
  // delivers one scroll update. Keep the total stroke independent of fps.
  function trackpad(pixels) {
    const eventsPerFrame = 240 / fps;
    for (let i = 0; i < Math.abs(pixels); i++) {
      wheelEvent(Math.sign(pixels));
      if ((i + 1) % eventsPerFrame === 0) wait(dt);
    }
  }
  function key(key) {
    if (!fire('keydown', { key }).defaultPrevented) {
      if (key === 'ArrowDown') move(y + 40);
      if (key === 'ArrowUp') move(y - 40);
    }
  }
  win.window = win;
  app.runInNewContext(win);
  wait(250);
  return { node, wait, move, fire, wheel, trackpad, key, resize, resizeViewport, links, location, document, chapters: node('.chapters').children,
    get renders() { return renders; }, get push() { return push; },
    get y() { return y; }, get writes() { return writes; }, get shape() { return shape; } };
}

// Between the start and end of a morph, a short swipe should neither teleport
// to the next scene nor stop midway. Allow up to 100 ms of unchanged samples.
function checkMotion(values, fps) {
  let previous = 0, unchanged = 0;
  for (const value of values) {
    assert.ok(value >= previous && value - previous < .25, 'jump or reversal at ' + value);
    unchanged = value > .05 && value < .95 && value === previous ? unchanged + 1 : 0;
    assert.ok(unchanged <= fps * .1, 'stalled at ' + value);
    previous = value;
  }
  assert.ok(previous > .99, 'incomplete transition');
}

function checkStoryLanding(page, reading) {
  const style = sel => page.node(sel).style;
  assert.equal(page.node('.story').inert, !reading, 'Story interactivity at rest');
  assert.equal(style('.story').visibility, reading ? 'visible' : 'hidden');
  assert.equal(style('.stage').visibility, reading ? 'hidden' : 'visible');
  if (reading) {
    for (const sel of ['.shot', '.story h2', '.story .prose', '.story .menu-open']) {
      assert.equal(Number(style(sel).opacity), 1, sel + ' faded at rest');
      assert.equal(style(sel).transform, 'none', sel + ' displaced at rest');
    }
    assert.equal(style('.shot').clipPath, 'none', 'photo still masked');
    assert.equal(style('.story img').transform, 'none', 'photo still zoomed');
  } else {
    for (const sel of ['.art', '.cards', '.rail', '.mast']) {
      assert.equal(Number(style(sel).opacity), 1, sel + ' faded after reversal');
      assert.equal(style(sel).transform, 'none', sel + ' displaced after reversal');
    }
    assert.equal(page.push, 0, 'Latte camera still zoomed');
    assert.equal(Number(style('#sculpture').opacity), 1, 'Latte missing after reversal');
  }
}

// Read the final CSS values produced by the app. Compare the dominant
// visible aperture in screen coordinates, including the handoff between layers.
function storyFrame(page) {
  const style = sel => page.node(sel).style;
  const visible = style('.story').visibility === 'visible';
  const art = Number(style('.art').opacity);
  const photo = visible ? Number(style('.shot').opacity) : 0;
  const title = visible ? Number(style('.story h2').opacity) : 0;
  const latte = Number(style('#sculpture').opacity);
  assert.ok(latte * photo < .08, 'double exposure of both cups');
  assert.ok([art, photo, title].every(n => n >= 0 && n <= 1), 'invalid opacity');
  assert.ok(art + photo > .75, 'blank frame between Latte and photo');
  for (const sel of ['.art', '#sculpture', '.shot', '.story img', '.story h2']) {
    assert.doesNotMatch(style(sel).transform + ' ' + style(sel).clipPath, /NaN|Infinity/);
  }
  const incoming = photo > art, layer = style(incoming ? '.shot' : '.art');
  const box = page.node(incoming ? '.story figure' : '.visual').getBoundingClientRect();
  let x = box.left + box.width / 2, y = box.top + box.height / 2;
  let size = incoming ? Math.min(box.width, box.height) : box.width * .9;
  if (layer.transform !== 'none') {
    const values = layer.transform.match(/^translate3d\(([^,]+)px,([^,]+)px,0\) scale\(([^)]+)\)$/);
    assert.ok(values, 'invalid aperture transform ' + layer.transform);
    x += Number(values[1]);
    y += Number(values[2]);
    size *= Number(values[3]);
  }
  assert.ok(Number.isFinite(x + y + size) && size > 0, 'invalid aperture geometry');
  return { x, y, size, photo, title, push:page.push };
}

function checkStoryMotion(page, sign, reduced, interrupt) {
  let before = storyFrame(page), reversed = false;
  const samples = [];
  page.wheel(sign * 16);
  page.wait(3000, () => {
    const frame = storyFrame(page);
    if (reduced) {
      assert.ok([frame.photo, frame.title].every(Number.isInteger), 'partial fade in reduced motion');
    } else {
      const distance = Math.hypot(frame.x - before.x, frame.y - before.y);
      assert.ok(distance < height * .14, 'jump in aperture centre ' + distance);
      assert.ok(Math.abs(frame.size - before.size) < height * .12, 'jump in aperture scale');
      assert.ok(Math.abs(frame.photo - before.photo) < .4, 'jump in photo fade');
      assert.ok(Math.abs(frame.title - before.title) < .4, 'jump in heading fade');
    }
    before = frame;
    samples.push(frame);
    // Reverse during the crossfade (after the single cut in reduced motion).
    const handoff = reduced ? frame.photo === Number(sign > 0) : frame.photo > .3 && frame.photo < .7;
    if (interrupt && !reversed && handoff) {
      reversed = true;
      page.wheel(-sign * 16);
    }
  });
  if (interrupt) assert.ok(reversed, 'missed crossfade');
  else if (!reduced) {
    assert.ok(samples.some(frame => frame.push > .4 && frame.push < .9), 'missing 3D approach to the rim');
    for (const key of ['photo', 'title']) {
      const values = samples.map(s => sign > 0 ? s[key] : 1 - s[key]);
      assert.ok(values.some(n => n > .1 && n < .9), 'no transition for ' + key);
      assert.ok(values.every((value, i) => i === 0 || value >= values[i - 1]), key + ' reversed');
    }
  }
}

function suite(fps, reduced = false) {
  const story = storyAt(height, reduced);
  assert.equal(story, height * (reduced ? 380 : 548) / 100, 'unexpected journey height');
  const boot = (start, h, width) => browser({ fps, reduced }, start, h, width);
  // Read landing positions through the chapter buttons, independent of the wheel logic.
  const reference = boot();
  const stops = reference.chapters.map(btn => { btn.onclick(); reference.wait(2500); return reference.y; });
  assert.equal(stops.length, 4);
  assert.ok(stops.every((y, i) => y > (stops[i - 1] || 0) && y < story), 'invalid chapter order');
  const [bean, grind, americano, latte] = stops;
  assert.ok(Math.abs(latte - (story - height)) <= 1, 'dead travel after last chapter');
  let passed = 0, failed = 0;
  function test(label, start, action, expected, { native = false, initialHeight = height, width, hash } = {}) {
    try {
      const page = browser({fps, reduced}, start, initialHeight, width, hash), initial = page.writes;
      action(page);
      page.wait(2500);
      const { y, writes, renders } = page;
      assert.ok(Math.abs(y - expected) <= 1, 'landed at ' + y + ', expected ' + expected);
      if (native) assert.equal(writes, initial, 'app took over native scrolling');
      assert.equal(!!page.node('.stage').inert, expected >= story, 'offscreen stage focusability');
      if (expected >= latte) checkStoryLanding(page, expected >= story);
      if (!expected || expected >= bean) {
        const toys = page.node('.winter').style;
        assert.equal(page.node('.winter').inert, !!expected, 'snowman interactive outside the home scene');
        assert.equal(toys.visibility, expected ? 'hidden' : 'visible', 'holiday decorations on wrong scene');
        assert.equal(Number(toys.opacity), expected ? 0 : 1, 'holiday decorations left mid-transition');
      }
      const i = stops.indexOf(expected);
      if (i >= 0) {
        assert.equal(page.chapters[i].attributes['aria-pressed'], 'true');
        assert.ok(Math.abs(page.shape - i - 1) < .005, 'unfinished morph ' + page.shape);
      } else if (!expected) assert.ok(!page.node('.intro').inert, 'home still inactive');
      page.wait(1000);
      assert.equal(page.y, y, 'moved after settling');
      assert.equal(page.writes, writes, 'scroll feedback loop');
      if (expected >= story) assert.equal(page.renders, renders, 'drawing behind Story while idle');
      passed++;
    } catch (error) {
      console.error('FAIL', fps + 'Hz' + (reduced ? ' reduced' : ''), label, error.message);
      failed++;
    }
  }
  for (const [i, to] of stops.entries()) {
    const from = stops[i - 1] || 0;
    test('short swipe from ' + Math.round(from), from, p => {
      const scroll = [0], morph = [0];
      p.wheel(24);
      p.wait(2200, (y, shape) => {
        scroll.push((y - from) / (to - from));
        morph.push(shape - i);
      });
      if (reduced) assert.ok(morph.every(Number.isInteger), 'animated in reduced motion');
      else { checkMotion(scroll, fps); checkMotion(morph, fps); }
    }, to);
  }
  for (const [sel,effect,duration] of [['.snowman','happy',1450],['.pine','lit',2550]]) {
    for (const scroll of [false, true]) test(sel + (scroll ? ' leave mid-animation' : ' tap twice'), 0, p => {
      const toy = p.node(sel), events = [];
      toy.classList.add = name => events.push('+' + name);
      toy.classList.remove = name => events.push('-' + name);
      toy.onclick();
      p.wait(100);
      toy.onclick();
      assert.deepEqual(events, ['+' + effect], 'repeat tap restarted the effect');
      if (scroll) p.wheel(24);
      p.wait(scroll ? 1100 : duration);
      assert.deepEqual(events, ['+' + effect, '-' + effect], 'effect did not reset');
      toy.onclick();
      assert.equal(events.length, scroll ? 2 : 3, 'wrong interactivity after reset');
    }, scroll ? bean : 0);
  }
  if (!reduced) {
    test('only the tree finale cues one jump', 0, p => {
      const snowman = p.node('.snowman'), events = [];
      snowman.classList.add = name => events.push('+' + name);
      snowman.classList.remove = name => events.push('-' + name);
      const star = animationName => p.node('.starlight').onanimationstart({animationName});
      star('star-glow');
      p.node('.pine').onclick();
      p.wait(1140);
      assert.deepEqual(events, [], 'jumped before the star lit up');
      star('crown');
      snowman.onclick();
      assert.deepEqual(events, ['+happy'], 'tap interrupted the jump');
      p.wait(1500);
      star('star-glow');
      assert.deepEqual(events, ['+happy', '-happy'], 'ambient glow triggered a jump');
    }, 0);
    test('leave before the tree finale', 0, p => {
      p.node('.snowman').classList.add = () => assert.fail('jumped away from home');
      p.node('.pine').onclick();
      p.wheel(24);
      p.wait(1100);
      p.node('.starlight').onanimationstart({animationName:'crown'});
    }, bean);
  }
  test('reverse swipe', grind, p => p.wheel(-24), bean);
  test('return home', bean, p => p.wheel(-24), 0);
  test('one pixel', 0, p => p.wheel(1), 0);
  test('five pixels', 0, p => p.wheel(5), 0);
  test('small reverse noise', grind, p => p.wheel(-5), grind);
  function swipe(p, ...offsets) {
    const start = p.y;
    p.fire('touchstart', { touches: [{clientY: 500}] });
    for (const offset of offsets) {
      p.move(start + offset);
      p.wait(50);
    }
    p.fire('touchend', { touches: [] });
  }
  for (const [from, to] of [[0, bean], [latte, story], [story, latte]]) {
    const sign = Math.sign(to - from);
    test('12px swipe from ' + from, from,
      p => swipe(p, sign * 6, sign * 12, sign * 9), to, { width: 390 });
    test('finger drift on release from ' + from, from,
      p => swipe(p, sign * 120, sign * 110), to, { width: 390 });
    test('deliberate reversal from ' + from, from,
      p => swipe(p, sign * 120, sign * 108), from, { width: 390 });
  }
  if (!reduced) {
    test('resume a glide after slight touch drift', latte, p => {
      p.wheel(12);
      p.wait(320);
      swipe(p, -10);
    }, story, { width: 390 });
    for (const [from, to] of [[0, bean], [latte, story]]) {
      test('toolbar collapses mid-swipe from ' + from, from, p => {
        const control = boot(from, height, 390);
        for (const page of [control, p]) {
          page.fire('touchstart', { touches: [{clientY: 500}] });
          const steps = fps / 5;
          for (let i = 1; i <= steps; i++) {
            page.move(from + 300 * i / steps);
            if (page === p && i === steps) page.resizeViewport(height + 64);
            page.wait(1000 / fps);
          }
          page.fire('touchend', { touches: [] });
        }
        if (from === latte) assert.deepEqual(storyFrame(p), storyFrame(control), 'photo jumped');
        else assert.equal(p.node('.winter').style.opacity, control.node('.winter').style.opacity, 'tree jumped');
      }, to, { width: 390 });
    }
  }
  for (const [from, to] of [[americano, latte], [latte, americano]]) {
    test('keep name and price together from ' + from, from, p => {
      const slides = p.node('.cards').children;
      assert.match(slides[2].innerHTML, /Americano.*฿55/);
      assert.match(slides[3].innerHTML, /Latte.*฿65/);
      p.wheel(Math.sign(to - from) * 12);
      let faded = false;
      p.wait(1600, () => {
        for (const [i, slide] of slides.entries()) {
          if (slide.style.visibility !== 'visible' || !Number(slide.style.opacity)) continue;
          assert.equal(p.chapters[i].attributes['aria-pressed'], 'true', 'stale drink or price');
          if (Number(slide.style.opacity) < 1) faded = true;
        }
      });
      assert.equal(faded, !reduced, 'unexpected drink transition');
      const target = slides[stops.indexOf(to)];
      assert.equal(target.style.visibility, 'visible');
      assert.equal(Number(target.style.opacity), 1);
    }, to, { width: 390 });
  }
  test('trackpad stroke', 0, p => { for (let i = 0; i < 4; i++) p.wheel(6); }, bean);
  test('ordinary wheel', grind, p => p.wheel(320), americano);
  test('interrupt and reverse', 0, p => { p.wheel(320); p.wait(200); p.wheel(-320); }, 0);
  test('short reversal during glide', 0, p => {
    p.wheel(320); p.wait(200);
    const before = p.shape;
    p.wheel(-24);
    if (!reduced) p.wait(500, (_, shape) => {
      assert.ok(shape <= before + .01, 'morph advanced after reversal');
    });
  }, 0);
  test('interrupt and navigate', 0, p => { p.wheel(320); p.wait(200); p.chapters[3].onclick(); }, latte);
  test('hold touch then release', 0, p => {
    p.fire('touchstart', { touches: [{ clientY: 600 }] });
    p.fire('touchmove', { touches: [{ clientY: 576 }] });
    p.move(24);
    p.wait(750);
    assert.equal(p.y, 24, 'moved while touch was held');
    p.fire('touchend', { touches: [], changedTouches: [{ clientY: 576 }] });
  }, bean);
  test('tap during glide', 0, p => {
    p.wheel(24); p.wait(200);
    p.fire('touchstart', { touches: [{ clientY: 600 }] });
    p.fire('touchend', { touches: [] });
  }, bean);
  test('right arrow', bean, p => p.key('ArrowRight'), grind);
  test('left arrow', latte, p => p.key('ArrowLeft'), americano);
  test('down arrow', 0, p => p.key('ArrowDown'), bean);
  test('up arrow', bean, p => p.key('ArrowUp'), 0);
  for (const [label, from, to] of [['enter Story', latte, story], ['leave Story', story, latte]]) {
    const sign = Math.sign(to - from);
    for (const width of [1320, 390]) {
      test(label + ' 16px reveal at ' + width, from,
        p => checkStoryMotion(p, sign, reduced, false), to, { width });
      test(label + ' interrupt reveal at ' + width, from,
        p => checkStoryMotion(p, sign, reduced, true), from, { width });
    }
    test(label + ' with short wheel stroke', from, p => {
      const scroll = [0], writes = p.writes;
      p.wheel(sign * 24);
      p.wait(2200, y => scroll.push((y - from) / (to - from)));
      if (reduced) assert.ok(p.writes - writes <= 1, 'animated in reduced motion');
      else checkMotion(scroll, fps);
    }, to);
    test(label + ' with 240 Hz trackpad', from, p => p.trackpad(sign * 24), to);
    test(label + ' after touch release', from, p => {
      p.fire('touchstart', { touches: [{ clientY: 400 }] });
      for (let step = 1; step <= 4; step++) {
        const offset = sign * step * 6;
        p.fire('touchmove', { touches: [{ clientY: 400 - offset }] });
        p.move(from + offset);
        p.wait(50);
      }
      p.wait(400);
      assert.equal(p.y, from + sign * 24, 'auto-scrolled before touch release');
      p.fire('touchend', { touches: [], changedTouches: [{ clientY: 400 - sign * 24 }] });
    }, to);
    test(label + ' then reverse on trackpad', from, p => {
      p.wheel(sign * 24);
      p.wait(350);
      p.trackpad(-sign * 24);
    }, from);
    test(label + ' then rotate during glide', from, p => {
      p.wheel(sign * 24);
      p.wait(220);
      p.resize(390, true);
      p.wait(2000);
      const rotatedStop = storyAt(390, reduced) - (to === story ? 0 : 390);
      assert.ok(Math.abs(p.y - rotatedStop) <= 1, 'lost destination during rotation');
      p.resize(height);
    }, to);
  }
  test('next into story', latte, p => {
    p.node('#next').onclick();
    const scroll = [0];
    p.wait(180, y => scroll.push((y - latte) / height));
    assert.ok(p.y > latte + 1, 'delayed Story entrance');
    p.wait(1800, y => scroll.push((y - latte) / height));
    if (!reduced) checkMotion(scroll, fps);
  }, story);
  test('full viewport wheel still reveals the photo', latte, p => {
    p.wheel(height);
    const opacity = [];
    p.wait(1300, () => opacity.push(storyFrame(p).photo));
    if (!reduced) assert.ok(opacity.some(a => a > .1 && a < .9), 'cut directly to photo');
    assert.equal(opacity.at(-1), 1);
  }, story, { native: true });
  test('reverse story entrance', latte, p => { p.wheel(24); p.wait(240); p.wheel(-24); }, latte);
  // Undoing a drag before lifting the finger should leave Latte in view.
  // Count only the part crossing back past Latte toward Americano.
  for (const overshoot of [0, 4, 24]) {
    test('touch returns to Latte, overshoot ' + overshoot, latte, p => {
      p.fire('touchstart', { touches: [{ clientY: 400 }] });
      p.move(latte + 24);
      p.wait(180);
      p.move(latte - overshoot);
      p.wait(40);
      p.fire('touchend', { touches: [], changedTouches: [{ clientY: 400 + overshoot }] });
    }, overshoot === 24 ? americano : latte);
  }
  test('history to Story with growing viewport', latte, p => {
    p.location.hash = '#story';
    p.fire('popstate');
    p.wait(220);
    p.resize(980);
    p.wait(2200);
    assert.ok(Math.abs(p.y - storyAt(980, reduced)) <= 1, 'lost history target on resize');
    assert.ok(p.document.activeElement === p.node('.story'), 'Story did not receive focus');
    p.resize(height);
  }, story);
  test('history interrupts Story entrance', latte, p => {
    p.node('#next').onclick();
    p.wait(220);
    p.location.hash = '#bean';
    p.fire('popstate');
    p.wait(2200);
    assert.ok(p.document.activeElement === p.node('.cards').children[0], 'stale focus after navigation');
  }, bean);
  test('left from story', story, p => p.key('ArrowLeft'), latte);
  test('small release before story', latte, p => p.wheel(5), latte);
  test('small release from story', story, p => p.wheel(-5), story);
  // Only the part of the stroke crossing the boundary counts toward a new chapter.
  test('barely cross from story', story + 20, p => p.wheel(-24), story);
  test('cross from story in one event', story + 60, p => p.wheel(-84), latte);
  test('cross from story in seven events', story + 60, p => {
    for (let i = 0; i < 7; i++) p.wheel(-12);
  }, latte);
  test('native down', story, p => p.wheel(160), story + 160, { native: true });
  test('native up', story + 640, p => p.wheel(-480), story + 160, { native: true });
  test('left while reading', story + 120, p => p.key('ArrowLeft'), story + 120, { native: true });
  test('resize while reading', storyAt(390, reduced) + 120, p => p.resize(height), story + 120,
    { initialHeight: 390 });
  for (const offset of [0, 60]) {
    test('rotate while reading at +' + offset, story + offset, p => {
      p.resize(375, true);
      p.wait(500);
      assert.ok(Math.abs(p.y - storyAt(375, reduced) - offset) <= 1, 'lost Story position on shrink');
      p.resize(height);
    }, story + offset);
  }
  for (const [id, start, end, target] of [[2, 0, story, '.story'], [0, story + height, 0, '.intro']]) {
    test(target + ' link', start, p => {
      p.links[id].onclick({ preventDefault: noop });
      p.wait(2200);
      assert.equal(p.location.hash, p.links[id].hash);
      assert.ok(p.document.activeElement === p.node(target), 'target did not receive focus');
    }, end);
  }
  test('history to lab', story, p => {
    p.location.hash = '#bean';
    p.fire('popstate');
    p.wait(2200);
    assert.ok(p.document.activeElement === p.node('.cards').children[0], 'lab did not receive focus');
  }, bean);
  test('direct Latte link then short swipe', 0, p => {
    assert.ok(Math.abs(p.y - latte) <= 1, 'did not start at Latte');
    assert.equal(p.chapters[3].attributes['aria-pressed'], 'true');
    p.wheel(16);
  }, story, {hash: '#latte'});
  console.log(fps + 'Hz' + (reduced ? ' reduced motion' : ''), passed + '/' + (passed + failed) + ' passed');
  if (failed) process.exitCode = 1;
}

for (const fps of [30, 60, 120]) suite(fps);
suite(60, true);
