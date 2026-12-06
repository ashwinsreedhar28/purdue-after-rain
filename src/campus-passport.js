// Campus Passport (12 Purdue achievements) + unobtrusive Landmark Info Cards.
// Pure DOM + localStorage: +0 GPU draw calls, +0 geometries, +0 textures.

const STORAGE_KEY = 'purdue-passport-v1';

export const PASSPORT_STAMPS = [
  { id: 'bell-tower', icon: '🔔', title: 'Under the Bell Tower', hint: 'Walk straight under the Purdue Bell Tower arch' },
  { id: 'fountain-run', icon: '⛲', title: 'Fountain Runner', hint: 'Complete the 4-stop Purdue Fountain Run' },
  { id: 'armstrong', icon: '🚀', title: 'One Small Step', hint: 'Visit Neil Armstrong Hall & Apollo 11 footprints' },
  { id: 'harrys-night', icon: '🍫', title: 'Go Ugly Early', hint: 'Visit Harry’s Chocolate Shop after sunset' },
  { id: 'vons', icon: '📚', title: 'Chauncey Treasure', hint: 'Stop by Von’s Shops on State Street' },
  { id: 'boilermaker-drive', icon: '🚂', title: 'Reamer Club Pilot', hint: 'Take the wheel of the Boilermaker Special' },
  { id: 'web-swing', icon: '🕸️', title: 'Spider-Boiler', hint: 'Web-swing between campus buildings (Hold Q)' },
  { id: 'campus-bus', icon: '🚌', title: 'Levee Bound', hint: 'Board the Campus Loop bus (E)' },
  { id: 'squirrel-hunter', icon: '🐿️', title: 'Squirrel Whisperer', hint: 'Meet 3 campus squirrels (K)' },
  { id: 'west-wood', icon: '🏈', title: 'Backyard Blitz', hint: 'Join football catch on West Wood St' },
  { id: 'photo-snap', icon: '📷', title: 'Postcard from WL', hint: 'Snap a photo in Photo Mode (O)' },
  { id: 'first-person', icon: '👀', title: 'Boiler POV', hint: 'Explore campus in First-Person View (F)' },
];

export const LANDMARK_FACTS = {
  'Engineering Fountain': { year: '1989', fact: '38-foot concrete and stainless-steel centerpiece of Engineering Mall — traditional kickoff of the Purdue Fountain Run.' },
  'Purdue Bell Tower': { year: '1995', fact: '160-foot Class of 1948 landmark. Legend says walking beneath the arch delays graduation beyond 4 years.' },
  'Purdue Memorial Union': { year: '1924', fact: 'Built as a living memorial to Purdue students who served in WWI, anchored by the Union Club Hotel and Great Hall.' },
  'WALC': { year: '2017', fact: 'Wilmeth Active Learning Center combines 27 active-learning classrooms and six consolidated engineering/science libraries.' },
  'Neil Armstrong Hall of Engineering': { year: '2007', fact: 'Honors Purdue’s aerospace legacy with its cantilevered wing-like roof awning, bronze statue, and Apollo 11 footprints.' },
  'Neil Armstrong Statue': { year: '2007', fact: 'Sculpted by Chas Fagan showing a young 1955 Armstrong with slide rule and textbook beside 17 moon-boot footprints.' },
  'Elliott Hall of Music': { year: '1940', fact: 'One of the largest proscenium theaters in the world (~6,000 seats) and home to Purdue commencement ceremonies.' },
  'Hovde Hall': { year: '1948', fact: 'Purdue’s central administration hall overlooking Memorial Mall and the Fountain Run corridor.' },
  'Ross-Ade Stadium': { year: '1924', fact: 'Named for benefactors David E. Ross and George Ade; home to Purdue Boilermaker football.' },
  'Mackey Arena': { year: '1967', fact: 'Iconic domed arena famed for one of the loudest student sections in college basketball — the Paint Crew.' },
  'CoRec': { year: '1957', fact: 'France A. Córdova Recreational Sports Center — the first university building in the US built purely for student rec.' },
  'Harry’s Chocolate Shop': { year: '1919', fact: 'Chauncey Hill institution since Prohibition, famous for its motto “Go Ugly Early” and free popcorn.' },
  'Von’s Shops': { year: '1968', fact: 'West Lafayette fixture at 315 W. State St. spanning books, records, posters, beads, comics, and rocks & gems.' },
  'Triple XXX Family Restaurant': { year: '1929', fact: 'Indiana’s oldest drive-in restaurant, famed for root beer and the Duane Purvis All-American peanut-butter burger.' },
  'Neon Cactus': { year: '1988', fact: 'Levee nightlife staple known for piano-bar singalongs, 32-ounce cups, and Thursday night crowds.' },
  'Sinninger Pond': { year: '2008', fact: 'Mirror-still reflecting pool beside Beering Hall and the second stop on the classic Fountain Run.' },
  'Lion Head Fountain': { year: '1904', fact: 'Donated by the Class of 1903 and restored by the Purdue Reamer Club in 2001. Tradition says drinking from the four stone lion heads brings exam good luck.' },
  'John Purdue Statue': { year: '2013', fact: 'Bronze likeness of university founder John Purdue seated along Memorial Mall across from his gravesite.' },
  'John Purdue Gravesite': { year: '1876', fact: 'University founder John Purdue is buried on Memorial Mall facing University Hall, just as he requested.' },
  'Hicks Undergraduate Library': { year: '1982', fact: 'Underground library beneath Memorial Mall, affectionately nicknamed “The Underground” during finals week.' },
  'Stewart Center': { year: '1958', fact: 'Connects directly to PMU and houses Loeb Playhouse, Fowler Hall, and Purdue Galleries.' },
  'Seng-Liang Wang Hall': { year: '2014', fact: 'Home to Purdue ECE research labs above Northwestern Ave retail, coffee, and dining.' },
  'Winifred Parker Hall': { year: '2020', fact: 'Third Street residence hall paired with Frieda Parker Hall along Purdue’s west residential corridor.' },
  'Shreve Hall': { year: '1970', fact: 'Eight-story residence hall on McCutcheon & Third St., home to Purdue’s Honors and Engineering learning communities.' },
  'Hawkins Hall': { year: '1967', fact: '13-story mid-century tower on Grant St. with its signature curved porte-cochere canopy.' },
  'Target': { year: '2019', fact: 'Chauncey Hill corner anchor at State St. & Northwestern Ave. where campus meets West Lafayette nightlife.' },
  'Gateway to the Future Arch': { year: '2005', fact: 'Granite-and-steel gateway arch marking the north entrance to Purdue along Stadium Mall.' },
  '210 W Wood Street': { year: '1990s', fact: 'West Wood Apartments in the heart of Chauncey Village — check the rear lot for a pickup game of catch.' },
};

export function createCampusPassport({ dialog, toastEl, cardEl, onSummonSpecial }) {
  const unlocked = new Set();
  const visitedPlaces = new Set();
  const seenCards = new Set();
  let toastTimer = 0;
  let cardTimer = 0;
  let lastPlace = '';

  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(raw?.stamps)) raw.stamps.forEach(id => unlocked.add(id));
    if (Array.isArray(raw?.places)) raw.places.forEach(p => visitedPlaces.add(p));
  } catch {}

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        stamps: [...unlocked],
        places: [...visitedPlaces].slice(-60),
      }));
    } catch {}
  }

  const gridEl = dialog?.querySelector('#passport-grid');
  const countEl = dialog?.querySelector('#passport-count');
  const barEl = dialog?.querySelector('#passport-progress');
  const placesEl = dialog?.querySelector('#passport-places');
  const summonBtn = dialog?.querySelector('#passport-summon-special');

  function renderDialog() {
    if (!dialog) return;
    const total = PASSPORT_STAMPS.length;
    const got = unlocked.size;
    if (countEl) countEl.textContent = `${got} / ${total} stamps · ${visitedPlaces.size} landmarks discovered`;
    if (barEl) { barEl.max = total; barEl.value = got; }
    if (gridEl) {
      gridEl.replaceChildren(...PASSPORT_STAMPS.map(s => {
        const li = document.createElement('li');
        const has = unlocked.has(s.id);
        li.className = has ? 'passport-stamp earned' : 'passport-stamp';
        li.innerHTML =
          `<span class="stamp-icon" aria-hidden="true">${s.icon}</span>` +
          `<div><strong>${s.title}</strong><small>${has ? 'Earned' : s.hint}</small></div>`;
        return li;
      }));
    }
    if (placesEl) {
      placesEl.textContent = visitedPlaces.size
        ? [...visitedPlaces].slice(-12).join(' · ')
        : 'Walk around campus to discover landmark history cards.';
    }
  }

  function showToast(stamp) {
    if (!toastEl) return;
    toastEl.innerHTML = `<span class="stamp-icon" aria-hidden="true">${stamp.icon}</span><div><small>Passport stamp earned</small><strong>${stamp.title}</strong></div>`;
    toastEl.hidden = false;
    toastTimer = 4.2;
  }

  function earn(id) {
    if (unlocked.has(id)) return false;
    const stamp = PASSPORT_STAMPS.find(s => s.id === id);
    if (!stamp) return false;
    unlocked.add(id);
    save();
    showToast(stamp);
    if (dialog?.open) renderDialog();
    return true;
  }

  function showCard(name, info) {
    if (!cardEl) return;
    const title = cardEl.querySelector('#landmark-card-title');
    const year = cardEl.querySelector('#landmark-card-year');
    const body = cardEl.querySelector('#landmark-card-body');
    if (title) title.textContent = name;
    if (year) year.textContent = info.year;
    if (body) body.textContent = info.fact;
    cardEl.hidden = false;
    cardTimer = 6.2;
  }

  function hideCard() {
    if (cardEl) cardEl.hidden = true;
    cardTimer = 0;
  }

  function notePlace(name, { clock = 12, playing = false } = {}) {
    if (!playing || !name || name === lastPlace) return;
    lastPlace = name;
    const info = LANDMARK_FACTS[name];
    if (info) {
      if (!visitedPlaces.has(name)) {
        visitedPlaces.add(name);
        save();
      }
      if (!seenCards.has(name)) {
        seenCards.add(name);
        showCard(name, info);
      }
    }
    if (name === 'Neil Armstrong Hall of Engineering' || name === 'Neil Armstrong Statue') earn('armstrong');
    if (name === 'Von’s Shops') earn('vons');
    if (name === 'Harry’s Chocolate Shop' && (clock >= 18.5 || clock < 5)) earn('harrys-night');
  }

  function step(dt) {
    if (toastTimer > 0) {
      toastTimer = Math.max(0, toastTimer - dt);
      if (toastTimer === 0 && toastEl) toastEl.hidden = true;
    }
    if (cardTimer > 0) {
      cardTimer = Math.max(0, cardTimer - dt);
      if (cardTimer === 0 && cardEl) cardEl.hidden = true;
    }
  }

  cardEl?.querySelector('#landmark-card-close')?.addEventListener('click', hideCard);
  summonBtn?.addEventListener('click', () => {
    dialog?.close();
    onSummonSpecial?.();
  });

  renderDialog();

  return {
    earn,
    notePlace,
    step,
    hideCard,
    render: renderDialog,
    state: () => ({
      earned: [...unlocked],
      total: PASSPORT_STAMPS.length,
      discoveredPlaces: visitedPlaces.size,
      cardVisible: Boolean(cardEl && !cardEl.hidden),
    }),
  };
}
