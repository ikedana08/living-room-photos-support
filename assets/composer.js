// Builds the docker-compose.yml (and the matching `docker run` line) from the form on the setup page,
// so people only type their folder paths instead of editing YAML.
(function () {
  const form = document.getElementById('lrp-form');
  if (!form) return;

  const IMAGE = 'ghcr.io/ikedana08/living-room-photos-server:latest';
  const EXAMPLES = {
    ugreen: '/volume1/Photos',
    synology: '/volume1/photo',
    qnap: '/share/Multimedia',
    other: '/volume1/Photos',
  };

  const folderList = document.getElementById('lrp-folders');
  const nameInput = document.getElementById('lrp-name');
  const tzInput = document.getElementById('lrp-tz');
  const composeOut = document.getElementById('lrp-compose');
  const runOut = document.getElementById('lrp-run');
  const problems = document.getElementById('lrp-problems');

  try {
    tzInput.value = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo';
  } catch (_) {
    tzInput.value = 'Asia/Tokyo';
  }

  const nas = () => (form.querySelector('input[name="lrp-nas"]:checked') || {}).value || 'other';

  function addFolder(value) {
    const row = document.createElement('div');
    row.className = 'lrp-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'lrp-folder';
    input.spellcheck = false;
    input.autocapitalize = 'off';
    input.value = value || '';
    input.placeholder = '例：' + EXAMPLES[nas()];
    input.setAttribute('aria-label', '写真・動画のフォルダの場所');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'chip-btn';
    remove.textContent = '削除';
    remove.setAttribute('aria-label', 'このフォルダを削除');
    remove.addEventListener('click', () => {
      row.remove();
      if (!folderList.children.length) addFolder('');
      update();
    });
    row.append(input, remove);
    folderList.append(row);
    return input;
  }

  // JSON strings are valid YAML double-quoted strings.
  const yamlString = (s) => JSON.stringify(s);
  const shellQuote = (s) => "'" + s.replace(/'/g, "'\\''") + "'";

  function update() {
    const issues = [];
    const inputs = [...folderList.querySelectorAll('.lrp-folder')];
    inputs.forEach((i) => (i.placeholder = '例：' + EXAMPLES[nas()]));
    const seen = new Set();
    const folders = [];
    for (const input of inputs) {
      const raw = input.value.trim().replace(/\/+$/, '');
      input.classList.remove('lrp-bad');
      if (!raw) continue;
      let bad = '';
      if (!raw.startsWith('/')) bad = '「/」で始まる場所を入れてください（例：' + EXAMPLES[nas()] + '）。';
      else if (/[:"\\]/.test(raw)) bad = '場所に「:」「"」「\\」は使えません。';
      else if (seen.has(raw)) bad = '同じフォルダが 2 回入っています。';
      if (bad) {
        input.classList.add('lrp-bad');
        issues.push(raw + '：' + bad);
        continue;
      }
      seen.add(raw);
      folders.push(raw);
    }
    if (!folders.length) folders.push(EXAMPLES[nas()]);

    const mounts = folders.map((f, i) => f + ':/media/folder' + (i + 1) + ':ro');
    const name = nameInput.value.trim();
    const tz = tzInput.value.trim() || 'Asia/Tokyo';

    const env = ['      TZ: ' + yamlString(tz)];
    if (name) env.push('      SERVER_NAME: ' + yamlString(name));
    composeOut.textContent = [
      'services:',
      '  living-room-photos:',
      '    image: ' + IMAGE,
      '    restart: unless-stopped',
      '    network_mode: host',
      '    environment:',
      ...env,
      '    volumes:',
      ...mounts.map((m) => '      - ' + yamlString(m)),
      '      - living-room-photos-data:/data',
      'volumes:',
      '  living-room-photos-data:',
      '',
    ].join('\n');

    const run = ['sudo docker run -d --name living-room-photos --restart unless-stopped --network host'];
    run.push('-e ' + shellQuote('TZ=' + tz));
    if (name) run.push('-e ' + shellQuote('SERVER_NAME=' + name));
    mounts.forEach((m) => run.push('-v ' + shellQuote(m)));
    run.push('-v living-room-photos-data:/data', IMAGE);
    runOut.textContent = run.join(' ');

    problems.textContent = issues.join('\n');
    problems.hidden = !issues.length;
    // Don't hand out a file that silently leaves out a folder the person typed.
    for (const id of ['lrp-copy-compose', 'lrp-download', 'lrp-copy-run']) {
      document.getElementById(id).disabled = issues.length > 0;
    }
    document.querySelectorAll('.lrp-nas-only').forEach((el) => {
      el.hidden = el.dataset.nas !== nas();
    });
  }

  function flash(button, text) {
    const old = button.textContent;
    button.textContent = text;
    setTimeout(() => (button.textContent = old), 1500);
  }

  async function copy(button, text) {
    try {
      await navigator.clipboard.writeText(text);
      flash(button, 'コピーしました');
    } catch (_) {
      flash(button, 'コピーできませんでした');
    }
  }

  document.getElementById('lrp-add').addEventListener('click', () => {
    addFolder('').focus();
    update();
  });
  document.getElementById('lrp-copy-compose').addEventListener('click', (e) => copy(e.target, composeOut.textContent));
  document.getElementById('lrp-copy-run').addEventListener('click', (e) => copy(e.target, runOut.textContent));
  document.getElementById('lrp-download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([composeOut.textContent], { type: 'text/yaml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'docker-compose.yml';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());

  addFolder('');
  form.hidden = false;
  update();
})();
