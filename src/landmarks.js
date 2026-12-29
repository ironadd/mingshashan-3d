import { workshop } from './geometry.js';
import { finishes } from './finishes.js';
import { trails, walkwayHeight, near, lane, flats, camps } from './route.js';
import { paths } from './paths.js';
import { spring } from './spring.js';
import { shore } from './strata.js';
import { approach } from './approach.js';
import { caravans } from './camels.js';
import { oasis } from './oasis.js';
import { pavilion } from './pavilion.js';

export function buildLandmarks({ scene, random, height }) {
  const g = workshop(scene),
    m = finishes(),
    obstacles = [];
  paths(g, m, random);
  approach(g, m, obstacles, random);
  pavilion(g, m, obstacles, random);
  g.flush('鸣月阁院落');
  const update = spring(scene);
  const teams = camps.map(([x, y, z, a, n]) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i - (n - 1) * 0.5) * 3.82;
      const phase = Math.sin(i * 0.89 + x) * 0.215;
      const X = x + t * Math.sin(a) + phase * Math.cos(a),
        Z = z + t * Math.cos(a) - phase * Math.sin(a);
      const scale = 0.905 + 0.133 * random();
      obstacles.push([X - 0.93, Z - 1.43, X + 0.93, Z + 1.43, y + 2.51]);
      return { x: X, y: y - 0.021, z: Z, heading: a + Math.sin(i + x) * 0.048, scale };
    }),
  );
  const train = caravans(scene, teams);
  // A separate mount is visible only in the interactive riding view. It
  // shares geometry and materials with the lead animal. The two humps
  // leave the camera above the blanket with a clear view over the head.
  let mount;
  if (typeof window !== 'undefined') {
    mount = train.children[0].clone();
    mount.name = '乘驼视角';
    mount.scale.setScalar(1);
    mount.visible = false;
    scene.add(mount);
  }
  function rider(foot, heading, grade = 0, phase = 0) {
    if (!mount) return;
    mount.visible = !!foot;
    if (!foot) return;
    mount.position.copy(foot);
    mount.position.y -= 0.051;
    mount.rotation.set(
      -Math.min(0.44, Math.max(-0.44, grade)) + 0.015 * phase,
      heading,
      0.017 * phase,
      'YXZ',
    );
  }
  const views = [];
  function spot(id, name, eye, target, desc, route = 0, close = false) {
    eye[1] = Math.max(eye[1], height(eye[0], eye[2]) + 2.61);
    views.push({ id, name, eye, target, desc, route, close });
  }
  spot(
    'spring',
    '月牙泉',
    [119, 121, 217],
    [-21, 24, 15],
    '从东南望去，沙山围住一弯泉水。两端收窄，南岸的芦苇后面是灰瓦木构的鸣月阁。',
    6,
  );
  spot(
    'gate',
    '鸣沙山月牙泉中门',
    [391, 41, -921],
    [394, 40.5, -890],
    '从中门广场沿林道向南出发，走过博物馆和鸣月广场。',
    0,
    true,
  );
  spot(
    'museum',
    '敦煌民俗博物馆',
    [427, 39.34, -705],
    [459, 39.6, -714],
    '土黄的垛墙在门楼两侧展开。拱门前立着一对石狮，楼上是木格窗和灰瓦飞檐。沿中门步道往南到达乘驼处。',
    2,
    true,
  );
  spot(
    'moonplaza',
    '鸣月广场',
    [432, 50, -563],
    [483, 32, -519],
    '林带的尽头是乘驼处。选择「乘驼」从东面绕进沙山。',
    2,
  );
  spot(
    'camel',
    '大漠乘驼处',
    [564, 34.48, -435],
    [561, 32.86, -450],
    '双峰之间搭着织毯和木鞍，缰绳串起整队骆驼。选「跟队」进入骑乘高度的第一人称视角。',
    1,
    true,
  );
  spot(
    'bridle',
    '鞍毯与铜铃',
    [559, 33.24, -457],
    [558, 32.83, -454],
    '栗色缰绳从鼻前绕向颈侧，毯边垂着铜铃、皮带与脚蹬。',
    1,
    true,
  );
  spot(
    'caravan',
    '大漠驼队',
    [880, 35, -184],
    [889, 30.53, -207],
    '从北缘望向进入沙山的驼队。前方的沙梁从谷底渐渐隆起。',
    1,
  );
  spot(
    'crossing',
    '东岭驼道',
    [1437, 117, 267],
    [1462, 96, 305],
    '向西折返，踩过风纹和成对的驼蹄印。',
    1,
  );
  spot(
    'eastpeak',
    '东山顶',
    [732, 127.61, 150],
    [748, 120.7, 185],
    '驼队沿明暗交界的沙脊折向小泉湾。',
    1,
  );
  spot(
    'pair',
    '夫妻柳',
    [461, 34, -276],
    [486, 33, -293],
    '同根生长的两株柳树伸展在沙山脚下。模型参考风折前的树形。',
    3,
    true,
  );
  spot(
    'ruins',
    '药王庙遗址',
    [530, 32, -164],
    [551, 27, -193],
    '几段夯土残墙露出高低不齐的边缘，沿小径回到通往泉湾的林道。',
    4,
    true,
  );
  spot(
    'gazebo',
    '观景亭',
    [375, 32, -112],
    [351, 29, -144],
    '从亭外望向横在泉水北侧的沙山，背风面有一道清晰的明暗分界。',
    3,
    true,
  );
  spot(
    'reeds',
    '芦苇荡',
    [338, 31, -43],
    [390, 26.7, -74],
    '浅金色的芦花藏在路旁。小泉湾离这片芦苇不远。',
    3,
    true,
  );
  spot(
    'bay',
    '小泉湾广场',
    [412, 39, 99],
    [343, 26, 5],
    '几条游线在沙山脚下交会。往西是月牙泉，向南可登鸣沙山。',
    5,
  );
  spot(
    'path',
    '沙谷弯道',
    [293, 73, 206],
    [55, 27, 125],
    '顺着沙谷的曲线向西，石道绕开泉湾，通向鸣月阁东门。',
    5,
  );
  spot(
    'entrance',
    '鸣月阁东门',
    [72, 27.7, 83],
    [47, 28, 83],
    '东门和外院之间是一条石板道，穿过门洞可以看到院内的木阁和廊庑。',
    6,
    true,
  );
  spot(
    'pavilion',
    '鸣月阁',
    [36, 26, 82],
    [-6, 36, 75],
    '从院内抬头看层层出挑的木檐。灰瓦沿屋脊转折，八角攒尖上立着宝刹。',
    6,
    true,
  );
  spot(
    'roof',
    '重檐与宝刹',
    [12, 44, 52],
    [-6, 45, 75],
    '侧面看飞檐、瓦垄、木栏和平座。远处没有密林，沙坡一直延伸至天际。',
    6,
    true,
  );
  spot(
    'north',
    '鸣月阁北门',
    [10, 25.8, 80],
    [10, 29, 58],
    '北门外的台阶通向南岸，可以沿泉边栈道向西走。',
    6,
    true,
  );
  spot(
    'willow',
    '左公柳',
    [-1, 24, 34],
    [-17, 24.5, 31],
    '从泉边看垂柳低垂的枝条，岸边散生着芦苇与水草。',
    6,
    true,
  );
  spot(
    'old',
    '月泉古柳',
    [-98, 24, 30],
    [-115, 24, 32.6],
    '泉西南角的一株老柳，弯曲的树干与身后的沙丘隔着一条木栈道。',
    6,
    true,
  );
  spot(
    'west',
    '月牙泉西岸',
    [-143, 22, -17],
    [-2, 23, 15],
    '从月牙西端看向泉湾另一头。水面掠过芦苇，南岸是长廊和木阁。',
    6,
    true,
  );
  spot(
    'reflection',
    '月泉倒影',
    [29, 20, -47],
    [-6, 27, 74],
    '在靠近水面的位置看鸣月阁的倒影。开启高清画质可在泉边看到随视角变化的倒影。',
    6,
    true,
  );
  spot(
    'bend',
    '东岸栈桥',
    [82, 25, 77],
    [59, 18, 12],
    '月牙东端逐渐变窄，栈桥从沙地折回到南岸。',
    7,
    true,
  );
  spot(
    'ripple',
    '北坡望泉',
    [62, 57, -116],
    [-12, 25, 45],
    '从泉北的沙坡俯瞰，水面越过岸边的木栏与芦苇，映出南侧的阁楼。',
    7,
    true,
  );
  spot(
    'steps',
    '登沙木梯',
    [242, 41, 261],
    [243, 78, 368],
    '西侧木梯顺着坡面上升。扶绳贴着木桩，沿线可以回头找泉水的位置。',
    8,
    true,
  );
  spot(
    'slide',
    '滑沙坡',
    [266, 84, 346],
    [209, 24, 192],
    '从木梯中段往下看，浅色石道绕着泉湾转向西北。',
    8,
  );
  spot(
    'summit',
    '鸣沙山',
    [477, 138, 385],
    [35, 26, 25],
    '从山顶向西北看去，泉和阁楼落在沙山之间，驼道在更远的东面。',
    9,
  );
  spot(
    'edge',
    '沙脊观泉',
    [258, 148, 324],
    [-12, 23, -41],
    '前景是月泉南侧的木阁，泉对面的陡坡从谷底一直延伸到沙脊。',
    10,
  );
  spot(
    'dunes',
    '鸣沙叠嶂',
    [-118, 219, -362],
    [25, 68, -54],
    '越过泉北的沙山回望南边，成排沙梁的迎风坡和背风坡交替延伸。',
    10,
  );
  spot(
    'aerial',
    '沙山与绿洲',
    [534, 487, 834],
    [91, 54, -239],
    '从高处看沙山、月牙泉、游览步道和北侧绿洲如何相接。',
    10,
  );
  const clearViews = views.filter((v) => v.close && v.id !== 'reeds');
  function allowed(x, z, r) {
    const a = near(x, z),
      b = lane(x, z);
    if ((a && a.d < a.width + r + 0.68) || (b && b.d < b.width + r + 1.33)) return false;
    if (
      flats.some(
        ([X, , Z, w, d]) =>
          X !== 490 && Math.abs(x - X) < w + r + 0.24 && Math.abs(z - Z) < d + r + 0.24,
      )
    )
      return false;
    if (camps.some(([X, , Z]) => Math.hypot(X - x, Z - z) < r + 18)) return false;
    for (const v of clearViews) {
      const [X, , Z] = v.eye,
        dx = v.target[0] - X,
        dz = v.target[2] - Z;
      const t = Math.max(
        0,
        Math.min(0.865, ((x - X) * dx + (z - Z) * dz) / (dx * dx + dz * dz + 0.0001)),
      );
      if (Math.hypot(x - X - dx * t, z - Z - dz * t) < r + 0.57 + 2.78 * t) return false;
    }
    return true;
  }
  oasis(g, m, random, height, allowed, shore);
  return {
    views,
    obstacles,
    teams,
    trails,
    walk: trails[0].walk,
    walkwayHeight,
    update,
    ride: rider,
  };
}
