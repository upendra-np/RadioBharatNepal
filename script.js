const stationsContainer = document.getElementById("stationsContainer");
const audioPlayer = document.getElementById("audioPlayer");
const nowPlaying = document.getElementById("nowPlaying");
const playerSection = document.getElementById("playerSection");
const favBtn = document.getElementById("favBtn");

const filterCountry = document.getElementById("filterCountry");
const filterLanguage = document.getElementById("filterLanguage");
const filterTag = document.getElementById("filterTag");
const fetchStationsBtn = document.getElementById("fetchStationsBtn");

const toggleThemeBtn = document.getElementById("toggleThemeBtn");

let favorites = JSON.parse(localStorage.getItem("favorites") || "{}");
let currentStation = null;
let hls = null;

function updateFavBtn() {
  if (!currentStation) return;
  if (favorites[currentStation.stationuuid]) {
    favBtn.classList.add("favorited");
    favBtn.textContent = "⭐ Favorited";
  } else {
    favBtn.classList.remove("favorited");
    favBtn.textContent = "⭐ Favorite";
  }
}

favBtn.addEventListener("click", () => {
  if (!currentStation) return;
  if (favorites[currentStation.stationuuid]) {
    delete favorites[currentStation.stationuuid];
  } else {
    favorites[currentStation.stationuuid] = true;
  }
  localStorage.setItem("favorites", JSON.stringify(favorites));
  updateFavBtn();
  renderStations();
});

function toggleTheme() {
  document.body.classList.toggle("dark-mode");
  if (document.body.classList.contains("dark-mode")) {
    toggleThemeBtn.textContent = "☀️";
    localStorage.setItem("theme", "dark");
  } else {
    toggleThemeBtn.textContent = "🌗";
    localStorage.setItem("theme", "light");
  }
}

toggleThemeBtn.addEventListener("click", toggleTheme);

function loadTheme() {
  const theme = localStorage.getItem("theme");
  if (theme === "dark") {
    document.body.classList.add("dark-mode");
    toggleThemeBtn.textContent = "☀️";
  }
}

loadTheme();

let stations = [];

async function fetchStations() {
  const country = filterCountry.value;
  const language = filterLanguage.value;
  const tag = filterTag.value;

  stationsContainer.innerHTML = "Loading stations...";

  let url = `https://de1.api.radio-browser.info/json/stations/search?country=${encodeURIComponent(country)}&limit=30&order=clickcount&reverse=true`;
  if (language) url += `&language=${encodeURIComponent(language)}`;
  if (tag) url += `&tag=${encodeURIComponent(tag)}`;

  try {
    const response = await fetch(url);
    const data = await response.json();
    stations = data;
    renderStations();
  } catch (e) {
    stationsContainer.textContent = "Failed to fetch stations.";
  }
}

function renderStations() {
  stationsContainer.innerHTML = "";
  if (!stations.length) {
    stationsContainer.textContent = "No stations found.";
    return;
  }

  stations.forEach(st => {
    const card = document.createElement("div");
    card.className = "station-card";
    card.innerHTML = `
      <h3>${st.name}</h3>
      <small>${st.language} • ${st.country} • ${st.tags}</small>
      <button class="play-btn">${favorites[st.stationuuid] ? "❤️ Unfavorite" : "🤍 Favorite"}</button>
    `;

    card.addEventListener("click", e => {
      if (e.target.classList.contains("play-btn")) return;
      playStation(st);
    });

    const favButton = card.querySelector(".play-btn");
    favButton.addEventListener("click", e => {
      e.stopPropagation();
      if (favorites[st.stationuuid]) {
        delete favorites[st.stationuuid];
      } else {
        favorites[st.stationuuid] = true;
      }
      localStorage.setItem("favorites", JSON.stringify(favorites));
      favButton.textContent = favorites[st.stationuuid] ? "❤️ Unfavorite" : "🤍 Favorite";
      renderStations();
      if(currentStation && currentStation.stationuuid === st.stationuuid){
        updateFavBtn();
      }
    });

    stationsContainer.appendChild(card);
  });
}

function playStation(station) {
  currentStation = station;

  if (hls) {
    hls.destroy();
    hls = null;
  }

  const isM3U8 = station.url_resolved?.endsWith(".m3u8") || station.url?.endsWith(".m3u8");

  const streamUrl = station.url_resolved || station.url;

  if (Hls.isSupported() && isM3U8) {
    hls = new Hls();
    hls.loadSource(streamUrl);
    hls.attachMedia(audioPlayer);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      audioPlayer.play().catch(() => alert("Failed to play this station."));
    });
  } else if (audioPlayer.canPlayType("application/vnd.apple.mpegurl") && isM3U8) {
    audioPlayer.src = streamUrl;
    audioPlayer.play().catch(() => alert("Failed to play this station."));
  } else {
    audioPlayer.src = streamUrl;
    audioPlayer.play().catch(() => alert("Failed to play this station."));
  }

  nowPlaying.textContent = station.name;
  playerSection.classList.remove("hidden");
  updateFavBtn();
}

fetchStationsBtn.addEventListener("click", fetchStations);

// Auto fetch on load
fetchStations();
