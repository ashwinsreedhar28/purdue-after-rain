import * as T from 'three';

const CLAPPING_CENTER = { x: 162.8, z: 310.7 };

// 18 curated mature deciduous shade trees across all 6 Clapping Circle / Academy Park mounds
// (strictly inside the OSM grass mound polygons, >= 2.9m from walkways/retaining walls,
// arranged into 4.75-4.97m hammock-ready trunk pairs on every major crest).
export const CLAPPING_CIRCLE_GROVE_TREES = [
  // Large West mound (petal 894 — 5 shade trees, 2 hammock pairs + inner crest shade tree)
  [143.6, 303.2], // 0: W1
  [143.2, 308.0], // 1: W2
  [143.6, 313.2], // 2: W3
  [145.4, 317.8], // 3: W4
  [148.2, 309.6], // 4: W5
  // Large East mound (petal 898 — 5 shade trees, 2 hammock pairs + outer crest shade tree)
  [180.6, 302.4], // 5: E1
  [178.4, 306.8], // 6: E2
  [178.6, 312.8], // 7: E3
  [181.2, 317.0], // 8: E4
  [183.4, 309.8], // 9: E5
  // SW mound (petal 895 — 2 shade trees, 1 hammock pair)
  [153.2, 328.4], // 10: SW1
  [157.6, 326.4], // 11: SW2
  // SE mound (petal 896 — 2 shade trees, 1 hammock pair)
  [168.4, 325.2], // 12: SE1
  [172.2, 328.4], // 13: SE2
  // NW mound (petal 893 — 2 shade trees, 1 hammock pair)
  [153.2, 292.6], // 14: NW1
  [157.2, 295.2], // 15: NW2
  // NE mound (petal 897 — 2 shade trees framing the NE lawn crest)
  [168.4, 294.8], // 16: NE1
  [172.4, 292.2], // 17: NE2
];

// 7 authentic Purdue ENO Doublenest hammocks strung between real grove tree trunks
const HAMMOCK_SPECS = [
  {
    a: 0, b: 1, // West mound north pair
    mainColor: '#cfb991', trimColor: '#1f2329', // Purdue Old Gold & Black
    occupant: {
      name: 'Maya Patel', major: 'Aeronautical & Astronautical Engineering',
      hoodie: '#232832', pants: '#34495e', skin: '#c48f65', hair: '#1d1917',
      pose: 'laptop', bagColor: '#2c3e50',
      line: 'First sunny afternoon all week and half of Purdue immediately claimed the Clapping Circle trees. Way better than studying in WALC.',
    },
  },
  {
    a: 2, b: 3, // West mound south pair
    mainColor: '#256b7a', trimColor: '#1b3556', // Teal & Navy ENO
    occupant: {
      name: 'Caleb Kowalski', major: 'Mechanical Engineering',
      hoodie: '#c9a66b', pants: '#27313d', skin: '#e5bea0', hair: '#5a3d28',
      pose: 'nap', capColor: '#1f2329', bagColor: '#7a2e2e',
      line: 'Pro tip: hang your ENO on the west hill by Clapping Circle. You get golden sunset light and a front-row seat to tour groups clapping.',
    },
  },
  {
    a: 5, b: 6, // East mound north pair
    mainColor: '#2f6b47', trimColor: '#9db854', // Forest & Lime ENO
    occupant: {
      name: 'Hannah Brooks', major: 'Computer Science',
      hoodie: '#5b3a4a', pants: '#2b3340', skin: '#f0ccb0', hair: '#8d5d38',
      pose: 'phone', bagColor: '#354f52',
      line: 'Every time someone tests the Clapping Circle echo I lose my place in my CS 251 notes, still not leaving this hammock though.',
    },
  },
  {
    a: 7, b: 8, // East mound south pair — empty swaying ENO with backpack on grass
    mainColor: '#a63434', trimColor: '#252930', // Crimson & Charcoal ENO
    occupant: null,
    bagColor: '#3a4a5e',
  },
  {
    a: 10, b: 11, // SW mound pair
    mainColor: '#c96b2c', trimColor: '#3a4452', // Burnt Orange & Slate ENO
    occupant: {
      name: 'Devon Carter', major: 'Electrical Engineering',
      hoodie: '#32485c', pants: '#252930', skin: '#8d5b3e', hair: '#181615',
      pose: 'headphones', bagColor: '#4a5d3f',
      line: 'I keep an ENO in my backpack from April through October just in case West Lafayette gives us two hours of real sun.',
    },
  },
  {
    a: 12, b: 13, // SE mound pair
    mainColor: '#3b6ea5', trimColor: '#e8dfc8', // Sky Blue & Cream ENO
    occupant: {
      name: 'Chloe Kim', major: 'Industrial Design',
      hoodie: '#d8cfb8', pants: '#34495e', skin: '#e8c4a4', hair: '#1a1818',
      pose: 'book', bagColor: '#8c5a3c',
      line: 'Watch your backpack down on the grass, the Academy Park squirrels know how to unzip side pockets if you smell like a granola bar.',
    },
  },
  {
    a: 14, b: 15, // NW mound pair — empty swaying ENO
    mainColor: '#7a2e3a', trimColor: '#d4b46a', // Maroon & Gold ENO
    occupant: null,
    bagColor: '#2d3b2d',
  },
];

// Build a curved double-sided catenary ENO hammock trough along local X in [-halfLen, +halfLen]
// Ends are gathered narrow at y = 0; belly widens & dips smoothly by `sag` in the middle.
function buildHammockBodyGeometry(bodyLen, sag, halfWidth, isTrim = false) {
  const segU = 14;
  const segV = isTrim ? 3 : 8;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU; // 0..1 along length
    const x = (u - 0.5) * bodyLen;
    const endT = 4 * u * (1 - u); // 0 at ends, 1 at center
    const catenaryY = -sag * Math.pow(endT, 0.85);
    const widthHere = 0.04 + (halfWidth - 0.04) * Math.pow(endT, 0.55);
    const depthHere = 0.02 + 0.24 * Math.pow(endT, 0.72);

    for (let iv = 0; iv <= segV; iv++) {
      let s; // -1..+1 across width
      if (!isTrim) {
        s = (iv / segV) * 2 - 1;
      } else {
        // Side trim strips along outer edges (we build both sides by mirroring or full band)
        s = (iv / segV) * 2 - 1;
      }
      const z = s * widthHere;
      // U-shaped cradle cross-section: edges curve upward smoothly
      const wallLift = depthHere * (s * s);
      const y = catenaryY + wallLift;
      positions.push(x, y, z);
      uvs.push(u, (s + 1) * 0.5);
    }
  }

  const row = segV + 1;
  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * row + iv;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Build outer trim edge ribbons along both borders of the ENO hammock for two-tone contrast
function buildHammockTrimGeometry(bodyLen, sag, halfWidth) {
  const segU = 14;
  const positions = [];
  const indices = [];
  let vertOffset = 0;

  for (const side of [-1, 1]) {
    const s0 = side * 0.72;
    const s1 = side * 1.02;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const x = (u - 0.5) * bodyLen;
      const endT = 4 * u * (1 - u);
      const catenaryY = -sag * Math.pow(endT, 0.85);
      const widthHere = 0.04 + (halfWidth - 0.04) * Math.pow(endT, 0.55);
      const depthHere = 0.02 + 0.24 * Math.pow(endT, 0.72);
      for (const s of [s0, s1]) {
        positions.push(x, catenaryY + depthHere * (s * s) + 0.006, s * widthHere);
      }
    }
    for (let iu = 0; iu < segU; iu++) {
      const a = vertOffset + iu * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
    vertOffset += (segU + 1) * 2;
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildLoungingStudent(occ, shared) {
  const group = new T.Group();
  const matHoodie = new T.MeshLambertMaterial({ color: occ.hoodie });
  const matPants = new T.MeshLambertMaterial({ color: occ.pants });
  const matSkin = new T.MeshLambertMaterial({ color: occ.skin });
  const matHair = new T.MeshLambertMaterial({ color: occ.hair });

  // Reclining torso resting smoothly inside the hammock curve (head toward -X, feet toward +X)
  const torso = new T.Mesh(shared.torsoGeo, matHoodie);
  torso.position.set(-0.24, 0.21, 0);
  torso.rotation.z = -1.24; // Reclined ~19 deg back inside the sling
  group.add(torso);

  // Head resting on hammock pillow-end
  const head = new T.Mesh(shared.headGeo, matSkin);
  head.position.set(-0.62, 0.34, 0);
  group.add(head);

  const hair = new T.Mesh(shared.hairGeo, matHair);
  hair.position.set(-0.64, 0.39, 0);
  hair.rotation.z = 0.35;
  group.add(hair);

  // Legs relaxed & slightly bent inside the hammock
  for (const side of [-1, 1]) {
    const thigh = new T.Mesh(shared.thighGeo, matPants);
    thigh.position.set(0.24, 0.16, side * 0.10);
    thigh.rotation.z = 1.38 + (side > 0 ? 0.12 : -0.05);
    group.add(thigh);

    const shin = new T.Mesh(shared.shinGeo, matPants);
    shin.position.set(0.62, 0.21, side * 0.09);
    shin.rotation.z = 1.72 + (side > 0 ? -0.10 : 0.08);
    group.add(shin);

    const shoe = new T.Mesh(shared.shoeGeo, shared.shoeMat);
    shoe.position.set(0.84, 0.29, side * 0.09);
    shoe.rotation.z = 0.35;
    group.add(shoe);
  }

  // Arms & pose-specific props
  if (occ.pose === 'laptop') {
    for (const side of [-1, 1]) {
      const arm = new T.Mesh(shared.armGeo, matHoodie);
      arm.position.set(-0.14, 0.27, side * 0.20);
      arm.rotation.set(side * 0.28, 0, -0.75);
      group.add(arm);
    }
    const base = new T.Mesh(shared.laptopBaseGeo, shared.metalMat);
    base.position.set(0.08, 0.29, 0);
    base.rotation.z = -0.18;
    group.add(base);
    const screen = new T.Mesh(shared.laptopScreenGeo, shared.screenMat);
    screen.position.set(0.22, 0.41, 0);
    screen.rotation.z = 0.24;
    group.add(screen);
  } else if (occ.pose === 'nap') {
    // Hands behind head + baseball cap tilted over face
    for (const side of [-1, 1]) {
      const arm = new T.Mesh(shared.armGeo, matHoodie);
      arm.position.set(-0.46, 0.31, side * 0.22);
      arm.rotation.set(side * 0.55, 0, 0.72);
      group.add(arm);
    }
    const capMat = new T.MeshLambertMaterial({ color: occ.capColor || '#1f2329' });
    const cap = new T.Mesh(shared.capGeo, capMat);
    cap.position.set(-0.60, 0.43, 0);
    cap.rotation.z = -0.35;
    group.add(cap);
    const brim = new T.Mesh(shared.brimGeo, capMat);
    brim.position.set(-0.48, 0.43, 0);
    brim.rotation.z = -0.25;
    group.add(brim);
  } else if (occ.pose === 'phone' || occ.pose === 'book') {
    for (const side of [-1, 1]) {
      const arm = new T.Mesh(shared.armGeo, matHoodie);
      arm.position.set(-0.18, 0.29, side * 0.18);
      arm.rotation.set(side * 0.35, 0, -0.58);
      group.add(arm);
    }
    const item = new T.Mesh(
      occ.pose === 'phone' ? shared.phoneGeo : shared.bookGeo,
      occ.pose === 'phone' ? shared.screenMat : shared.bookMat
    );
    item.position.set(-0.08, 0.47, 0);
    item.rotation.z = 0.45;
    group.add(item);
  } else if (occ.pose === 'headphones') {
    for (const side of [-1, 1]) {
      const arm = new T.Mesh(shared.armGeo, matHoodie);
      arm.position.set(-0.22, 0.24, side * 0.22);
      arm.rotation.set(side * 0.12, 0, -1.25);
      group.add(arm);
      const cup = new T.Mesh(shared.earcupGeo, shared.strapMat);
      cup.position.set(-0.61, 0.35, side * 0.16);
      group.add(cup);
    }
    const band = new T.Mesh(shared.headbandGeo, shared.strapMat);
    band.position.set(-0.63, 0.42, 0);
    band.rotation.y = Math.PI * 0.5;
    group.add(band);
  }

  return group;
}

export function createClappingHammocks(scene, world) {
  const root = new T.Group();
  root.name = 'Clapping Circle Sunny Hammocks';
  scene.add(root);

  const shared = {
    strapMat: new T.MeshLambertMaterial({ color: '#1e2126' }),
    metalMat: new T.MeshLambertMaterial({ color: '#b8c0ca' }),
    screenMat: new T.MeshBasicMaterial({ color: '#9ed8f5' }),
    bookMat: new T.MeshLambertMaterial({ color: '#c4a46a' }),
    shoeMat: new T.MeshLambertMaterial({ color: '#e6e4de' }),
    treeWrapGeo: new T.CylinderGeometry(0.285, 0.295, 0.11, 10),
    carabinerGeo: new T.BoxGeometry(0.055, 0.032, 0.032),
    ropeGeo: new T.CylinderGeometry(0.014, 0.014, 1.0, 5),
    torsoGeo: new T.BoxGeometry(0.36, 0.56, 0.22),
    headGeo: new T.SphereGeometry(0.145, 9, 7),
    hairGeo: new T.SphereGeometry(0.152, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    thighGeo: new T.CylinderGeometry(0.072, 0.064, 0.44, 6),
    shinGeo: new T.CylinderGeometry(0.062, 0.050, 0.42, 6),
    shoeGeo: new T.BoxGeometry(0.11, 0.08, 0.20),
    armGeo: new T.CylinderGeometry(0.048, 0.042, 0.42, 6),
    laptopBaseGeo: new T.BoxGeometry(0.26, 0.022, 0.34),
    laptopScreenGeo: new T.BoxGeometry(0.02, 0.22, 0.34),
    capGeo: new T.SphereGeometry(0.155, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52),
    brimGeo: new T.BoxGeometry(0.16, 0.02, 0.20),
    phoneGeo: new T.BoxGeometry(0.02, 0.14, 0.08),
    bookGeo: new T.BoxGeometry(0.04, 0.24, 0.18),
    earcupGeo: new T.CylinderGeometry(0.055, 0.055, 0.035, 7),
    headbandGeo: new T.TorusGeometry(0.155, 0.016, 5, 12, Math.PI),
    bagGeo: new T.BoxGeometry(0.32, 0.40, 0.20),
    bagPocketGeo: new T.BoxGeometry(0.24, 0.18, 0.06),
  };

  const bodyLen = 2.86;
  const sag = 0.54;
  const halfWidth = 0.54;
  const bodyGeo = buildHammockBodyGeometry(bodyLen, sag, halfWidth);
  const trimGeo = buildHammockTrimGeometry(bodyLen, sag, halfWidth);

  const entries = [];
  const talkables = [];

  for (let i = 0; i < HAMMOCK_SPECS.length; i++) {
    const spec = HAMMOCK_SPECS[i];
    const [ax, az] = CLAPPING_CIRCLE_GROVE_TREES[spec.a];
    const [bx, bz] = CLAPPING_CIRCLE_GROVE_TREES[spec.b];
    const gA = world.ground(ax, az);
    const gB = world.ground(bx, bz);
    const midX = (ax + bx) * 0.5;
    const midZ = (az + bz) * 0.5;
    const gMid = world.ground(midX, midZ);

    // Ensure hammock belly clears the sloped hill crest by >= 0.72m at its lowest point
    const minAttach = Math.max(gA, gB, gMid) + 1.56;
    const attachYA = Math.max(gA + 1.55, minAttach);
    const attachYB = Math.max(gB + 1.55, minAttach);
    const span = Math.hypot(bx - ax, bz - az);
    const heading = Math.atan2(-(bz - az), bx - ax); // local +X points from tree A -> tree B

    // 1) Tree-hugger straps wrapped securely around both real tree trunks
    const wrapA = new T.Mesh(shared.treeWrapGeo, shared.strapMat);
    wrapA.position.set(ax, attachYA, az);
    root.add(wrapA);

    const wrapB = new T.Mesh(shared.treeWrapGeo, shared.strapMat);
    wrapB.position.set(bx, attachYB, bz);
    root.add(wrapB);

    // 2) Pivot at the midpoint between the two trunk attachment points (rotates around local X for natural breeze sway!)
    const pivot = new T.Group();
    pivot.position.set(midX, (attachYA + attachYB) * 0.5, midZ);
    pivot.rotation.y = heading;
    root.add(pivot);

    // Slight tilt if one trunk is higher on the hill slope
    const dyHalf = (attachYB - attachYA) * 0.5;
    const endOffset = bodyLen * 0.5;
    const dropAtEnd = 0.24;

    // Suspension straps descending cleanly from each trunk wrap to the gathered hammock ends
    const makeStrap = (trunkX, trunkY, endX, endY) => {
      const vA = new T.Vector3(trunkX, trunkY, 0);
      const vB = new T.Vector3(endX, endY, 0);
      const diff = vB.clone().sub(vA);
      const len = diff.length();
      const strap = new T.Mesh(shared.ropeGeo, shared.strapMat);
      strap.position.copy(vA).lerp(vB, 0.5);
      strap.scale.set(1, len, 1);
      strap.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), diff.normalize());
      pivot.add(strap);

      const biner = new T.Mesh(shared.carabinerGeo, shared.metalMat);
      biner.position.set(endX, endY, 0);
      pivot.add(biner);
    };

    const halfSpan = span * 0.5;
    makeStrap(-halfSpan + 0.26, -dyHalf, -endOffset, -dropAtEnd);
    makeStrap(halfSpan - 0.26, dyHalf, endOffset, -dropAtEnd);

    // 3) Two-tone ENO nylon hammock body + trim edges
    const slingGroup = new T.Group();
    slingGroup.position.set(0, -dropAtEnd, 0);
    pivot.add(slingGroup);

    const mainMat = new T.MeshLambertMaterial({ color: spec.mainColor, side: T.DoubleSide });
    const trimMat = new T.MeshLambertMaterial({ color: spec.trimColor, side: T.DoubleSide });
    const bodyMesh = new T.Mesh(bodyGeo, mainMat);
    const trimMesh = new T.Mesh(trimGeo, trimMat);
    slingGroup.add(bodyMesh, trimMesh);

    // 4) Lounging Purdue student (if occupied)
    if (spec.occupant) {
      const student = buildLoungingStudent(spec.occupant, shared);
      student.position.set(0, -sag + 0.08, 0);
      slingGroup.add(student);

      talkables.push({
        position: new T.Vector3(midX, gMid + 1.1, midZ),
        profile: {
          name: spec.occupant.name,
          major: { name: spec.occupant.major },
          complaint: spec.occupant.line,
        },
      });
    }

    // 5) Backpack resting on the grass under/beside the hammock
    const bagColor = spec.occupant?.bagColor || spec.bagColor || '#2f3e46';
    const bagMat = new T.MeshLambertMaterial({ color: bagColor });
    const bagGroup = new T.Group();
    const bagOffX = midX + Math.sin(heading) * 0.65;
    const bagOffZ = midZ + Math.cos(heading) * 0.65;
    bagGroup.position.set(bagOffX, world.ground(bagOffX, bagOffZ) + 0.20, bagOffZ);
    bagGroup.rotation.set(-0.22, heading + 0.4 + i * 0.7, 0.08);
    const bagMain = new T.Mesh(shared.bagGeo, bagMat);
    const bagPocket = new T.Mesh(shared.bagPocketGeo, shared.strapMat);
    bagPocket.position.set(0, -0.05, 0.11);
    bagGroup.add(bagMain, bagPocket);
    root.add(bagGroup);

    entries.push({
      pivot,
      phase: i * 1.17 + 0.35,
      amp: spec.occupant ? 0.055 : 0.095,
      speed: spec.occupant ? 1.15 : 1.55,
    });
  }

  let active = false;

  function isSunnyHammockTime(hour, weather) {
    const clearSky = !weather || weather.kind === 'clear';
    return clearSky && hour >= 9.0 && hour <= 19.35;
  }

  function update(hour, t, camera, weather) {
    const dist = Math.hypot(camera.x - CLAPPING_CENTER.x, camera.z - CLAPPING_CENTER.z);
    const sunny = isSunnyHammockTime(hour, weather);
    active = sunny && dist < 95;
    root.visible = active;
    if (!active) return 0;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      e.pivot.rotation.x = Math.sin(t * e.speed + e.phase) * e.amp;
    }
    return entries.length;
  }

  function nearby(player, range) {
    if (!active) return null;
    let closest = null;
    let best = range;
    for (let i = 0; i < talkables.length; i++) {
      const item = talkables[i];
      const d2 = player.distanceToSquared(item.position);
      if (d2 < best) {
        best = d2;
        closest = item;
      }
    }
    return closest;
  }

  return {
    update,
    nearby,
    count: entries.length,
    isActive: () => active,
  };
}
