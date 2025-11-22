const API_BASE = "https://rickandmortyapi.com/api/character";
const cardsContainer = document.getElementById("cards-container");
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const statusText = document.getElementById("status-text");
const prevBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const pageInfo = document.getElementById("page-info");
const tabAll = document.getElementById("tab-all");
const tabFavs = document.getElementById("tab-favs");

let currentPage = 1;
let lastPage = null;
let lastQuery = "";
let currentView = 'all';

async function fetchCharacters(page = 1, name = ""){
  try{
    statusText.textContent = "Carregando...";
    const url = new URL(API_BASE);
    url.searchParams.set("page", page);
    if(name) url.searchParams.set("name", name);

    const res = await fetch(url.toString());
    if(!res.ok){
      if(res.status === 404){
        clearCards();
        statusText.textContent = "Nenhum personagem encontrado.";
        pageInfo.textContent = "Página 0";
        prevBtn.disabled = true; nextBtn.disabled = true;
        return;
      }
      throw new Error("Erro ao buscar API: " + res.status);
    }
    const data = await res.json();
    lastPage = data.info?.pages || 1;
    renderCards(data.results || []);
    statusText.textContent = `Resultados: ${data.results.length}`;
    pageInfo.textContent = `Página ${currentPage} de ${lastPage}`;
    prevBtn.disabled = !data.info?.prev;
    nextBtn.disabled = !data.info?.next;
  }catch(err){
    console.error(err);
    clearCards();
    statusText.textContent = "Erro ao carregar dados. Veja o console.";
    pageInfo.textContent = "Página -";
    prevBtn.disabled = true; nextBtn.disabled = true;
  }
}

function clearCards(){
  cardsContainer.innerHTML = "";
}

function renderCards(items){
  clearCards();
  if(!items || !items.length) return;
  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "card";

    const favBtn = document.createElement("button");
    favBtn.className = "fav-btn";
    favBtn.setAttribute('aria-label','Favoritar');
    favBtn.innerHTML = '♥';
    favBtn.dataset.id = item.id;
    if(isFavorite(item.id)) favBtn.classList.add('active');
    favBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      toggleFavorite(item);
      favBtn.classList.toggle('active');
      if(currentView === 'favorites') showView('favorites');
    });

    const img = document.createElement("img");
    img.src = item.image || "assets/placeholder.png";
    img.alt = item.name;

    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h3");
    title.textContent = item.name || '—';

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const statusPill = document.createElement("span");
    statusPill.className = "status-pill";
    statusPill.textContent = item.status || "Desconhecido";

    const specie = document.createElement("span");
    specie.textContent = item.species || "";

    meta.appendChild(statusPill);
    if(specie.textContent) meta.appendChild(specie);

    const extra = document.createElement('div');
    extra.className = 'card-extra';
    if(item.gender){ const g = document.createElement('span'); g.className='badge'; g.textContent = item.gender; extra.appendChild(g); }
    if(item.type){ const t = document.createElement('span'); t.className='badge muted'; t.textContent = item.type; extra.appendChild(t); }

    const originText = document.createElement("p");
    originText.style.margin = "6px 0 0 0";
    originText.style.color = "rgba(255,255,255,0.8)";
    originText.style.fontSize = "0.9rem";
    originText.textContent = item.origin?.name ? `Origem: ${item.origin.name}` : "";

    const locationText = document.createElement('p');
    locationText.className = 'location-text';
    locationText.style.margin = "4px 0 0 0";
    locationText.style.color = "rgba(170,185,200,0.8)";
    locationText.style.fontSize = "0.85rem";
    locationText.textContent = item.location?.name ? `Última localização: ${item.location.name}` : "";

    body.appendChild(title);
    body.appendChild(meta);
    body.appendChild(extra);
    body.appendChild(originText);
    body.appendChild(locationText);

    card.appendChild(favBtn);
    card.appendChild(img);
    card.appendChild(body);

    card.addEventListener('click', () => showDetails(item));

    cardsContainer.appendChild(card);
  });
}

const FAVORITES_KEY = 'rick_favorites_v1';
function getFavorites(){
  try{
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  }catch(e){ return []; }
}

async function showDetails(item){
  let data = item;
  if(!data.episode || !Array.isArray(data.episode)){
    try{
      const url = data.url || `${API_BASE}/${data.id}`;
      const res = await fetch(url);
      if(res.ok) data = await res.json();
    }catch(e){}
  }

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const closeBtn = document.createElement('button');
  closeBtn.className = 'modal-close';
  closeBtn.innerHTML = '✕';
  closeBtn.addEventListener('click', () => document.body.removeChild(overlay));

  const img = document.createElement('img');
  img.src = data.image || '';
  img.alt = data.name || '';
  img.className = 'modal-image';

  const h = document.createElement('h2'); h.textContent = data.name || '-';

  const meta = document.createElement('div'); meta.className = 'modal-meta';
  meta.innerHTML = `<span class="status-pill">${data.status||'Desconhecido'}</span>
    <span class="badge">${data.species||''}</span>
    ${data.gender?`<span class="badge">${data.gender}</span>`:''}
    ${data.type?`<span class="badge muted">${data.type}</span>`:''}`;

  const origin = document.createElement('p'); origin.className='modal-field'; origin.textContent = data.origin?.name ? `Origem: ${data.origin.name}` : '';
  const location = document.createElement('p'); location.className='modal-field'; location.textContent = data.location?.name ? `Última localização: ${data.location.name}` : '';

  const created = document.createElement('p'); created.className='modal-field';
  if(data.created) created.textContent = `Criado em: ${new Date(data.created).toLocaleString()}`;

  const episodesWrap = document.createElement('div'); episodesWrap.className='modal-episodes';
  if(data.episode && Array.isArray(data.episode) && data.episode.length){
    const titleEp = document.createElement('h4'); titleEp.textContent = `Episódios (${data.episode.length})`;
    episodesWrap.appendChild(titleEp);
    const list = document.createElement('ul'); list.className='modal-epi-list';
    data.episode.slice(0,12).forEach(epUrl => {
      const li = document.createElement('li');
      const a = document.createElement('a'); a.href = epUrl; a.target='_blank'; a.rel='noopener';
      a.textContent = epUrl.split('/').pop();
      li.appendChild(a); list.appendChild(li);
    });
    episodesWrap.appendChild(list);
  } else {
    const noep = document.createElement('p'); noep.textContent = 'Lista de episódios indisponível.'; episodesWrap.appendChild(noep);
  }

  modal.appendChild(closeBtn);
  modal.appendChild(img);
  modal.appendChild(h);
  modal.appendChild(meta);
  modal.appendChild(origin);
  modal.appendChild(location);
  modal.appendChild(created);
  modal.appendChild(episodesWrap);

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e)=>{ if(e.target === overlay) document.body.removeChild(overlay); });
  const onKey = (e)=>{ if(e.key === 'Escape'){ if(document.body.contains(overlay)) document.body.removeChild(overlay); window.removeEventListener('keydown', onKey); } };
  window.addEventListener('keydown', onKey);
}

function isFavorite(id){
  const favs = getFavorites();
  return favs.some(f=> Number(f.id) === Number(id));
}
function saveFavorites(arr){ localStorage.setItem(FAVORITES_KEY, JSON.stringify(arr)); }
function toggleFavorite(item){
  const favs = getFavorites();
  const exists = favs.find(f => Number(f.id) === Number(item.id));
  if(exists){
    const next = favs.filter(f => Number(f.id) !== Number(item.id));
    saveFavorites(next);
  } else {
    const toSave = {
      id: item.id,
      name: item.name,
      image: item.image,
      status: item.status,
      species: item.species,
      origin: item.origin,
      location: item.location,
      gender: item.gender,
      type: item.type,
      episodeCount: item.episode ? item.episode.length : 0,
      url: item.url,
      created: item.created
    };
    favs.push(toSave);
    saveFavorites(favs);
  }
}

function showView(view){
  currentView = view;
  if(view === 'all'){
    tabAll.classList.add('active'); tabFavs.classList.remove('active');
    fetchCharacters(currentPage, lastQuery);
    searchInput.disabled = false; searchBtn.disabled = false; prevBtn.disabled = (currentPage<=1);
  } else {
    tabFavs.classList.add('active'); tabAll.classList.remove('active');
    const favs = getFavorites();
    if(!favs.length){ clearCards(); statusText.textContent = 'Nenhum favorito ainda.'; pageInfo.textContent = 'Favoritos 0'; return; }
    renderCards(favs);
    statusText.textContent = `Favoritos: ${favs.length}`;
    pageInfo.textContent = `Favoritos ${favs.length}`;
    searchInput.disabled = true; searchBtn.disabled = true; prevBtn.disabled = true; nextBtn.disabled = true;
  }
}

tabAll.addEventListener('click', ()=> showView('all'));
tabFavs.addEventListener('click', ()=> showView('favorites'));

searchBtn.addEventListener("click", () => {
  const q = searchInput.value.trim();
  lastQuery = q;
  currentPage = 1;
  fetchCharacters(currentPage, lastQuery);
});
searchInput.addEventListener("keyup", (e) => {
  if(e.key === "Enter"){
    searchBtn.click();
  }
});

prevBtn.addEventListener("click", () => {
  if(currentPage > 1){
    currentPage--;
    fetchCharacters(currentPage, lastQuery);
  }
});
nextBtn.addEventListener("click", () => {
  if(lastPage && currentPage < lastPage){
    currentPage++;
    fetchCharacters(currentPage, lastQuery);
  }
});

fetchCharacters(1, "");
showView('all');
