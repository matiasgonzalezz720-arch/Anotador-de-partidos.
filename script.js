const STORAGE_KEY = 'matchAnnotatorHistory';
const PLAYER_RANKINGS_KEY = 'matchAnnotatorPlayerRankings';
let matches = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let importedRankings = JSON.parse(localStorage.getItem(PLAYER_RANKINGS_KEY) || 'null');
let liveSeconds = 0;
let timerId = null;
let liveEvents = [];

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const splitNames = value => value.split(',').map(x => x.trim()).filter(Boolean);

document.querySelectorAll('.nav-btn').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.nav-btn').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.view').forEach(x => x.classList.remove('active'));
  btn.classList.add('active');
  $(btn.dataset.view).classList.add('active');
  if (btn.dataset.view === 'stats') renderStats();
  if (btn.dataset.view === 'matches') renderMatches();
}));

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(matches)); }

$('matchDate').value = new Date().toISOString().slice(0, 10);

$('matchForm').addEventListener('submit', e => {
  e.preventDefault();
  const homeScorers = splitNames($('homeScorers').value);
  const awayScorers = splitNames($('awayScorers').value);
  const homeAssists = splitNames($('homeAssists').value);
  const awayAssists = splitNames($('awayAssists').value);
  const match = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    date: $('matchDate').value,
    competition: $('competition').value.trim(),
    status: $('matchStatus').value,
    homeTeam: $('homeTeam').value.trim(),
    awayTeam: $('awayTeam').value.trim(),
    homeScore: Number($('homeScore').value),
    awayScore: Number($('awayScore').value),
    homeScorers, awayScorers, homeAssists, awayAssists
  };
  matches.push(match);
  save();
  e.target.reset();
  $('matchDate').value = new Date().toISOString().slice(0, 10);
  $('homeScore').value = 0;
  $('awayScore').value = 0;
  alert('Partido guardado.');
  renderMatches();
});

function formatDate(date) {
  if (!date) return '';
  const [y,m,d] = date.split('-');
  return `${d}/${m}/${y}`;
}

function renderMatches() {
  const q = $('matchSearch').value.toLowerCase();
  const filtered = [...matches].reverse().filter(m =>
    [m.homeTeam, m.awayTeam, m.competition].join(' ').toLowerCase().includes(q));
  $('matchesTable').innerHTML = filtered.length ? filtered.map(m => `
    <tr>
      <td>${esc(formatDate(m.date))}</td>
      <td>${esc(m.competition)}</td>
      <td>${esc(m.homeTeam)} vs ${esc(m.awayTeam)}</td>
      <td><strong>${m.homeScore} - ${m.awayScore}</strong></td>
      <td><span class="badge">${esc(m.status)}</span></td>
      <td><button class="btn danger" onclick="deleteMatch('${m.id}')">Eliminar</button></td>
    </tr>`).join('') : '<tr><td colspan="6" class="empty">No hay partidos guardados.</td></tr>';
}

function deleteMatch(id) {
  if (!confirm('¿Eliminar este partido?')) return;
  matches = matches.filter(m => m.id !== id);
  save();
  renderMatches();
  renderStats();
}

const TXT_STORAGE_PREFIX = 'matchAnnotatorTxt';

  function normalizeImportKey(value) {
    return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
  }

  function parseTxtFields(text) {
    const fields = {};
    text.split(/\r?\n/).forEach(line => {
      const match = line.match(/^\s*([^:=]+?)\s*[:=]\s*(.*?)\s*$/);
      if (match) fields[normalizeImportKey(match[1])] = match[2];
    });
    return fields;
  }

  function setInputValue(id, value) {
    if (value !== undefined && value !== null && $(id)) $(id).value = value;
  }

  function applyNewImport(text) {
    let data = null;
    try {
      const parsed = JSON.parse(text);
      if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
        data = {};
        Object.entries(parsed).forEach(([key, value]) => { data[normalizeImportKey(key)] = value; });
      }
    } catch (_) {}

    if (!data) data = parseTxtFields(text);
    const fieldMap = {
      matchDate: ['fecha', 'matchdate', 'date'],
      competition: ['competicion', 'competition'],
      matchStatus: ['estado', 'status', 'matchstatus'],
      homeTeam: ['equipolocal', 'local', 'hometeam'],
      homeScore: ['goleslocal', 'resultadolocal', 'homescore'],
      homeScorers: ['goleadoreslocal', 'homescorers'],
      awayTeam: ['equipovisitante', 'visitante', 'awayteam'],
      awayScore: ['golesvisitante', 'resultadovisitante', 'awayscore'],
      awayScorers: ['goleadoresvisitante', 'awayscorers'],
      homeAssists: ['asistenteslocal', 'homeassists'],
      awayAssists: ['asistentesvisitante', 'awayassists']
    };
    Object.entries(fieldMap).forEach(([id, keys]) => {
      const key = keys.find(candidate => data[candidate] !== undefined || data[normalizeImportKey(candidate)] !== undefined);
      if (key) setInputValue(id, data[key] ?? data[normalizeImportKey(key)]);
    });
  }

  function applyLiveImport(text) {
    let data = null;
    try {
      const parsed = JSON.parse(text);
      if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
        data = {};
        Object.entries(parsed).forEach(([key, value]) => { data[normalizeImportKey(key)] = value; });
      }
    } catch (_) {}
    if (!data) data = parseTxtFields(text);
    const aliases = {
      liveHome: ['equipolocal', 'local', 'livehome', 'hometeam'],
      liveAway: ['equipovisitante', 'visitante', 'liveaway', 'awayteam'],
      liveDuration: ['minutostotales', 'duracion', 'liveduration', 'duration']
    };
    Object.entries(aliases).forEach(([id, keys]) => {
      const key = keys.find(candidate => data[candidate] !== undefined);
      if (key) setInputValue(id, data[key]);
    });

    const get = names => names.find(name => data[name] !== undefined);
    const homeCount = Number(data[get(['goleslocal', 'resultadolocal', 'homescore'])] ?? 0);
    const awayCount = Number(data[get(['golesvisitante', 'resultadovisitante', 'awayscore'])] ?? 0);
    const homeScorers = splitNames(String(data[get(['goleadoreslocal', 'homescorers'])] ?? ''));
    const awayScorers = splitNames(String(data[get(['goleadoresvisitante', 'awayscorers'])] ?? ''));
    const homeAssists = splitNames(String(data[get(['asistenteslocal', 'homeassists'])] ?? ''));
    const awayAssists = splitNames(String(data[get(['asistentesvisitante', 'awayassists'])] ?? ''));
    const homeMinutes = splitNames(String(data[get(['minutoslocal', 'minutogoleslocal'])] ?? '')).map(Number);
    const awayMinutes = splitNames(String(data[get(['minutosvisitante', 'minutogolesvisitante'])] ?? '')).map(Number);

    liveEvents = [];
    for (let i = 0; i < homeCount; i++) {
      liveEvents.push({ minute: homeMinutes[i] || i + 1, scorer: homeScorers[i] || '', assist: homeAssists[i] || '', team: 'home' });
    }
    for (let i = 0; i < awayCount; i++) {
      liveEvents.push({ minute: awayMinutes[i] || i + 1, scorer: awayScorers[i] || '', assist: awayAssists[i] || '', team: 'away' });
    }
    renderLiveEvents();
    syncLiveNames();
  }

  function applyStatsImport(text) {
    const markdownRankings = parsePlayerRankings(text);
    if (markdownRankings.scorers.length || markdownRankings.assists.length) {
      importedRankings = markdownRankings;
      localStorage.setItem(PLAYER_RANKINGS_KEY, JSON.stringify(importedRankings));
      renderStats();
      alert(`Se importaron ${importedRankings.scorers.length} goleadores y ${importedRankings.assists.length} asistentes.`);
      return;
    }
    let data = null;
    try {
      const parsed = JSON.parse(text);
      if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
        data = {};
        Object.entries(parsed).forEach(([key, value]) => { data[normalizeImportKey(key)] = value; });
      }
    } catch (_) {}
    if (!data) data = parseTxtFields(text);
    const teamA = data[getFirstKey(data, ['equipoa', 'teama', 'team1'])];
    const teamB = data[getFirstKey(data, ['equipob', 'teamb', 'team2'])];
    if (teamA) {
      const optionA = [...$('h2hA').options].find(option => option.value === String(teamA));
      if (optionA) $('h2hA').value = String(teamA);
    }
    if (teamB) {
      const optionB = [...$('h2hB').options].find(option => option.value === String(teamB));
      if (optionB) $('h2hB').value = String(teamB);
    }
    renderH2H();
  }

  function parsePlayerRankings(text) {
    const rankings = { scorers: [], assists: [] };
    let section = '';
    text.split(/\r?\n/).forEach(line => {
      const heading = line.trim();
      if (/GOLEADORES/i.test(heading)) section = 'scorers';
      if (/ASISTIDOR/i.test(heading)) section = 'assists';
      if (!line.includes('|') || !section) return;
      const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
      if (cells.length !== 4 || !/^\d+$/.test(cells[0]) || !/^\d+$/.test(cells[3])) return;
      rankings[section].push({
        name: cells[1],
        team: cells[2],
        value: Number(cells[3])
      });
    });
    return rankings;
  }

  function getFirstKey(data, names) {
    return names.find(name => data[name] !== undefined);
  }

  function applyMatchesImport(text) {
    let imported = [];
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        imported = parsed.filter(x => x && typeof x === 'object').map((match, index) => {
          const m = { ...match };
          Object.entries(match).forEach(([key, value]) => { m[normalizeImportKey(key)] = value; });
          return {
            id: m.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + index)),
            date: m.date || m.fecha || '',
            competition: m.competition || m.competicion || '',
            status: m.status || m.estado || 'Finalizado',
            homeTeam: m.homeTeam || m.hometeam || m.equipolocal || m.local || '',
            awayTeam: m.awayTeam || m.awayteam || m.equipovisitante || m.visitante || '',
            homeScore: Number(m.homeScore ?? m.homescore ?? m.goleslocal ?? m.resultadolocal ?? 0),
            awayScore: Number(m.awayScore ?? m.awayscore ?? m.golesvisitante ?? m.resultadovisitante ?? 0),
            homeScorers: Array.isArray(m.homeScorers) ? m.homeScorers : splitNames(m.homeScorers || m.homescorers || m.goleadoreslocal || ''),
            awayScorers: Array.isArray(m.awayScorers) ? m.awayScorers : splitNames(m.awayScorers || m.awayscorers || m.goleadoresvisitante || ''),
            homeAssists: Array.isArray(m.homeAssists) ? m.homeAssists : splitNames(m.homeAssists || m.homeassists || m.asistenteslocal || ''),
            awayAssists: Array.isArray(m.awayAssists) ? m.awayAssists : splitNames(m.awayAssists || m.awayassists || m.asistentesvisitante || '')
          };
        });
      }
    } catch (_) {}

    if (!imported.length) {
      const fields = parseTxtFields(text);
      if (fields[normalizeImportKey('Equipo local')] || fields.equipolocal) {
        const getField = names => names.find(name => fields[name] !== undefined);
        const homeTeam = fields[getField(['equipolocal', 'local', 'hometeam'])];
        const awayTeam = fields[getField(['equipovisitante', 'visitante', 'awayteam'])];
        if (homeTeam || awayTeam) {
          imported.push({
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            date: fields[getField(['fecha', 'date'])] || '',
            competition: fields[getField(['competicion', 'competition'])] || '',
            status: fields[getField(['estado', 'status'])] || 'Finalizado',
            homeTeam: homeTeam || '',
            awayTeam: awayTeam || '',
            homeScore: Number(fields[getField(['goleslocal', 'resultadolocal', 'homescore'])] ?? 0),
            awayScore: Number(fields[getField(['golesvisitante', 'resultadovisitante', 'awayscore'])] ?? 0),
            homeScorers: splitNames(fields[getField(['goleadoreslocal', 'homescorers'])] || ''),
            awayScorers: splitNames(fields[getField(['goleadoresvisitante', 'awayscorers'])] || ''),
            homeAssists: splitNames(fields[getField(['asistenteslocal', 'homeassists'])] || ''),
            awayAssists: splitNames(fields[getField(['asistentesvisitante', 'awayassists'])] || '')
          });
        }
      }
    }

    if (!imported.length) {
      let round = '';
      text.split(/\r?\n/).forEach(line => {
        const trimmed = line.trim();
        const roundMatch = trimmed.match(/^\*\s*fecha\s*(\d+)/i);
        if (roundMatch) { round = roundMatch[1]; return; }
        const match = trimmed.match(/^(.+?)\s+(\d+)\s*-\s*(\d+)\s+(.+)$/);
        if (!match) return;
        imported.push({
          id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${imported.length}`,
          date: '',
          competition: round ? `Discord - fecha ${round.padStart(2, '0')}` : 'Discord',
          status: 'Finalizado',
          homeTeam: match[1].trim(),
          awayTeam: match[4].trim(),
          homeScore: Number(match[2]),
          awayScore: Number(match[3]),
          homeScorers: [], awayScorers: [], homeAssists: [], awayAssists: []
        });
      });
    }
    if (!imported.length) {
      alert('No se encontraron partidos compatibles en el archivo.');
      return;
    }
    const signatures = new Set(matches.map(m => `${m.competition}|${m.homeTeam}|${m.awayTeam}|${m.homeScore}-${m.awayScore}`));
    const newMatches = imported.filter(m => !signatures.has(`${m.competition}|${m.homeTeam}|${m.awayTeam}|${m.homeScore}-${m.awayScore}`));
    if (!newMatches.length) {
      alert('Los partidos de este archivo ya están guardados.');
      return;
    }
    matches = matches.concat(newMatches);
    save();
    renderMatches();
    renderStats();
    alert(`${newMatches.length} partido(s) importado(s).`);
  }

  function setupTxtImport(viewKey) {
    const input = $(`txt-${viewKey}-input`);
    const output = $(`txt-${viewKey}-output`);
    const name = $(`txt-${viewKey}-name`);
    const clear = $(`txt-${viewKey}-clear`);
    const storageKey = `${TXT_STORAGE_PREFIX}-${viewKey}`;

    function renderSaved() {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved && saved.text) {
        output.textContent = saved.text;
        name.textContent = `Archivo: ${saved.name}`;
      } else {
        output.textContent = 'No hay contenido importado.';
        name.textContent = '';
      }
    }

    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.txt')) {
        alert('Selecciona únicamente un archivo .txt.');
        input.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        localStorage.setItem(storageKey, JSON.stringify({ name: file.name, text }));
        renderSaved();
        if (viewKey === 'new') applyNewImport(text);
        if (viewKey === 'live') applyLiveImport(text);
        if (viewKey === 'matches') applyMatchesImport(text);
        if (viewKey === 'stats') applyStatsImport(text);
      };
      reader.readAsText(file);
    });

    clear.addEventListener('click', () => {
      localStorage.removeItem(storageKey);
      input.value = '';
      renderSaved();
    });
    renderSaved();
  }

  ['live', 'new', 'matches', 'stats'].forEach(setupTxtImport);

$('matchSearch').addEventListener('input', renderMatches);
$('clearHistory').addEventListener('click', () => {
  if (!matches.length || !confirm('¿Borrar todo el historial? Esta acción no se puede deshacer.')) return;
  matches = [];
  save();
  renderMatches();
  renderStats();
});

function teams() { return [...new Set(matches.flatMap(m => [m.homeTeam, m.awayTeam].filter(Boolean)))].sort(); }

function countNames(values) {
  const result = {};
  values.flat().forEach(name => { if (name) result[name] = (result[name] || 0) + 1; });
  return Object.entries(result).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]));
}

function renderStats() {
  const allTeams = teams();
  const currentA = $('h2hA').value;
  const currentB = $('h2hB').value;
  $('h2hA').innerHTML = allTeams.map(t => `<option>${esc(t)}</option>`).join('');
  $('h2hB').innerHTML = allTeams.map(t => `<option>${esc(t)}</option>`).join('');
  if (allTeams.includes(currentA)) $('h2hA').value = currentA;
  if (allTeams.includes(currentB)) $('h2hB').value = currentB;
  if (allTeams.length > 1 && !allTeams.includes(currentB)) $('h2hB').selectedIndex = 1;

  $('statMatches').textContent = matches.length;
  $('statGoals').textContent = matches.reduce((n,m) => n + m.homeScore + m.awayScore, 0);
  $('statTeams').textContent = allTeams.length;

  const scorers = importedRankings?.scorers?.length
    ? importedRankings.scorers.map(player => [player.name, player.value])
    : countNames(matches.flatMap(m => [m.homeScorers || [], m.awayScorers || []]));
  const assists = importedRankings?.assists?.length
    ? importedRankings.assists.map(player => [player.name, player.value])
    : countNames(matches.flatMap(m => [m.homeAssists || [], m.awayAssists || []]));
  $('scorersTable').innerHTML = scorers.length ? scorers.map(([n,c]) => `<tr><td>${esc(n)}</td><td>${c}</td></tr>`).join('') : '<tr><td colspan="2" class="empty">Sin datos</td></tr>';
  $('assistsTable').innerHTML = assists.length ? assists.map(([n,c]) => `<tr><td>${esc(n)}</td><td>${c}</td></tr>`).join('') : '<tr><td colspan="2" class="empty">Sin datos</td></tr>';
  renderH2H();
}

function renderH2H() {
  const a = $('h2hA').value;
  const b = $('h2hB').value;
  if (!a || !b) { $('h2hResult').textContent = 'Registra partidos para ver el historial.'; return; }
  if (a === b) { $('h2hResult').textContent = 'Selecciona dos equipos diferentes.'; return; }
  const games = matches.filter(m => [m.homeTeam,m.awayTeam].includes(a) && [m.homeTeam,m.awayTeam].includes(b));
  let wa = 0, wb = 0, draws = 0, ga = 0, gb = 0;
  games.forEach(m => {
    const aHome = m.homeTeam === a;
    const aGoals = aHome ? m.homeScore : m.awayScore;
    const bGoals = aHome ? m.awayScore : m.homeScore;
    ga += aGoals; gb += bGoals;
    if (aGoals > bGoals) wa++; else if (bGoals > aGoals) wb++; else draws++;
  });
  $('h2hResult').innerHTML = `<strong>${esc(a)} vs ${esc(b)}</strong><br>${games.length} partidos · ${wa} victorias ${esc(a)} · ${draws} empates · ${wb} victorias ${esc(b)} · Goles ${ga}-${gb}`;
}
$('h2hA').addEventListener('change', renderH2H);
$('h2hB').addEventListener('change', renderH2H);

function syncLiveNames() {
  $('liveHomeName').textContent = $('liveHome').value || 'Local';
  $('liveAwayName').textContent = $('liveAway').value || 'Visitante';
  const team = $('eventTeam');
  team.options[0].textContent = $('liveHome').value || 'Local';
  team.options[1].textContent = $('liveAway').value || 'Visitante';
}
$('liveHome').addEventListener('input', syncLiveNames);
$('liveAway').addEventListener('input', syncLiveNames);

function updateTimer() {
  const minutes = Math.floor(liveSeconds / 60).toString().padStart(2,'0');
  const seconds = (liveSeconds % 60).toString().padStart(2,'0');
  $('timer').textContent = `${minutes}:${seconds}`;
}
$('timerToggle').addEventListener('click', () => {
  if (timerId) {
    clearInterval(timerId); timerId = null; $('timerToggle').textContent = 'Iniciar';
  } else {
    timerId = setInterval(() => { liveSeconds++; updateTimer(); }, 1000);
    $('timerToggle').textContent = 'Pausar';
  }
});
$('timerReset').addEventListener('click', () => {
  clearInterval(timerId); timerId = null; liveSeconds = 0; updateTimer(); $('timerToggle').textContent = 'Iniciar';
});

function renderLiveEvents() {
  const home = liveEvents.filter(x => x.team === 'home').length;
  const away = liveEvents.filter(x => x.team === 'away').length;
  $('liveHomeScore').textContent = home;
  $('liveAwayScore').textContent = away;
  $('liveEvents').innerHTML = liveEvents.length ? [...liveEvents].reverse().map(e =>
    `<div>${e.minute}' · ${esc(e.team === 'home' ? $('liveHome').value : $('liveAway').value)} · ${esc(e.scorer)}${e.assist ? ' (Asist. ' + esc(e.assist) + ')' : ''}</div>`).join('') : '<span>Aún no hay goles.</span>';
}
$('addGoal').addEventListener('click', () => {
  liveEvents.push({
    minute: Number($('eventMinute').value),
    scorer: $('eventScorer').value.trim(),
    assist: $('eventAssist').value.trim(),
    team: $('eventTeam').value
  });
  $('eventScorer').value = ''; $('eventAssist').value = '';
  renderLiveEvents();
});
$('undoGoal').addEventListener('click', () => { liveEvents.pop(); renderLiveEvents(); });
$('saveLive').addEventListener('click', () => {
  const homeTeam = $('liveHome').value.trim();
  const awayTeam = $('liveAway').value.trim();
  if (!homeTeam || !awayTeam) return alert('Introduce ambos equipos.');
  matches.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    date: new Date().toISOString().slice(0,10),
    competition: 'Partido en vivo',
    status: 'Finalizado',
    homeTeam, awayTeam,
    homeScore: liveEvents.filter(x => x.team === 'home').length,
    awayScore: liveEvents.filter(x => x.team === 'away').length,
    homeScorers: liveEvents.filter(x => x.team === 'home').map(x => x.scorer).filter(Boolean),
    awayScorers: liveEvents.filter(x => x.team === 'away').map(x => x.scorer).filter(Boolean),
    homeAssists: liveEvents.filter(x => x.team === 'home').map(x => x.assist).filter(Boolean),
    awayAssists: liveEvents.filter(x => x.team === 'away').map(x => x.assist).filter(Boolean)
  });
  save();
  liveEvents = [];
  renderLiveEvents();
  alert('Partido guardado.');
  renderMatches();
  renderStats();
});

renderMatches();
renderStats();
