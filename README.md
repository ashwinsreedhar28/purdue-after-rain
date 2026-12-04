# Purdue After Rain

An unofficial 3D simulation of Purdue University's West Lafayette campus and the State Street corridor to Neon Cactus. Walk through Engineering Mall, swing between buildings, ride a scooter, or catch a campus bus to the Levee. The map includes modeled landmarks and mapped businesses along the corridor.

[Play Purdue After Rain](https://purdue-after-rain.kim3649.workers.dev/)

The expanded campus features Ashwin Sreedhar’s landmark and streetscape updates, including Ross–Ade Stadium, the Dave Rankin Track & Field Complex, Greek and cooperative houses, Sinninger Pond, and redesigned walkways. [Contributor’s fork](https://github.com/ashwinsreedhar28/purdue-after-rain)

## Run locally

Requires Node.js 22 or newer and a browser with WebGL 2. The browser renders the world on the Mac's integrated GPU. Map and elevation data are included in the repository.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/**.

| Desktop | Action |
| --- | --- |
| WASD or arrows | Move |
| Drag to look, or click the scene for mouse look. Esc releases the pointer. | Look |
| Shift | Run |
| Space | Jump on foot or brake on a scooter |
| Hold Q when the reticle lights up | Attach and swing on a web |
| E near a stopped bus | Board or get off |
| F on the Levee-bound bus when prompted | Join the fictional toast |
| R | Mount or dismount your scooter |
| X | Throw a snowball while it is snowing |
| M | Open the searchable campus map |

Select a map destination to preview its walking route. Choose **Start directions** for a route on the minimap and a live bearing, or **Fast travel** to jump to the location. The guide favors mapped pedestrian ways and reroutes if you stray from the route.

On touch screens, use the left stick, push it to the edge to sprint, drag the world to look, and use the on-screen controls. Settings control lighting previews, quality, and jacket colour. The bus loops and student schedules are simulated. Cars and scooter riders follow mapped routes and respond to the simulated signals along their way. The full campus map labels buildings and adds more names as you zoom. Stop signs and traffic lights follow mapped OpenStreetMap control locations. Signal phases are simulated.

Purdue Pete can ambush you while you roam. Listen for the locomotive horn and watch for a red diamond on either map. Hold Shift to sprint clear. Encounters and sound effects can be toggled independently in Settings.


The campus clock completes a day every 36 real minutes. Rain and snow roll through between dry periods. In snow, aim with the camera and press X or tap **Snowball**. Walkers and online players react when hit. The toolbar cycles through day, sunset, night, and the running clock. The Settings time slider sets a local preview. **Resume running clock** restores the running clock, which uses shared time in online play.

## Starship delivery robots

The older six-wheel Starship delivery robots run simulated pickup and drop-off routes along mapped walkways near Shreve, Earhart, Windsor, Meredith, and other residence halls. They pause at pickup points and yield when a player is directly ahead. [Purdue’s Starship launch announcement](https://www.purdue.edu/uns/PurdueToday/archive/2019/09-September/190910PurdueToday.htm)

## Campus squirrels

In **Explore campus** and **Play online**, find 100 squirrels near trees and paths. Press **K** or tap **Meet squirrel** when you get close. Each player has their own squirrel counter for the current session.

## Story Mode (local preview)

Run `npm run dev` from the checkout to try Story Mode. The public build excludes it. Choose **Story Mode** from the local title screen, then enter your character’s name and choose a gender, one of 17 majors, and a residence hall. Open the **Journal** with L to see your class schedule, grades, and next stop. Walk there with the campus guide or use fast travel. Choose **Attend lecture** to enter a 3D classroom and answer a question based on the lesson. Get it right to unlock the assignment at WALC and the short final. Pass eight courses over four condensed semesters, earn 24 in-game credits with at least a 2.0 GPA, and attend commencement at Elliott Hall of Music. A failed final lets you retake the course. The schedule combines real course names and fictional classes, with all grades and credit rules simplified for the game. [Purdue First-Year Engineering](https://engineering.purdue.edu/Engr/Academics/Undergraduate/first-year-engineering/First-Year-Engineering-Students/required-course-descriptions) · [Purdue Computer Science](https://cs.purdue.edu/undergraduate/curriculum/bachelor.html) · [Purdue Construction Management](https://polytechnic.purdue.edu/academics/construction-management)

The story and the character name stay in this browser’s local save. **Continue Story** loads the saved progress and starts you back at your dorm. The mode runs on the existing static assets and uses no multiplayer connection or new cloud storage. [Cloudflare static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

## Multiplayer and hosting

Choose **Play online** or turn it on in Settings to join the public 16-player campus lobby. For local testing, open the same local address in two tabs. Connected players share their avatar movements, scooter state and snowball throws. Their browsers simulate campus NPCs, buses, and Purdue Pete separately. Solo play continues if the room is unavailable.

The multiplayer server runs as a Cloudflare Worker with a SQLite-backed Durable Object. It relays positions, appearance choices, and snowball events over a same-origin WebSocket. It assigns an anonymous ID per connection, has no accounts. Spray paint and active fires are stored temporarily so other visitors in the room can see them. To deploy the public game, run from the repository root while signed in to the Cloudflare account:

```sh
npm run build
npx wrangler@4.170.0 deploy
```

The public address is `purdue-after-rain.kim3649.workers.dev`. The original Worker, `rapid-shape-820d`, owns the same multiplayer room and redirects visits to the public address. Routine game updates use `wrangler.jsonc`. To deploy changes to the redirect or room server, use `npx wrangler@4.170.0 deploy --config wrangler.legacy.jsonc`. The assets in `dist/` can still be uploaded to a static host for solo play. The Cloudflare Free plan includes a quota for the multiplayer room. [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)

## Build and check

```sh
npm run build
npm test
CHECK_DIST=1 npm test
```

Tests use local Chrome by default. To use Playwright's Chromium instead, run `npx playwright install chromium`, then `PLAYWRIGHT_BUNDLED=1 npm test`. The build produces a static directory at `dist/` and can be served with `node tools/serve.js dist`.

## Campus scenes

Search the map for the Neil Armstrong Statue, John Purdue Statue, John Purdue Gravesite, or Tommy Johnston Neighborhood Park. The park cookout runs from 10:00 to 21:00 campus time. The fictional VERVE arrest begins at 01:00. Use the time preview in Settings to see either scene. Walk up to the man outside AM:PM at 208 South St. to find the separate fictional arrest encounter. After the sidewalk arrest, choose **Run away** and sprint to escape. Press **I** by the storefront to enter, then use **Checkout** near the counter. Snacks are sold directly. Beer and vapes require an in-game ID choice, and selecting the fake ID results in immediate arrest. During snowfall, three snowball hits make Purdue Pete retreat. The first two briefly stagger him.

- Statue and grave references came from Purdue. [Neil Armstrong Statue](https://www.arboretum.purdue.edu/explorer/features/neil-armstrong-statue/) · [John Purdue statue dedication](https://engineering.purdue.edu/AAE/spotlights/2013/20130416SpotlightJohnPurdueStatue) · [John Purdue Grave](https://archives.lib.purdue.edu/agents/corporate_entities/844)
- Park location and amenities came from the city. Branch addresses came from the McDonald’s directory. [Tommy Johnston Neighborhood Park](https://www.westlafayette.in.gov/Home/Components/FacilityDirectory/FacilityDirectory/32/450?selcat=8) · [West Lafayette McDonald’s locations](https://www.mcdonalds.com/us/en-us/restaurant-directory/indiana/west-lafayette.html)
- Chapter house references came from chapter and alumni photos. [Purdue Delts](https://x.com/Purdue_Delts) · [Kappa Sigma Chi Chapter alumni](https://chikappasigma.org/) · [Purdue Alpha Tau Omega](https://www.purdueato.org/about)

## Visual review

Run `node tools/visual-check.js <label>` to capture the Engineering Fountain, Bell Tower, Memorial Union, and State Street on Medium at 12:00 and 18:45. Append `Low` or `High` to check a different tier. Captures, animation-frame counts, GPU-synchronized rendering times, draw calls, and triangle counts are written to `labs/visual-review/<label>`. Use `node scripts/bake-textures.mjs` to regenerate the original [material tiles](assets/materials/README.md).

## Geography and sources

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived geographic database in `data/world.json.gz` is available under the Open Database License (ODbL). For a refresh, run `python3 tools/fetch-osm.py`, then `python3 tools/bake.py`, or use the included Overpass query and place its response in `data/raw.osm.json`. Save the [full Wabash River relation](https://api.openstreetmap.org/api/0.6/relation/1603405/full) to `data/raw.wabash.xml` before baking the shoreline.
- Terrain comes from the [NASA SRTM elevation tile](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N40/N40W087.hgt.gz), distributed by the public AWS elevation tiles dataset. To refresh, save that file as `data/raw.hgt.gz` and run `python3 tools/terrain.py`. The 5 m render grid interpolates the coarser source imagery.
- The [Purdue campus map](https://www.purdue.edu/campus-map/graphics/campusmap.pdf), [Purdue Housing](https://housing.purdue.edu/images/_hero/shreve-exterior-640x360.jpg), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mackey_Arena_Purdue_University_2016_02.jpg), [Visit Lafayette–West Lafayette](https://www.homeofpurdue.com/blog/stories/post/purdue-basketball-check-list/), [BSA’s WALC project photos](https://www.bsadesign.com/project/active-learning-center/), [Phi Delta Theta’s Purdue renovation photos](https://phideltatheta.org/news-stories/alumni-in-action-purdue-alumni-step-in-to-keep-the-chapter-competitive-on-campus/), [Purdue University Residences](https://www.housing.purdue.edu/my-housing/options/residence-halls/index.html), and [KJG Architecture](https://www.kjgarchitecture.com/portfolio-1/300-west-state-street) informed landmark modeling. Reference photos are not in the build.
- Most buildings use mapped footprints and procedural façades. Heights are estimated where measurements are absent. The Target footprint and Neon Cactus exterior include hand-modeled estimates. The map uses decimetre coordinates in a metre-scale local projection. Navigation distances and the map ruler account for its WGS84 scale factors. Actual heights, terrain detail, and unmapped structures can differ. The storefront directory reflects the available map data around State Street, Chauncey Village, and the Levee. Recognizable signs use original artwork informed by business identity and [local storefront references](https://www.homeofpurdue.com/downtown/). Where an exterior hasn't been documented, the storefront is an approximation. Indoor businesses are listed on exterior wayfinding boards by their host entrances. See the property references for [RISE’s gold vertical signage](https://www.riseonchauncey.com/amenities) and [Campus Edge’s upper and entry lettering](https://www.basedinlafayette.com/p/twin-sisters-killed-in-fall-from). Red Wok uses its verified [Pierce Street location](https://ricecafe.us/) with an interpreted storefront. The housing models use [WDG’s VERVE reference](https://www.wdgarch.com/projects/verve-west-lafayette) and [Campus Edge property references](https://www.americancampus.com/student-apartments/in/west-lafayette/campus-edge-on-pierce/).

- CoRec exterior references came from Purdue Recreation & Wellness and the renovation architects. [Purdue facility fact sheet](https://purdue.edu/recwell/visit/facility/fact-sheet.php) · [Moody Nolan project profile](https://moodynolan.com/projects/france-a-cordova-recreational-sports-center/)

The experience uses Three.js and system fonts. Local and solo play require no paid APIs, accounts, or subscriptions.

### Majors and campus chat

Choose your major on the title screen or in Settings. Walk up to a student and press **C** or tap **Talk** to hear about their coursework. The student roster spans 17 tracks and is weighted toward engineering. Construction Management students talk about estimating, reading drawings, and scheduling. [Purdue Polytechnic](https://polytechnic.purdue.edu/academics/construction-management) The dialogue is fictional and draws on public r/Purdue discussions about [first-year group work](https://www.reddit.com/r/Purdue/comments/1jtqj3u), [ECE lab workloads](https://www.reddit.com/r/Purdue/comments/1k7by0s), [mechanical engineering courses](https://www.reddit.com/r/Purdue/comments/1x5bgp6), [aero projects](https://www.reddit.com/r/Purdue/comments/ng3uld), [CS office hours](https://www.reddit.com/r/Purdue/comments/10hi2un), [ECON 251](https://www.reddit.com/r/Purdue/comments/1viid20/econ_251/), [nursing clinicals](https://www.reddit.com/r/Purdue/comments/1uqc7mv) and [flight training delays](https://www.reddit.com/r/Purdue/comments/127yo22).

Choose **Play online**, then open **Chat** or press **T**. Messages show an anonymous room name and the sender's selected major. Chat is rate-limited, supports muting individual players, and lives in the current session. The relay does not save message history.

### Emotes

Open **Emotes** for mouse or touch buttons. On a keyboard, **Z** toggles crouch, **J** throws a punch, and **V** waves. Crouching slows your movement. The room shows other players’ emotes, and punches are cosmetic.

### Academic buildings

Fast-travel destinations include the Wetherill and Brown chemistry laboratories, Chaney-Hale Hall of Science, Forney Hall, Grissom Hall, the Physics Building, Mechanical Engineering, and Brown Family Hall of Electrical Engineering. Their exteriors are drawn from ground-level references and existing mapped footprints. The rest of the academic campus uses building styles with different window sizes, materials and detailing for historic halls, teaching buildings and research blocks. [Wetherill Laboratory](https://www.acs.org/education/whatischemistry/landmarks/purdue-wetherill.html) · [Brown Laboratory](https://www.chem.purdue.edu/about_us/facts-history.html) · [Chaney-Hale](https://www.ennead.com/work/purdue-university-chaney-hale-hall-of-science) · [Forney Hall](https://events.purdue.edu/forney_hall_of_chemical_engineering) · [Grissom Hall](https://engineering.purdue.edu/IE/news/2024/bot-approves-name-edwardson-school)

### Paint, Phi Delta Theta and fire bowls

Press **P** or tap **Paint** while aiming at a nearby surface. Draw freehand, choose a color and brush, then select **Spray**. Marks last one in-game day (36 real minutes) and Purdue Pete clears your paint if he catches you. Online marks are visible to the room. Use **Show other players’ paint** in Settings to hide them.

Walk to the front steps of **Phi Delta Theta** and press **I** or tap **Enter Phi Delta Theta**, then choose either door question and enter the answer. The walkable lounge, dining room, and Armstrong exhibit are modeled from public chapter material with an adapted common-area layout. [Armstrong Library photo](https://www.phideltathetaarchive.com/wp-content/uploads/2017/08/SummerScroll17Archive.pdf#page=13) · [Dining room renovation](https://purdue-phi.net/wp-content/uploads/sites/125/datadriven/images/newsletters/2016_November.pdf#page=2)

To include room music, build with `PHI_ROOM_AUDIO_FILE=/absolute/path/to/track.mp3 npm run build` using an MP3 you have permission to publish. It loops inside Phi Delta Theta and stops when you leave. The default build includes no recording.

Find the lettered benches on Phi Delta Theta’s front lawn and the half-court in the parking lot west of the house. Search the campus map for **Phi Delta Theta Basketball Court** or **Purdue Memorial Union Terraces** to fast-travel. The Union terraces follow the university’s renovation photos. Nearby St. Thomas Aquinas has a modeled red-brick bell tower, glazed upper windows, and street entrance. [Purdue Memorial Union renovation](https://stories.purdue.edu/renovations-modernize-pmu-dining-level-while-celebrating-purdues-history/) · [St. Thomas Aquinas](https://www.homeofpurdue.com/listing/st-thomas-aquinas-center/218/)

Press **B** or tap **Ignite** at a designated fire bowl. A fire lasts two real minutes and drains health within its radius. Step clear to recover. Running out of health returns you to Engineering Mall.
