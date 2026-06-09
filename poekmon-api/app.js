const API_BASE = 'https://pokeapi.co/api/v2';
const POKEMON_COUNT = 50;

// ── Helpers ──────────────────────────────────────────────────────────────────

function typeBadge(type) {
  return `<span class="type-badge type-${type}">${type}</span>`;
}

function pad(n) {
  return String(n).padStart(3, '0');
}

// ── Index page ───────────────────────────────────────────────────────────────

async function fetchPokemonList() {
  const response = await fetch(`${API_BASE}/pokemon?limit=${POKEMON_COUNT}&offset=0`);
  if (!response.ok) throw new Error('Failed to fetch Pokémon list');
  const data = await response.json();
  return data.results; // [{ name, url }, ...]
}

async function fetchPokemonBasic(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url}`);
  return response.json();
}

function buildCard(pokemon) {
  const id = pokemon.id;
  const name = pokemon.name;
  const sprite =
    pokemon.sprites.other['official-artwork'].front_default ||
    pokemon.sprites.front_default;
  const types = pokemon.types.map(t => typeBadge(t.type.name)).join('');

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <span class="card-number">#${pad(id)}</span>
    <img src="${sprite}" alt="${name}" loading="lazy" />
    <h2>${name}</h2>
    <div class="types">${types}</div>
    <a class="btn" href="details.html?id=${id}">View Details</a>
  `;
  return card;
}

async function loadIndex() {
  const grid = document.getElementById('pokemon-grid');
  if (!grid) return;

  try {
    const list = await fetchPokemonList();

    // Fetch all 50 in parallel
    const pokemonData = await Promise.all(list.map(p => fetchPokemonBasic(p.url)));

    grid.innerHTML = '';
    pokemonData.forEach(p => grid.appendChild(buildCard(p)));
  } catch (err) {
    grid.innerHTML = `<p class="loader">Error loading Pokémon: ${err.message}</p>`;
  }
}

// ── Details page ─────────────────────────────────────────────────────────────

async function fetchPokemonDetails(id) {
  const response = await fetch(`${API_BASE}/pokemon/${id}`);
  if (!response.ok) throw new Error(`Pokémon #${id} not found`);
  return response.json();
}

function statBar(statName, value) {
  const pct = Math.min((value / 255) * 100, 100).toFixed(1);
  return `
    <div class="stat-bar-row">
      <div class="bar-label"><span>${statName}</span><span>${value}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    </div>`;
}

function buildDetails(pokemon) {
  const name = pokemon.name;
  const id = pokemon.id;
  const sprite =
    pokemon.sprites.other['official-artwork'].front_default ||
    pokemon.sprites.front_default;
  const types = pokemon.types.map(t => typeBadge(t.type.name)).join('');
  const abilities = pokemon.abilities
    .map(a => `<span class="ability-badge">${a.ability.name}</span>`)
    .join('');
  const stats = pokemon.stats
    .map(s => statBar(s.stat.name, s.base_stat))
    .join('');

  return `
    <div class="details-hero">
      <span class="card-number">#${pad(id)}</span>
      <img src="${sprite}" alt="${name}" />
      <h2>${name}</h2>
      <div class="types">${types}</div>
    </div>

    <p class="section-title">Base Info</p>
    <div class="stats-grid">
      <div class="stat-box">
        <div class="label">Height</div>
        <div class="value">${(pokemon.height / 10).toFixed(1)} m</div>
      </div>
      <div class="stat-box">
        <div class="label">Weight</div>
        <div class="value">${(pokemon.weight / 10).toFixed(1)} kg</div>
      </div>
      <div class="stat-box">
        <div class="label">Base Experience</div>
        <div class="value">${pokemon.base_experience ?? '—'}</div>
      </div>
      <div class="stat-box">
        <div class="label">Moves</div>
        <div class="value">${pokemon.moves.length}</div>
      </div>
    </div>

    <p class="section-title">Abilities</p>
    <div class="abilities-list">${abilities}</div>

    <p class="section-title">Base Stats</p>
    ${stats}
  `;
}

async function loadDetails() {
  const container = document.getElementById('details-container');
  const nameHeading = document.getElementById('pokemon-name');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    container.innerHTML = '<p class="loader">No Pokémon selected.</p>';
    return;
  }

  try {
    const pokemon = await fetchPokemonDetails(id);
    nameHeading.textContent = pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1);
    container.innerHTML = buildDetails(pokemon);
  } catch (err) {
    container.innerHTML = `<p class="loader">Error: ${err.message}</p>`;
  }
}

// ── Router ───────────────────────────────────────────────────────────────────

if (document.getElementById('pokemon-grid')) {
  loadIndex();
} else if (document.getElementById('details-container')) {
  loadDetails();
}
