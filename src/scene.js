import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const ivory = '#ffecc8',
  ebony = '#302f31'
function material(color, roughness = 0.36) {
  return new T.MeshStandardMaterial({ color, roughness })
}
function add(group, geo, mat, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}
function model(type, color) {
  const group = new T.Group()
  const mat = material(color === 'w' ? ivory : ebony, 0.28)
  const turn = (points) =>
    add(
      group,
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        48,
      ),
      mat,
    )
  const ball = (r, y, x = 0, z = 0) => add(group, new T.SphereGeometry(r, 32, 20), mat, x, y, z)
  const box = (w, h, d, x, y, z) =>
    add(group, new RoundedBoxGeometry(w, h, d, 2, 0.014), mat, x, y, z)
  const base = [
    [0, 0.01],
    [0.31, 0.01],
    [0.35, 0.03],
    [0.36, 0.055],
    [0.36, 0.09],
    [0.345, 0.11],
    [0.31, 0.12],
    [0.305, 0.14],
    [0.335, 0.16],
    [0.32, 0.19],
    [0.275, 0.22],
    [0.24, 0.23],
    [0.24, 0.26],
    [0.22, 0.275],
  ]
  const neck = (h) => [
    ...base,
    [0.2, 0.29],
    [0.155, 0.37],
    [0.122, h - 0.16],
    [0.128, h - 0.08],
    [0.16, h - 0.05],
    [0.22, h - 0.04],
    [0.236, h],
    [0.22, h + 0.025],
    [0.175, h + 0.04],
    [0.195, h + 0.07],
    [0.18, h + 0.095],
    [0, h + 0.095],
  ]
  if (type === 'p') {
    turn(neck(0.54))
    ball(0.207, 0.784)
    group.scale.set(0.8, 0.83, 0.8)
  } else if (type === 'r') {
    turn([
      ...base,
      [0.205, 0.32],
      [0.187, 0.58],
      [0.21, 0.66],
      [0.28, 0.7],
      [0.28, 0.74],
      [0.265, 0.75],
      [0.265, 0.81],
      [0.165, 0.81],
      [0.165, 0.765],
      [0, 0.765],
    ])
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      box(0.15, 0.105, 0.105, 0.21 * Math.sin(a), 0.853, 0.21 * Math.cos(a)).rotation.y = a
    }
  } else if (type === 'n') {
    turn([...base, [0, 0.28]])
    const shape = new T.Shape()
    shape.moveTo(-0.2, 0.26)
    shape.bezierCurveTo(-0.19, 0.49, 0.052, 0.505, 0.036, 0.704)
    shape.lineTo(-0.187, 0.576)
    shape.lineTo(-0.286, 0.635)
    shape.lineTo(-0.28, 0.714)
    shape.lineTo(-0.12, 0.943)
    shape.lineTo(0.018, 0.985)
    shape.lineTo(0.05, 1.096)
    shape.lineTo(0.127, 0.988)
    shape.bezierCurveTo(0.31, 0.89, 0.343, 0.53, 0.205, 0.26)
    const horse = add(
      group,
      new T.ExtrudeGeometry(shape, {
        depth: 0.17,
        bevelSegments: 5,
        bevelSize: 0.045,
        bevelThickness: 0.058,
      }),
      mat,
      0,
      0,
      -0.085,
    )
    horse.geometry.computeVertexNormals()
    for (const s of [-1, 1])
      ball(0.026, 0.867, -0.06, s * 0.144).material = material(
        color === 'w' ? '#70543a' : '#a29277',
      )
    group.rotation.y = color === 'w' ? -0.44 : Math.PI - 0.44
  } else if (type === 'b') {
    turn([
      ...neck(0.66).slice(0, -1),
      [0.14, 0.77],
      [0.193, 0.84],
      [0.195, 0.91],
      [0.168, 0.99],
      [0.05, 1.12],
      [0, 1.13],
    ])
    ball(0.058, 1.145)
    box(0.022, 0.19, 0.028, 0, 0.99, 0.155).rotation.z = -0.6
  } else if (type === 'q') {
    turn([
      ...neck(0.79).slice(0, -1),
      [0.15, 0.905],
      [0.17, 1],
      [0.245, 1.128],
      [0.225, 1.15],
      [0.12, 1.095],
      [0, 1.095],
    ])
    ball(0.137, 1.096)
    ball(0.059, 1.255)
    for (let i = 0; i < 9; i++)
      ball(
        0.036,
        1.164,
        0.222 * Math.sin((i * 2 * Math.PI) / 9),
        0.222 * Math.cos((i * 2 * Math.PI) / 9),
      )
  } else {
    turn([
      ...neck(0.85).slice(0, -1),
      [0.145, 0.97],
      [0.218, 1.1],
      [0.212, 1.145],
      [0.16, 1.19],
      [0, 1.21],
    ])
    box(0.083, 0.275, 0.083, 0, 1.316, 0)
    box(0.23, 0.079, 0.084, 0, 1.365, 0)
  }
  return group
}

function shadowMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 12, 64, 64, 64)
  g.addColorStop(0, '#000c')
  g.addColorStop(0.4, '#0008')
  g.addColorStop(1, '#0000')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(17.95, 1 / 0.85, 0.1, 80)
  const key = new T.DirectionalLight(0xfff6e8, 2.17)
  key.position.set(-4, 10, 3)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 24 })
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.normalBias = 0.012
  key.shadow.radius = 3
  const rim = new T.DirectionalLight(0xe2eeff, 2.15)
  rim.position.set(2, 3, -6)
  scene.add(new T.HemisphereLight(0xfffaff, 0xecd2b0, 1.31), key, rim)
  add(scene, new RoundedBoxGeometry(8.51, 0.24, 8.51, 4, 0.085), material('#36271f'), 0, -0.165)
  add(scene, new RoundedBoxGeometry(8.48, 0.048, 8.48, 3, 0.02), material('#ad8452'), 0, -0.071)
  add(scene, new RoundedBoxGeometry(8.45, 0.096, 8.45, 3, 0.04), material('#533828'), 0, -0.051)
  const tiles = []
  const tile = new T.BoxGeometry(1, 0.035, 1)
  for (let i = 0; i < 64; i++)
    tiles.push(
      add(scene, tile, material('#fff', 0.72), (i % 8) - 3.5, -0.0175, Math.floor(i / 8) - 3.5),
    )
  const models = {},
    men = new T.Group()
  const shadow = shadowMap(),
    plane = new T.PlaneGeometry(1.13, 1.13)
  const contact = new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })
  scene.add(men)
  let frame,
    previous,
    view,
    target,
    moving = [],
    start
  function project(x, z) {
    const p = new T.Vector3(x, 0, z).project(camera)
    return [(p.x + 1) * 500, (1 - p.y) * 425]
  }
  function placeCamera({ tilt, yaw }) {
    const a = (tilt * Math.PI) / 180
    const b = (yaw * Math.PI) / 180
    camera.position.set(
      26 * Math.sin(a) * Math.sin(b),
      26 * Math.cos(a),
      26 * Math.sin(a) * Math.cos(b),
    )
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.clearViewOffset()
    camera.zoom = 1
    camera.updateProjectionMatrix()
    // Fit all four corners even when a diagonal faces the viewer.
    const corners = [-4.25, 4.25].flatMap((x) => [-4.25, 4.25].map((z) => project(x, z)))
    const xs = corners.map(([x]) => x),
      ys = corners.map(([, y]) => y)
    const width = Math.max(...xs) - Math.min(...xs)
    const height = Math.max(...ys) - Math.min(...ys)
    camera.zoom = Math.min(957 / width, 766 / height)
    const dx = (Math.max(...xs) + Math.min(...xs)) / 2 - 500
    const dy = (Math.max(...ys) + Math.min(...ys)) / 2 - 425
    camera.setViewOffset(1000, 850, dx * camera.zoom, dy * camera.zoom - 14, 1000, 850)
  }
  function populate(cells, animate, move) {
    men.clear()
    moving = []
    for (const [i, { piece, paint }] of cells.entries()) {
      tiles[i].material.color.set(paint)
      if (!piece) continue
      const id = piece.color + piece.type
      models[id] ??= model(piece.type, piece.color)
      const group = new T.Group()
      group.add(models[id].clone())
      const shade = add(group, plane, contact, 0, 0.004)
      shade.rotation.x = -Math.PI / 2
      shade.castShadow = shade.receiveShadow = false
      group.position.set(tiles[i].position.x, 0, tiles[i].position.z)
      men.add(group)
      if (animate && move && cells[i].square === move.to) {
        const from = cells.findIndex((cell) => cell.square === move.from)
        moving.push({ group, from: tiles[from].position, to: tiles[i].position })
      } else if (
        animate &&
        previous &&
        previous[i].piece?.color !== piece.color &&
        (!move || move.isKingsideCastle() || move.isQueensideCastle())
      ) {
        const from = previous.findIndex(
          ({ piece: p }, j) =>
            p?.color === piece.color &&
            p.type === piece.type &&
            cells[j].piece?.color !== piece.color,
        )
        if (from !== -1) moving.push({ group, from: tiles[from].position, to: tiles[i].position })
      }
    }
    previous = cells
    start = performance.now()
    if (moving.length > 2) moving.length = 0
  }
  function update(cells, tilt, yaw, cue, dragging, onProject) {
    cancelAnimationFrame(frame)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (cells !== previous) populate(cells, !reduced && (!cue || cue.moveShown), cue?.moveShown)
    const now = performance.now()
    const angle = cue && !reduced ? (cue.tone === 'danger' ? -8 : cue.tone === 'good' ? 7 : 0) : 0
    const next = { tilt: Math.min(46, tilt + Math.abs(angle)), yaw: yaw + angle }
    if (!target || next.tilt !== target.tilt || next.yaw !== target.yaw) {
      target = {
        ...next,
        from: view ?? next,
        time: now,
        duration: reduced || dragging || !view ? 0 : 750,
      }
    }
    function draw() {
      const time = performance.now()
      const t = Math.min(1, (time - start) / (cue ? 600 : 300))
      for (const { group, from, to } of moving) {
        group.position.lerpVectors(from, to, t * t * (3 - 2 * t))
        group.position.y = Math.sin(t * Math.PI) * 0.32
      }
      const u = target.duration ? Math.min(1, (time - target.time) / target.duration) : 1
      const ease = u * u * (3 - 2 * u)
      view = {
        tilt: T.MathUtils.lerp(target.from.tilt, target.tilt, ease),
        yaw: T.MathUtils.lerp(target.from.yaw, target.yaw, ease),
      }
      placeCamera(view)
      renderer.render(scene, camera)
      onProject({ project })
      if (u < 1 || (t < 1 && moving.length)) frame = requestAnimationFrame(draw)
    }
    draw()
  }
  const resize = new ResizeObserver(() => {
    const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio * 1.3))
    renderer.setSize(w, Math.round(w * 0.85), false)
    renderer.render(scene, camera)
  })
  resize.observe(canvas)
  return {
    update,
    dispose() {
      resize.disconnect()
      cancelAnimationFrame(frame)
      const dispose = (o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      }
      scene.traverse(dispose)
      Object.values(models).forEach((m) => m.traverse(dispose))
      shadow.dispose()
      key.shadow.dispose()
      renderer.dispose()
    },
  }
}
