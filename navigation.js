// Apokolips world navigation — lightweight DOM labels anchored to real 3D positions.
const DESTINATIONS = [
  { title: 'Home', subtitle: 'Return to the beginning', icon: '⌂', href: 'https://apokolips.xyz/' },
  { title: 'About Me', subtitle: 'Meet the creator', icon: '◉', href: 'https://apokolips.xyz/info.html' },
  { title: 'My Projects', subtitle: 'Explore what is being built', icon: '✧', href: 'https://apokolips.xyz/My-project.html' },
  { title: 'Community Gallery', subtitle: 'Discover community creations', icon: '◇', href: 'https://apokolips.xyz/project.gallery.html' },
  { title: 'Apokolips Blog', subtitle: 'Stories, notes and updates', icon: '▤', href: 'https://apokolips.xyz/blog.html' },
];

const STYLE = `
#apo-world-nav{position:fixed;inset:0;z-index:8;pointer-events:none;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#f4f8fb}
#apo-world-brand{position:absolute;top:18px;left:20px;padding:10px 14px;border:1px solid rgba(180,220,240,.18);border-radius:13px;background:rgba(5,11,17,.48);backdrop-filter:blur(12px);box-shadow:0 8px 30px rgba(0,0,0,.16)}
#apo-world-brand strong{display:block;font-size:11px;letter-spacing:.22em;font-weight:750}
#apo-world-brand span{display:block;margin-top:4px;color:rgba(220,235,245,.66);font-size:9px;letter-spacing:.12em}
.apo-world-point{position:absolute;left:0;top:0;display:flex;align-items:center;gap:9px;min-width:0;max-width:190px;padding:9px 12px;border:1px solid rgba(125,213,245,.34);border-radius:12px;background:linear-gradient(145deg,rgba(5,17,25,.84),rgba(7,12,19,.72));color:#f4f8fb;text-align:left;box-shadow:0 8px 28px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:blur(13px);pointer-events:auto;cursor:pointer;transform:translate(-50%,-115%);transition:opacity .18s ease, border-color .18s ease,background .18s ease,box-shadow .18s ease;white-space:nowrap}
.apo-world-point::after{content:"";position:absolute;left:50%;bottom:-6px;width:10px;height:10px;background:rgba(7,14,21,.88);border-right:1px solid rgba(125,213,245,.34);border-bottom:1px solid rgba(125,213,245,.34);transform:translateX(-50%) rotate(45deg)}
.apo-world-point:hover,.apo-world-point:focus-visible{outline:none;border-color:rgba(126,224,255,.9);background:rgba(7,25,36,.94);box-shadow:0 0 0 3px rgba(74,194,235,.12),0 10px 32px rgba(0,0,0,.35)}
.apo-world-point .apo-point-icon{display:grid;place-items:center;flex:0 0 27px;width:27px;height:27px;border-radius:8px;background:rgba(94,195,230,.13);color:#91e1ff;font-size:17px}
.apo-world-point .apo-point-copy{display:block;min-width:0}
.apo-world-point strong{display:block;font-size:11px;font-weight:700;letter-spacing:.015em}
.apo-world-point small{display:block;margin-top:2px;color:rgba(222,236,244,.62);font-size:9px}
#apo-world-hint{position:absolute;right:18px;bottom:18px;padding:9px 12px;border:1px solid rgba(210,230,245,.15);border-radius:999px;background:rgba(5,11,17,.48);color:rgba(235,244,250,.78);font-size:10px;letter-spacing:.04em;backdrop-filter:blur(10px)}
.apo-world-beacon{pointer-events:none}
@media(max-width:650px){
 #apo-world-brand{top:10px;left:10px;padding:8px 10px}
 #apo-world-brand strong{font-size:9px}
 #apo-world-brand span{font-size:8px}
 .apo-world-point{gap:7px;max-width:148px;padding:7px 9px;border-radius:10px}
 .apo-world-point .apo-point-icon{flex-basis:23px;width:23px;height:23px;font-size:14px}
 .apo-world-point strong{font-size:10px}
 .apo-world-point small{font-size:8px}
 #apo-world-hint{right:10px;bottom:10px;max-width:calc(100vw - 20px);font-size:9px}
}
@media(prefers-reduced-motion:reduce){.apo-world-point{transition:none}}
`;

function findGroundSpot(fine, origin, angle, targetRadius, occupied) {
  let best = null;
  let bestScore = Infinity;
  for (let radius = Math.max(24, targetRadius - 34); radius <= targetRadius + 38; radius += 5) {
    for (let offset = -0.8; offset <= 0.8001; offset += 0.1) {
      const a = angle + offset;
      const x = origin.x + Math.cos(a) * radius;
      const z = origin.z + Math.sin(a) * radius;
      const y = fine.sample(x, z);
      if (!Number.isFinite(y) || y < 0.8 || y > 26) continue;
      const e = 3.5;
      const dx = (fine.sample(x + e, z) - fine.sample(x - e, z)) / (2 * e);
      const dz = (fine.sample(x, z + e) - fine.sample(x, z - e)) / (2 * e);
      const slope = Math.hypot(dx, dz);
      if (slope > 0.72) continue;
      if (occupied.some(p => Math.hypot(p.x - x, p.z - z) < 24)) continue;
      const score = Math.abs(radius - targetRadius) + slope * 34 + Math.abs(y - 4) * 0.12 + Math.abs(offset) * 5;
      if (score < bestScore) {
        bestScore = score;
        best = { x, y, z };
      }
    }
  }
  return best;
}

export function createApokolipsNavigation({ THREE, scene, camera, fine, player }) {
  if (document.getElementById('apo-world-nav')) return { update() {} };

  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  const layer = document.createElement('div');
  layer.id = 'apo-world-nav';
  layer.innerHTML = `
    <div id="apo-world-brand"><strong>APOKOLIPS</strong><span>EXPLORE THE VALLEY</span></div>
    <div id="apo-world-hint">Find a glowing marker to explore the website</div>
  `;
  document.body.appendChild(layer);

  const origin = { x: player.x, z: player.z };
  const directions = [-2.45, -1.15, -0.12, 1.25, 2.65];
  const radii = [64, 86, 112, 138, 158];
  const occupied = [];
  const scratch = new THREE.Vector3();
  const markerRecords = [];

  const ringGeometry = new THREE.TorusGeometry(1.0, 0.035, 8, 28);
  ringGeometry.rotateX(-Math.PI / 2);
  const orbGeometry = new THREE.SphereGeometry(0.16, 12, 10);
  const stemGeometry = new THREE.CylinderGeometry(0.018, 0.035, 2.25, 7);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x75dfff, transparent: true, opacity: 0.74, depthWrite: false });
  const orbMaterial = new THREE.MeshBasicMaterial({ color: 0xc8f5ff, transparent: true, opacity: 0.94 });
  const stemMaterial = new THREE.MeshBasicMaterial({ color: 0x5dc8ed, transparent: true, opacity: 0.30, depthWrite: false });

  DESTINATIONS.forEach((destination, index) => {
    const spot = findGroundSpot(fine, origin, directions[index], radii[index], occupied);
    if (!spot) return;
    occupied.push(spot);

    const group = new THREE.Group();
    group.position.set(spot.x, spot.y + 0.08, spot.z);
    group.userData.noRefr = true;

    const ring = new THREE.Mesh(ringGeometry, ringMaterial.clone());
    ring.position.y = 0.03;
    group.add(ring);

    const stem = new THREE.Mesh(stemGeometry, stemMaterial.clone());
    stem.position.y = 1.18;
    group.add(stem);

    const orb = new THREE.Mesh(orbGeometry, orbMaterial.clone());
    orb.position.y = 2.38;
    group.add(orb);
    scene.add(group);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'apo-world-point';
    button.setAttribute('aria-label', 'Open ' + destination.title + ' on Apokolips');
    button.innerHTML = `
      <span class="apo-point-icon" aria-hidden="true">${destination.icon}</span>
      <span class="apo-point-copy"><strong>${destination.title}</strong><small>${destination.subtitle}</small></span>
    `;
    button.addEventListener('click', () => { window.location.assign(destination.href); });
    layer.appendChild(button);

    markerRecords.push({ group, ring, orb, button, labelPosition: new THREE.Vector3(spot.x, spot.y + 2.72, spot.z), phase: index * 1.17 });
  });

  function update() {
    camera.updateMatrixWorld();
    const width = window.innerWidth;
    const height = window.innerHeight;
    const now = performance.now() * 0.001;
    for (const marker of markerRecords) {
      const distance = camera.position.distanceTo(marker.labelPosition);
      marker.ring.scale.setScalar(1 + Math.sin(now * 2.0 + marker.phase) * 0.08);
      marker.orb.scale.setScalar(1 + Math.sin(now * 2.2 + marker.phase) * 0.12);

      scratch.copy(marker.labelPosition).project(camera);
      const visible = distance < 310 && scratch.z > -1 && scratch.z < 1 &&
        scratch.x > -1.18 && scratch.x < 1.18 && scratch.y > -1.18 && scratch.y < 1.18;
      marker.button.style.display = visible ? 'flex' : 'none';
      if (visible) {
        marker.button.style.left = ((scratch.x * 0.5 + 0.5) * width) + 'px';
        marker.button.style.top = ((-scratch.y * 0.5 + 0.5) * height) + 'px';
        marker.button.style.opacity = String(Math.max(0.55, 1 - Math.max(0, distance - 110) / 420));
      }
    }
  }

  return { update, count: markerRecords.length };
}
