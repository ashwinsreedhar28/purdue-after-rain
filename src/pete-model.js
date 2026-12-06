import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

const skin = '#98755e', gold = '#c29b4d', brightGold = '#dbb462', cloth = '#222024', trim = '#624b33';
const iron = '#3c3f44', leather = '#211b1a', ivory = '#d9bfa0';
export const hammerImpactPhase = .40;

const hammerFace = new T.Vector3(.498, .86, .04);
const strikeNormal = new T.Vector3(0, -.87, .50).normalize();
const strikeHandle = new T.Vector3(0, .50, .87).normalize();
const strikeRotation = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(strikeNormal, strikeHandle, new T.Vector3().crossVectors(strikeNormal, strikeHandle))
);
const unit = new T.SphereGeometry(1, 18, 12);
const material = new T.MeshStandardMaterial({
  vertexColors: true, roughness: .78, metalness: .06, emissive: '#a76935', emissiveIntensity: .23,
});
material.onBeforeCompile = shader => {
  const varying = 'varying vec3 peteSurface;';
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\n' + varying)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\npeteSurface = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + varying)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 p = peteSurface;
      float grain = sin(p.x*151.0+p.y*83.0)*sin(p.z*119.0-p.y*147.0);
      float patina = sin(p.x*15.0+p.y*9.0)*sin(p.z*19.0-p.y*23.0);
      float detail = 1.0-smoothstep(.003,.021,length(fwidth(p)));
      diffuseColor.rgb *= .95 + patina*.065 + grain*.075*detail;
    `)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Keep the warm glow on Pete's face and gold trim without adding a scene light.
      totalEmissiveRadiance *= diffuseColor.rgb;
    `);
};
const hatMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .30, metalness: .38 });
enhanceCharacterMaterial(material);
enhanceCharacterMaterial(hatMaterial);

function buildBatch(build) {
  const parts = [];
  function add(source, color, x = 0, y = 0, z = 0, angle = 0) {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    if (geometry.attributes.uv) geometry.deleteAttribute('uv');
    geometry.rotateZ(angle).translate(x, y, z);
    const rgb = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  const egg = (x, y, z, w, h, d, color, angle) => add(unit.clone().scale(w, h, d), color, x, y, z, angle);
  const box = (x, y, z, w, h, d, color, angle) => add(new T.BoxGeometry(w, h, d), color, x, y, z, angle);
  function line(points, radius, color) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    add(new T.TubeGeometry(curve, Math.max(7, points.length * 3), radius, 6, false), color);
  }
  build({ add, egg, box, line });
  const batch = mergeGeometries(parts);
  parts.forEach(geometry => geometry.dispose());
  return batch;
}

function piece(parent, x, y, z, build) {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  group.add(new T.Mesh(buildBatch(build), material));
  return group;
}

export function makePete(scene) {
  const model = new T.Group();
  model.name = 'Purdue Pete';
  model.visible = false;
  scene.add(model);
  const torso = piece(model, 0, 1.98, 0, ({ egg, box, line }) => {
    egg(0, .38, 0, .66, .78, .37, cloth);
    egg(0, -.14, 0, .54, .39, .34, leather);
    egg(0, .78, -.04, .73, .34, .33, cloth);
    egg(0, 1.02, .01, .29, .38, .24, skin);
    // Bold Old Gold collar & lower Purdue sweater striping
    egg(0, .96, .015, .355, .112, .335, gold);
    egg(0, .86, .015, .385, .045, .345, brightGold);
    egg(0, -.02, .005, .60, .062, .362, gold);
    egg(0, .07, .005, .625, .042, .368, brightGold);
    box(0, -.23, .337, .95, .12, .048, trim);
    box(.02, -.23, .369, .21, .13, .05, brightGold);
    line([[-.49, .67, .24], [-.43, .43, .33], [-.40, .06, .27]], .020, gold);
    line([[.49, .67, .24], [.43, .43, .33], [.40, .06, .27]], .020, gold);
  });
  // The letter is curved slightly forward of the chest so the front stays legible in the fog.
  const badge = new T.Shape([[-.185, .25], [.10, .25], [.186, .2], [.186, .07], [.10, .015], [-.03, .015], [-.06, -.14], [-.18, -.14], [-.12, .17], [-.20, .17]].map(([x, y]) => new T.Vector2(x, y)));
  badge.holes = [new T.Path([[-.015, .16], [.083, .16], [.098, .108], [-.035, .108]].map(([x, y]) => new T.Vector2(x, y)))];
  const chest = new T.Mesh(new T.ShapeGeometry(badge), new T.MeshLambertMaterial({ color: '#deb864', emissive: '#3e2f12' }));
  chest.position.set(0, .55, .374);
  torso.add(chest);

  const head = piece(torso, 0, 1.25, .025, ({ egg, add, line }) => {
    const face = new T.LatheGeometry([
      [.02, -.43], [.17, -.436], [.28, -.38], [.36, -.30], [.405, -.16],
      [.412, .055], [.385, .29], [.31, .405], [.19, .47], [.02, .49],
    ].map(([r, y]) => new T.Vector2(r, y)), 32).scale(1, 1, .83);
    const surface = face.attributes.position;
    for (let i = 0; i < surface.count; i++) {
      const x = surface.getX(i), y = surface.getY(i), z = surface.getZ(i);
      if (z <= .08) continue;
      const cheek = Math.exp(-((Math.abs(x) - .227) ** 2 / .012 + (y + .09) ** 2 / .009));
      const chin = Math.exp(-(x * x / .055 + (y + .31) ** 2 / .009));
      surface.setZ(i, z + cheek * .093 + chin * .069);
    }
    face.computeVertexNormals();
    add(face, skin);
    for (const side of [-1, 1]) {
      egg(side * .391, -.036, .014, .084, .143, .083, skin, side * -.18);
      egg(side * .425, -.048, .072, .032, .074, .019, '#56342c');
      egg(side * .172, .079, .281, .126, .083, .081, '#39201c', side * .19);
      egg(side * .174, .075, .336, .084, .039, .031, '#d1c2aa', side * .19);
      egg(side * .161, .074, .361, .028, .032, .014, '#73402e');
      egg(side * .160, .073, .371, .014, .023, .010, '#0f0c10');
      egg(side * .153, .085, .382, .007, .007, .005, '#fff5e4');
      egg(side * .178, .16, .277, .149, .060, .09, '#82604e', side * .32);
      // Expressive bold vintage mascot brows
      line([[side * .058, .122, .368], [side * .157, .164, .380], [side * .289, .180, .306]], .029, '#231816');
      line([[side * .081, -.104, .368], [side * .163, -.155, .337], [side * .216, -.224, .28]], .013, '#67382c');
      line([[side * .13, .008, .352], [side * .20, .011, .349], [side * .259, .043, .307]], .010, '#74463a');
      line([[side * .09, .239, .314], [side * .17, .252, .307], [side * .250, .242, .270]], .008, '#664d44');
    }
    line([[.25, .01, .321], [.274, -.075, .351], [.258, -.143, .310]], .010, '#5c4237');
    egg(0, .022, .320, .080, .156, .105, '#a87f64', -.08);
    egg(.012, -.093, .388, .085, .064, .077, '#a5765c');
    for (const x of [-.062, .075]) egg(x, -.123, .393, .026, .016, .023, '#482b25');
    // Sculpted vintage mascot mustache & grin readability
    line([[-.22, -.195, .318], [-.08, -.156, .375], [0, -.162, .384], [.08, -.156, .375], [.22, -.195, .318]], .020, '#3a2721');
    egg(0, -.227, .322, .206, .071, .047, '#241616', .071);
    egg(.013, -.249, .341, .18, .043, .026, '#855241', .071);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .041;
      egg(x, -.218 + x * .15, .363 - x * x * .63, .018, .023 + (i % 3) * .004, .013, ivory);
    }
  });

  // Gleaming Old Gold vintage Boilermaker hard hat with raised crest & brim trim
  const hatShell = new T.Mesh(buildBatch(({ add, egg, line }) => {
    const hat = new T.LatheGeometry([
      [.02, .52], [.14, .516], [.27, .475], [.37, .384], [.408, .255], [.458, .237], [.473, .203], [.419, .179],
    ].reverse().map(([r, y]) => new T.Vector2(r, y + .15)), 32).scale(1.07, 1, 1.06);
    add(hat, '#b68c3e', 0, 0, -.015);
    egg(0, .354, .084, .492, .043, .462, brightGold, .042);
    egg(0, .337, .305, .434, .037, .234, '#9a7838', .038);
    // Raised metallic hard-hat center rib & side accent ribs
    line([[0, .675, -.20], [0, .676, .01], [.008, .635, .218], [.016, .558, .350]], .034, '#e4c372');
    line([[-.36, .469, .240], [-.22, .494, .368], [.020, .495, .399], [.28, .475, .328]], .016, '#272326');
    // Front black & gold Boilermaker hard-hat emblem plate
    egg(.012, .515, .398, .082, .062, .022, '#221f22');
    egg(.012, .515, .414, .054, .040, .014, '#edd082');
  }), hatMaterial);
  head.add(hatShell);

  function arm(side) {
    const shoulder = piece(torso, side * .62, .70, 0, ({ egg, line }) => {
      egg(side * .095, -.13, 0, .28, .33, .29, cloth, side * .19);
      egg(side * .17, -.41, .012, .234, .41, .228, skin, side * .22);
      egg(side * .146, -.45, .132, .124, .255, .12, '#af7252', side * .15);
      // Double Old Gold Boilermaker sleeve stripes
      line([[side * -.04, -.28, .14], [side * .14, -.31, .236], [side * .364, -.29, .135]], .032, brightGold);
      line([[side * -.03, -.35, .14], [side * .14, -.38, .232], [side * .355, -.36, .135]], .020, gold);
    });
    const forearm = piece(shoulder, side * .195, -.67, .035, ({ egg, line }) => {
      egg(side * .028, -.23, .02, .181, .32, .163, skin, side * -.13);
      egg(side * .014, -.18, .105, .137, .25, .09, '#aa6e51', side * -.20);
      egg(0, -.48, .019, .151, .178, .131, leather);
      for (let i = 0; i < 4; i++) egg((i - 1.5) * .059, -.55, .105, .034, .069, .046, '#4a3730');
      line([[-.15, -.39, .04], [0, -.39, .154], [.15, -.39, .04]], .022, brightGold);
    });
    return { shoulder, forearm };
  }
  const weaponArm = arm(-1), freeArm = arm(1);
  // Keep hammer origin, local frame, and end-cap coordinates exact for strike contact accuracy!
  const hammer = piece(weaponArm.forearm, 0, -.49, .12, ({ add, box, line }) => {
    add(new T.CylinderGeometry(.055, .074, 1.76, 12), '#5f4935', 0, .02, .04);
    for (let i = 0; i < 7; i++) add(new T.CylinderGeometry(.064, .064, .035, 10), '#271f21', 0, -.46 + i * .07, .04);
    add(new T.CylinderGeometry(.254, .254, .94, 8, 1).rotateZ(Math.PI / 2), iron, 0, .86, .04);
    // Gold center collar on mallet head
    add(new T.CylinderGeometry(.262, .262, .11, 8, 1).rotateZ(Math.PI / 2), gold, 0, .86, .04);
    for (const x of [-.46, .46]) {
      add(new T.CylinderGeometry(.26, .26, .076, 8).rotateZ(Math.PI / 2), '#645f61', x, .86, .04);
      box(x * .96, .86, .252, .05, .059, .021, '#b69967');
    }
    line([[-.38, .99, .17], [-.15, 1.064, .174], [.16, 1.046, .168], [.40, 1.05, .16]], .012, '#a79b8e');
  });
  hammer.name = 'Pete’s hammer';
  hammer.rotation.z = Math.PI * .37;
  hammer.rotation.x = -.5;

  function leg(side) {
    const hip = piece(model, side * .277, 1.88, 0, ({ egg, line }) => {
      egg(0, -.38, 0, .264, .55, .27, cloth);
      line([[side * .19, -.04, .12], [side * .22, -.36, .14], [side * .185, -.70, .12]], .032, gold);
    });
    const knee = piece(hip, 0, -.87, .015, ({ egg, box }) => {
      egg(0, -.21, 0, .198, .378, .21, cloth);
      egg(0, -.65, .113, .206, .163, .341, leather);
      box(0, -.795, .096, .402, .078, .61, '#16161a');
      for (let i = 0; i < 4; i++) box(0, -.535 + i * .045, .25 - i * .024, .177, .014, .035, '#8c7866');
    });
    return { hip, knee };
  }
  const left = leg(-1), right = leg(1);
  const shadow = new T.Mesh(new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({ color: '#13151b', transparent: true, opacity: .30, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.05, .73, 1);
  shadow.position.y = -.007;
  model.add(shadow);

  function setAirHeight(height = 0) {
    const h = Math.max(0, height);
    shadow.position.y = -.007 - h;
    if (h <= .001) {
      shadow.scale.set(1.05, .73, 1);
      shadow.material.opacity = .30;
      return;
    }
    const spread = 1 + Math.min(.75, h * .07);
    shadow.scale.set(1.05 * spread, .73 * spread, 1);
    shadow.material.opacity = .30 / (1 + h * .14);
  }

  function run(distance, hard = false) {
    const stride = distance * (hard ? 2.45 : 2.25), swing = Math.sin(stride);
    const legGain = hard ? .78 : .67;
    const kneeGain = hard ? .96 : .86;
    for (const [leg, phase] of [[left, stride], [right, stride + Math.PI]]) {
      leg.hip.rotation.x = Math.sin(phase) * legGain;
      leg.knee.rotation.x = Math.max(.08, Math.cos(phase) * kneeGain);
    }
    torso.position.set(0, (hard ? 1.90 : 1.94) + Math.abs(swing) * (hard ? .17 : .13), 0);
    torso.rotation.x = hard ? .28 : .19;
    torso.rotation.z = swing * (hard ? .05 : .035);
    head.rotation.set(hard ? -.22 : -.16, 0, -.08);
    weaponArm.shoulder.rotation.set((hard ? -.92 : -.80) + swing * (hard ? .26 : .18), .12, -.30);
    weaponArm.forearm.rotation.set(hard ? -.96 : -.86, 0, 0);
    hammer.rotation.set(-.5, 0, Math.PI * .37);
    freeArm.shoulder.rotation.set(swing * (hard ? .82 : .68), 0, .22);
    freeArm.forearm.rotation.x = hard ? -.68 : -.52;
  }

  // Expressive crouch / mid-air athletic bound / landing compression pose for Hard-mode leaps
  function leap(progress, crouch = 0) {
    if (crouch > 0) {
      const c = Math.min(1, crouch);
      left.hip.rotation.x = -.62 * c;
      left.knee.rotation.x = 1.15 * c;
      right.hip.rotation.x = -.32 * c;
      right.knee.rotation.x = 1.05 * c;
      torso.position.set(0, 1.94 - .36 * c, .12 * c);
      torso.rotation.set(.19 + .30 * c, 0, -.04 * c);
      head.rotation.set(-.32 * c, 0, -.05);
      weaponArm.shoulder.rotation.set(-1.35 * c - .65 * (1 - c), -.10 * c, -.34);
      weaponArm.forearm.rotation.set(-1.05, 0, 0);
      hammer.rotation.set(-.95 * c - .5 * (1 - c), 0, Math.PI * .32);
      freeArm.shoulder.rotation.set(.62 * c, 0, .30);
      freeArm.forearm.rotation.x = -.72;
      return;
    }
    const t = T.MathUtils.clamp(progress, 0, 1);
    const apex = Math.sin(t * Math.PI);
    const descend = Math.max(0, (t - .55) / .45);
    // Lead knee drives high forward, trailing leg sweeps back, then braces for touchdown
    left.hip.rotation.x = T.MathUtils.lerp(-1.05, -.48, descend);
    left.knee.rotation.x = T.MathUtils.lerp(.98, .55, descend);
    right.hip.rotation.x = T.MathUtils.lerp(.88, -.32, descend);
    right.knee.rotation.x = T.MathUtils.lerp(.42, .82, descend);
    torso.position.set(0, 1.98 + apex * .10 - descend * .12, .14 * apex);
    torso.rotation.set(.36 - .08 * descend, 0, -.06 * apex);
    head.rotation.set(-.26 + .08 * descend, 0, -.06);
    // Hammer sweeps high overhead at apex like a powerhouse slam
    weaponArm.shoulder.rotation.set(T.MathUtils.lerp(-1.55, -2.18, apex), -.20 * apex, -.26);
    weaponArm.forearm.rotation.set(T.MathUtils.lerp(-.92, -.72, apex), 0, 0);
    hammer.rotation.set(T.MathUtils.lerp(-.90, -1.85, apex), 0, T.MathUtils.lerp(Math.PI * .32, .12, apex));
    freeArm.shoulder.rotation.set(T.MathUtils.lerp(-.85, -.35, descend), 0, .42);
    freeArm.forearm.rotation.x = -.48;
  }

  const upperArm = weaponArm.forearm.position.clone();
  const lowerArm = hammer.position.clone();
  const upperLength = upperArm.length(), lowerLength = lowerArm.length();
  const upperDirection = upperArm.normalize(), lowerDirection = lowerArm.normalize();
  const strikeWrist = new T.Vector3(), reachDirection = new T.Vector3(), bend = new T.Vector3();
  const elbow = new T.Vector3(), forearmDirection = new T.Vector3();
  const shoulderPose = new T.Quaternion(), forearmPose = new T.Quaternion(), hammerPose = new T.Quaternion();
  const inverseTorso = new T.Quaternion(), inverseShoulder = new T.Quaternion();

  let strikeDip = 0;
  function strikeBody(blow) {
    torso.position.set(0, 1.94 - blow * (.34 + strikeDip), blow * .40);
    torso.rotation.x = .60 * blow - .14;
    torso.rotation.z = -.16 + blow * .21;
  }

  function aimStrike(target) {
    const { shoulder } = weaponArm;
    strikeDip = Math.max(0, 1.38 - target.y) * .75;
    strikeBody(1);
    // Put the center of the flat cap at the contact point and solve the arm back to its grip.
    inverseTorso.copy(torso.quaternion).invert();
    strikeWrist.copy(hammerFace).applyQuaternion(strikeRotation).negate().add(target)
      .sub(torso.position).applyQuaternion(inverseTorso);
    reachDirection.copy(strikeWrist).sub(shoulder.position).normalize();
    const reach = T.MathUtils.clamp(strikeWrist.distanceTo(shoulder.position),
      upperLength - lowerLength + .01, upperLength + lowerLength - .01);
    const along = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach);
    bend.set(-1, -.20, -.24).addScaledVector(reachDirection, -bend.dot(reachDirection)).normalize();
    elbow.copy(reachDirection).multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
    shoulderPose.setFromUnitVectors(upperDirection, forearmDirection.copy(elbow).normalize());
    inverseShoulder.copy(shoulderPose).invert();
    forearmDirection.copy(reachDirection).multiplyScalar(reach).sub(elbow).normalize().applyQuaternion(inverseShoulder);
    forearmPose.setFromUnitVectors(lowerDirection, forearmDirection);
    hammerPose.copy(forearmPose).invert().multiply(inverseShoulder).multiply(inverseTorso).multiply(strikeRotation);
  }

  function strike(phase) {
    const smooth = x => x * x * (3 - 2 * x);
    const blow = phase < hammerImpactPhase ? smooth(phase / hammerImpactPhase)
      : 1 - smooth(Math.min(1, (phase - hammerImpactPhase) / .46));
    for (const [leg, angle] of [[left, -.28], [right, .29]]) {
      leg.hip.rotation.x = angle - strikeDip * blow * .90;
      leg.knee.rotation.x = .23 + strikeDip * blow * 1.80;
    }
    strikeBody(blow);
    head.rotation.set(-.15 - blow * .15, 0, -.10);
    freeArm.shoulder.rotation.set(-.27 - blow * .47, 0, .37);
    freeArm.forearm.rotation.x = -.23;

    const { shoulder, forearm } = weaponArm;
    shoulder.rotation.set(-2.26, -.30, -.21);
    forearm.rotation.set(-1.23, 0, 0);
    hammer.rotation.set(-2.42, 0, -.18);
    shoulder.quaternion.slerp(shoulderPose, blow);
    forearm.quaternion.slerp(forearmPose, blow);
    hammer.quaternion.slerp(hammerPose, blow);
  }
  function stagger(strength) {
    torso.rotation.x -= .42 * strength;
    torso.rotation.z += .25 * strength;
    head.rotation.x -= .14 * strength;
  }
  return { model, run, leap, aimStrike, strike, stagger, setAirHeight };
}
