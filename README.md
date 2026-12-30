# 鸣沙山月牙泉 · 敦煌 ｜ Crescent Lake, Dunhuang

**[在线游览 · Live tour ↗](https://ironadd.github.io/mingshashan-3d/)**　·　[模型下载 · Blender + GLB](https://github.com/ironadd/mingshashan-3d/releases/latest/download/mingshashan-3d-models.zip)　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

骑骆驼越过沙脊，沿柳荫看鸣月阁倒映在月牙泉中。<br>
[Ride a camel through the dunes](https://ironadd.github.io/mingshashan-3d/#camel/walk/2/0) to the eastern ridge and look down on Crescent Lake. Walk through the pavilion court, then follow the willows to the reflection at the western end.

[![鸣沙山月牙泉和鸣月阁，Blender 渲染](docs/preview.jpg)](https://ironadd.github.io/mingshashan-3d/)

[从中门登山再到泉边](https://ironadd.github.io/mingshashan-3d/#gate/walk/11/0) · [乘驼](https://ironadd.github.io/mingshashan-3d/#camel/walk/2/0)

从中门向南，过民俗博物馆和鸣月广场，在夫妻柳下转向小泉湾。登山木梯铺在沙坡上，到了山脊，回头就能看到泉水和阁楼。下山绕过沙谷，从东门进院，穿过北门沿柳荫走到泉西端，看水中的重檐。

## 选一条游线

选择机位、进度条或站名来定位。进入徒步或乘驼后，拖动可环顾四周，开启「自动前行」可沿路游览。复制地址栏链接，能从同一条路线、接近当前里程的位置继续。全景和近景共 31 个机位，下面的距离是模型内的里程。

| 游线 | 里程 | 站点 |
| --- | ---: | ---: |
| [中门至月牙泉 · 穿阁望泉](https://ironadd.github.io/mingshashan-3d/#gate/walk/1/0) | 1.98 km | 23 |
| [乘驼 · 大漠至东山顶](https://ironadd.github.io/mingshashan-3d/#camel/walk/2/0) | 2.68 km | 6 |
| [鸣月广场与民俗博物馆](https://ironadd.github.io/mingshashan-3d/#museum/walk/3/0) | 412 m | 5 |
| [夫妻柳 · 芦苇荡至小泉湾](https://ironadd.github.io/mingshashan-3d/#pair/walk/4/0) | 654 m | 6 |
| [药王庙遗址](https://ironadd.github.io/mingshashan-3d/#ruins/walk/5/0) | 145 m | 3 |
| [小泉湾 · 东岸至鸣月阁](https://ironadd.github.io/mingshashan-3d/#bay/walk/6/0) | 497 m | 8 |
| [泉畔 · 鸣月阁与月泉古柳](https://ironadd.github.io/mingshashan-3d/#pavilion/walk/7/0) | 485 m | 9 |
| [月牙泉东岸小环线](https://ironadd.github.io/mingshashan-3d/#bend/walk/8/0) | 480 m | 8 |
| [鸣沙山 · 西梯登顶看月牙泉](https://ironadd.github.io/mingshashan-3d/#steps/walk/9/0) | 558 m | 6 |
| [小泉湾登山环线](https://ironadd.github.io/mingshashan-3d/#summit/walk/10/0) | 1.01 km | 9 |
| [山泉纵贯 · 中门登顶再到泉边](https://ironadd.github.io/mingshashan-3d/#gate/walk/11/0) | 2.99 km | 31 |

## 几处适合停下来看的细节

- [月泉倒影](https://ironadd.github.io/mingshashan-3d/#reflection)　开启高清画质，水面会随视角反射南岸的柳树和阁楼。较低画质下使用环境映射，减少额外渲染。
- [鸣月阁](https://ironadd.github.io/mingshashan-3d/#pavilion)　穿过东门时抬头看莲花藻井，再到院内看攒尖顶、斗拱、瓦当、木刻窗格和重檐下的回廊。匾文依传统从右往左读。
- [鞍毯与铜铃](https://ironadd.github.io/mingshashan-3d/#bridle)　四支驼队共有 30 峰双峰驼，采用四种姿态。相邻骆驼以垂落的牵绳连接，织毯、笼头、铜铃和脚蹬可近看。乘驼模式另设第一人称坐骑。
- [夫妻柳](https://ironadd.github.io/mingshashan-3d/#pair)　同根双干造型参考 2025 年 8 月风折以前的形态。泉畔的左公柳和古柳分别建模。

## 工程与验证

局部坐标原点为北纬 40.087334°、东经 94.669394°。+X 朝东，+Z 朝南，Y 从海拔 1120 米起算。地形覆盖约 36.86 公里见方，按距景区远近改变采样间距。泉水、沙脊和植被在高程数据上作了局部重建。

`src/strata.js` 定义泉岸、沙丘和地表颜色，`src/pavilion.js` 生成院落，`src/camels.js` 生成双峰驼、织物和牵绳。线路、梯道与地形共用 `src/route.js` 中的路径。自动测试检查沿线的三角面、机位切换、驼蹄与地面间距、场景几何和各站的顺序。网页版提供巡游、乘驼和环境音，Blender 与 GLB 模型保留静态场景和相机。

在本目录下使用 Node.js 22。导出 Blender 工程需要本机安装 Blender 5.3。

```sh
npm ci
npm run dev
npm run build
npm run export
blender -b --factory-startup -P tools/blender_scene.py -- --glb exports/mingshashan-3d.glb --width 1920 --samples 36
```

## 参考与许可

本作由 AI 辅助创作。建筑尺寸、院落、岸线、沙丘和游线均有艺术化调整，场景涵盖不同时期的景观，仅适合虚拟游览，不能用作实地导航、测绘或文物复原依据。下列照片用于目视参考，未打包或用作贴图。

- [官方游览指南](https://www.gswbj.gov.cn/a/2025/12/31/27117.html)、[景区游线介绍](https://lz.bendibao.com/tour/20241127/68982.shtm)、[夫妻柳的早期风折与复苏](https://www.gzstv.com/a/516cd2176dd74967850230cd825772fe)、[2025 年 8 月风折后的景区回应](https://gs.ifeng.com/c/8lyKFv4Cg4f)。
- [敦煌民俗博物馆门楼](https://www.chinatoursnet.com/gansu-travel-guide/attraction/dunhuang-folk-museum.html)、[古堡式院落](https://k.sina.cn/article_7014426421_p1a217a73500100pys6.html)。
- [月牙泉全景](https://commons.wikimedia.org/wiki/File:Crescent_Spring.JPG)、[月泉晓澈与院墙](https://commons.wikimedia.org/wiki/File:敦煌_月牙泉-月泉晓澈_-_panoramio.jpg)、[芦苇与鸣月阁](https://commons.wikimedia.org/wiki/File:Mingyue_Pavilion_(41182203394).jpg)、[中门与山脊](https://commons.wikimedia.org/wiki/File:Mingsha_Mountain_and_Crescent_Moon_Spring_(54532735143).jpg)、[沙脊明暗](https://commons.wikimedia.org/wiki/File:鸣沙山.jpg)。
- [双峰驼侧面](https://commons.wikimedia.org/wiki/File:Bactrian.camel.sideon.arp.jpg)、[驼队与牵绳](https://commons.wikimedia.org/wiki/File:Bactrian_Camel_Chain_(28435151728).jpg)、[鸣沙山驼队](https://commons.wikimedia.org/wiki/File:Camels_at_the_Mingsha_Dunes.jpg)。
- 位置与方位参考[月牙泉](https://www.openstreetmap.org/way/1308452182)和[鸣月阁](https://www.openstreetmap.org/way/751320243)的地图标注，[© OpenStreetMap contributors，ODbL](https://www.openstreetmap.org/copyright)。
- 原创代码与造型采用 [MIT](LICENSE)。地形和包含地形的导出文件须保留 [Copernicus 数据许可和声明](public/DATA.txt)。另附 [Three.js 许可](public/THREE-LICENSE.txt)。

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/zhangye-danxia-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/zhangye-danxia.webp" alt="张掖七彩丹霞 · Zhangye Rainbow Mountains"><br><strong>张掖七彩丹霞</strong><br><sub>Zhangye Rainbow Mountains</sub></a><br><a href="https://github.com/ironadd/zhangye-danxia-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/tianshan-tianchi-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/tianshan-tianchi.webp" alt="天山天池 · Heavenly Lake of Tianshan"><br><strong>天山天池</strong><br><sub>Heavenly Lake of Tianshan</sub></a><br><a href="https://github.com/ironadd/tianshan-tianchi-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/danxiashan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/danxiashan.webp" alt="丹霞山 · Mount Danxia"><br><strong>丹霞山</strong><br><sub>Mount Danxia</sub></a><br><a href="https://github.com/ironadd/danxiashan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
