(function () {
  const { chapters, originals, assets } = window.lessonAssets;
  const root = document.querySelector('main');
  const navigation = document.querySelector('#chapters');
  const search = document.querySelector('#search');
  let chapter = 'all';
  let kind = 'all';
  let cancelPlayback = () => {};

  function element(tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content) node.textContent = content;
    return node;
  }

  function link(label, href, cls) {
    const node = element('a', cls, label);
    node.href = href;
    return node;
  }

  function button(label, callback, cls) {
    const node = element('button', cls, label);
    node.type = 'button';
    node.addEventListener('click', callback);
    return node;
  }

  function setFilters() {
    navigation.querySelectorAll('button').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.chapter === chapter);
    });
    document.querySelectorAll('[data-kind]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.kind === kind);
    });
  }

  function gallery() {
    cancelPlayback();
    document.body.classList.remove('detail');
    setFilters();
    root.replaceChildren();
    const query = search.value.trim().toLowerCase();
    let found = 0;
    for (const { number, name } of chapters) {
      if (chapter !== 'all' && chapter !== String(number)) continue;
      const items = kind === 'original' ? originals[number] : assets[number];
      const shown = items.filter(item => {
        return (kind !== 'animation' || item.controls) &&
          (!query || [item.id, item.title, item.caption, name].join(' ').toLowerCase().includes(query));
      });
      if (!shown.length) continue;
      found += shown.length;
      const section = element('section', 'chapter');
      const title = element('h2', '', '第 ' + number + ' 讲  ' + name);
      title.append(element('small', '', shown.length + (kind === 'original' ? ' 张原图' : ' 项')));
      section.append(title);
      const grid = element('div', 'grid');
      shown.forEach(item => {
        const card = element('article', 'card');
        const thumbnail = link('', kind === 'original' ? item.path : '#' + item.id, 'thumbnail');
        if (kind === 'original') thumbnail.target = '_blank';
        const img = element('img');
        img.src = kind === 'original' ? item.path : item.svgPath;
        img.alt = item.title;
        img.loading = 'lazy';
        thumbnail.append(img);
        const meta = element('div', 'meta');
        const id = element('span', 'asset-id', item.id || '讲义原图');
        const heading = element('h3', '', item.title);
        const actions = element('div', 'actions');
        if (kind === 'original') actions.append(link('查看原图 ↗', item.path, 'card-link'));
        else {
          if (item.controls) actions.append(link('播放 / 交互 →', '#' + item.id, 'card-link'));
          else actions.append(link('查看图 →', '#' + item.id, 'card-link'));
          const dl = link('SVG ↓', item.svgPath, 'secondary');
          dl.download = item.id + '.svg';
          actions.append(dl);
        }
        meta.append(id, heading, actions);
        card.append(thumbnail, meta);
        grid.append(card);
      });
      section.append(grid);
      root.append(section);
    }
    const count = document.querySelector('#count');
    count.textContent = '显示 ' + found + (kind === 'original' ? ' 张' : ' 项');
    if (!found) root.append(element('p', 'empty', '没有匹配的资产。可尝试用编号或更短的关键词搜索。'));
  }

  function detail(item) {
    cancelPlayback();
    document.body.classList.add('detail');
    root.replaceChildren();
    const toolbar = element('div', 'detail-head');
    toolbar.append(link('← 返回图册', '#', 'secondary'));
    const paragraph = element('h2', '', item.id + '  ' + item.title);
    toolbar.append(paragraph);
    const download = link('下载讲义用 SVG ↓', item.svgPath, 'secondary');
    download.download = item.id + '.svg';
    toolbar.append(download);
    const figure = element('div', 'figure');
    root.append(toolbar);
    if (!item.controls) {
      const img = element('img');
      img.src = item.svgPath;
      img.alt = item.title;
      figure.append(img);
      root.append(figure);
      return;
    }
    const inputs = {};
    const values = {};
    const initial = {};
    const outputs = {};
    const controlBar = element('fieldset', 'controls');
    controlBar.append(element('legend', '', '演示控制'));
    for (const [key, config] of Object.entries(item.controls)) {
      const label = element('label', 'control');
      const head = element('span', 'control-label', config.label);
      const output = element('output');
      head.append(output);
      let input;
      if (config.kind === 'select') {
        input = element('select');
        config.options.forEach((name, i) => {
          const option = element('option', '', name);
          option.value = i;
          input.append(option);
        });
      } else {
        input = element('input');
        input.type = 'range';
        input.min = config.min;
        input.max = config.max;
        input.step = config.step;
      }
      input.value = config.value;
      input.setAttribute('aria-label', config.label);
      input.addEventListener('input', () => { stop(); update(); });
      initial[key] = config.value;
      inputs[key] = input;
      outputs[key] = output;
      label.append(head, input);
      controlBar.append(label);
    }
    let token = 0;
    let running = false;
    let raf = 0;
    const actions = element('div', 'demo-actions');
    const play = (item.play || item.action) ? button(item.action?.label || '播放', () => {
      if (running) {
        stop();
        return;
      }
      if (item.action) move(item.action);
      else animate(item.play);
    }, 'primary') : null;
    if (play) actions.append(play);
    actions.append(button('重置', () => {
      stop();
      for (const [key, value] of Object.entries(initial)) inputs[key].value = value;
      update();
    }, 'secondary'));
    controlBar.append(actions);
    root.append(controlBar, figure);
    function update() {
      for (const [key, input] of Object.entries(inputs)) {
        values[key] = Number(input.value);
        const config = item.controls[key];
        outputs[key].textContent = config.kind === 'range' ? input.value : '';
      }
      figure.innerHTML = item.draw(values);
    }
    function stop() {
      running = false;
      token++;
      cancelAnimationFrame(raf);
      if (play) play.textContent = item.action?.label || '播放';
    }
    function run(duration, callback) {
      stop();
      running = true;
      const id = token;
      play.textContent = '暂停';
      let start;
      let last = -Infinity;
      function frame(now) {
        if (token !== id) return;
        if (start === undefined) start = now;
        const time = Math.min(1, (now - start) / duration);
        if (now - last > 48 || time === 1) {
          const changed = callback(time);
          if (changed || time === 0) update();
          last = now;
        }
        if (time === 1) stop();
        else raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    function animate(spec) {
      const config = item.controls[spec.key];
      const input = inputs[spec.key];
      const stages = spec.sequence || config.options?.map((_, i) => i);
      run(spec.duration, t => {
        const lo = spec.min ?? config.min, hi = spec.max ?? config.max;
        const next = stages ? stages[Math.min(stages.length - 1, Math.floor(t * stages.length))] : lo + (hi - lo) * t;
        const previous = input.value;
        input.value = next;
        return input.value !== previous;
      });
    }
    function move(spec) {
      const starts = Object.fromEntries(Object.keys(spec.values).map(key => [key, Number(inputs[key].value)]));
      run(spec.duration, t => {
        const eased = 1 - (1 - t) ** 3;
        for (const [key, goal] of Object.entries(spec.values)) inputs[key].value = starts[key] + eased * (goal - starts[key]);
        return true;
      });
    }
    update();
    cancelPlayback = stop;
  }

  const all = Object.values(assets).flat();
  function route() {
    const id = location.hash.slice(1);
    const item = all.find(v => v.id === id);
    if (item) {
      detail(item);
      window.scrollTo(0, 0);
    } else gallery();
  }

  [['all', '全部讲次'], ...chapters.map(({number}) => [String(number), '第 ' + number + ' 讲'])].forEach(([id, title]) => {
    const tab = button(title, () => { chapter = id; gallery(); });
    tab.dataset.chapter = id;
    navigation.append(tab);
  });
  document.querySelectorAll('[data-kind]').forEach(btn => {
    btn.addEventListener('click', () => { kind = btn.dataset.kind; gallery(); });
  });
  search.addEventListener('input', gallery);
  window.addEventListener('hashchange', route);
  route();
})();

