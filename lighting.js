import {lamps63} from './tree-anchors.js'
import * as T from './vendor/three.module.js'
import {unit} from './terrain.js'
import {maskPromenades} from './verge308.js'
import {maskRoads} from './clearance63.js'
import {solar75} from './sun75.js'

const modes=[
 {id:'day',name:'晴昼',sun:0xffebd0,sky:0xe8f4ff,earth:0xd1d9f4,fog:0xd0e3fa,density:.00296,power:2.76,ambient:1.63,dir:[157,150,82],lamps:0},
 {id:'sunset',name:'晚霞',sun:0xffad6f,sky:0xffc7d2,earth:0xab90bb,fog:0xe9a4a5,density:.0038,power:3.18,ambient:1.34,dir:[-193,65,68],lamps:.48},
 {id:'night',name:'星夜',sun:0x85afff,sky:0x83abf2,earth:0x657eac,fog:0x193565,density:.00395,power:.7,ambient:.75,dir:[-90,151,-183],lamps:1},
 {id:'dawn',name:'晨曦',sun:0xffca94,sky:0xc0e0fb,earth:0xcbbca8,fog:0xadc9df,density:.004,power:2.18,ambient:1.19,dir:[193,55,-78],lamps:.18}
]
const icons=[
 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 'M2 16h20M5 20h14M7 16a5 5 0 0 1 10 0M12 3v5M4.5 7.5l2 2M19.5 7.5l-2 2',
 'M20 15.2A9 9 0 0 1 8.8 4a8.7 8.7 0 1 0 11.2 11.2ZM17 3v6m-3-3h6',
 'M2 19h20M5 22h14M7 19a5 5 0 0 1 10 0M12 2v6M9 5l3-3 3 3M5 11l2 2m12-2-2 2'
]

// Lamp centres from the Blender geometry recipe in build.py and refine_v4.py.
// One reusable texture for pavement lighting instead of dozens of point lights.
function makeLightField(){
 const canvas=document.createElement('canvas')
 canvas.width=1650;canvas.height=1521
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.fillStyle='#000';ctx.fillRect(0,0,1650,1521)
 ctx.globalCompositeOperation='lighter'
 const lamps=[]
 function pool(x,y,r,intensity=1){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'rgba(255,0,0,'+intensity+')')
  g.addColorStop(.42,'rgba(255,0,0,'+intensity*.4+')')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function lamp(x,y,h){
  lamps.push((x-825)*unit,h*unit,(y-760.5)*unit)
  pool(x,y,h*1.75)
 }
 for(const [x,y,h] of lamps63)lamp(x,y,h)
 for(const side of [-1,1]){
  for(let i=0;i<4;i++)pool(945+side*(10+i*7),1410,9,.75)
 }
 for(let i=-3;i<=3;i++)pool(968+i*6,917,12,.56)
 pool(1217,701,18,.9);pool(1364,1011,19,.9)
 for(const x of [1431,1537,1425,1530,883,996,1217]){
  const y=({1431:701,1537:705,1425:839,1530:844,883:323,996:357,1217:705})[x]
  for(const s of [-1,1])pool(x+5.25*s,y,11,.85)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++)pool(945+7.8*s,1421.5+11.4*i,4.7,.92)
 // Green stores ground occlusion independently of the red lamp mask.
 ctx.save()
 ctx.fillStyle='#00cb00';ctx.shadowColor='#00fd00';ctx.shadowBlur=10
 for(const polygon of [[[[847.15,243.65],[847.15,296.35],[848.15,296.35],[848.15,314.85],[874.5,314.85],[874.5,321.0],[891.5,321.0],[891.5,314.85],[917.85,314.85],[917.85,293.15],[862.85,293.15],[862.85,246.85],[917.85,246.85],[917.85,225.15],[848.15,225.15],[848.15,243.65],[847.15,243.65]]],[[[960.15,277.65],[960.15,330.35],[961.15,330.35],[961.15,348.85],[987.5,348.85],[987.5,355.0],[1004.5,355.0],[1004.5,348.85],[1030.85,348.85],[1030.85,327.15],[975.85,327.15],[975.85,280.85],[1030.85,280.85],[1030.85,259.15],[961.15,259.15],[961.15,277.65],[960.15,277.65]]],[[[1396.15,674.35],[1396.15,692.85],[1422.5,692.85],[1422.5,699.0],[1439.5,699.0],[1439.5,692.85],[1465.85,692.85],[1465.85,671.15],[1410.85,671.15],[1410.85,624.85],[1465.85,624.85],[1465.85,603.15],[1396.15,603.15],[1396.15,621.65],[1395.15,621.65],[1395.15,674.35],[1396.15,674.35]]],[[[1545.5,703.0],[1545.5,696.85],[1571.85,696.85],[1571.85,678.35],[1572.85,678.35],[1572.85,625.65],[1571.85,625.65],[1571.85,607.15],[1502.15,607.15],[1502.15,628.85],[1557.15,628.85],[1557.15,675.15],[1502.15,675.15],[1502.15,696.85],[1528.5,696.85],[1528.5,703.0],[1545.5,703.0]]],[[[1389.15,812.35],[1390.15,812.35],[1390.15,830.85],[1416.5,830.85],[1416.5,837.0],[1433.5,837.0],[1433.5,830.85],[1459.85,830.85],[1459.85,809.15],[1404.85,809.15],[1404.85,762.85],[1459.85,762.85],[1459.85,741.15],[1390.15,741.15],[1390.15,759.65],[1389.15,759.65],[1389.15,812.35]]],[[[1564.85,835.85],[1564.85,817.35],[1565.85,817.35],[1565.85,764.65],[1564.85,764.65],[1564.85,746.15],[1495.15,746.15],[1495.15,767.85],[1550.15,767.85],[1550.15,814.15],[1495.15,814.15],[1495.15,835.85],[1521.5,835.85],[1521.5,842.0],[1538.5,842.0],[1538.5,835.85],[1564.85,835.85]]],[[[1170.65,327.65],[1170.65,354.35],[1227.35,354.35],[1227.35,327.65],[1170.65,327.65]]],[[[1322.35,392.35],[1322.35,365.65],[1265.65,365.65],[1265.65,392.35],[1322.35,392.35]]],[[[1412.65,376.65],[1412.65,403.35],[1469.35,403.35],[1469.35,376.65],[1412.65,376.65]]],[[[1448.85,457.35],[1448.85,430.65],[1407.15,430.65],[1407.15,457.35],[1448.85,457.35]]],[[[1515.85,432.65],[1474.15,432.65],[1474.15,459.35],[1515.85,459.35],[1515.85,432.65]]],[[[1556.72,421.04],[1556.72,473.56],[1604.56,473.56],[1604.56,442.88],[1608.2,442.88],[1608.2,421.04],[1556.72,421.04]]],[[[1194.85,428.65],[1163.15,428.65],[1163.15,469.65],[1162.65,469.65],[1162.65,494.35],[1196.5,494.35],[1196.5,500.0],[1217.5,500.0],[1217.5,494.35],[1255.35,494.35],[1255.35,469.65],[1194.85,469.65],[1194.85,428.65]]],[[[1200.65,464.85],[1251.35,464.85],[1251.35,433.15],[1200.65,433.15],[1200.65,464.85]]],[[[919.15,465.85],[919.15,483.35],[963.5,483.35],[963.5,490.0],[984.5,490.0],[984.5,483.35],[1018.85,483.35],[1018.85,463.85],[1019.35,463.85],[1019.35,426.15],[982.85,426.15],[982.85,417.15],[913.15,417.15],[913.15,434.85],[913.65,434.85],[913.65,465.85],[919.15,465.85]],[[966.65,434.85],[966.65,462.65],[930.35,462.65],[930.35,434.85],[966.65,434.85]]],[[[1039.15,1172.85],[1039.15,1192.85],[1070.5,1192.85],[1070.5,1199.0],[1091.5,1199.0],[1091.5,1192.85],[1122.85,1192.85],[1122.85,1177.85],[1123.85,1177.85],[1123.85,1152.15],[1106.15,1152.15],[1106.15,1169.15],[1056.35,1169.15],[1056.35,1148.85],[1100.35,1148.85],[1100.35,1131.15],[1056.35,1131.15],[1056.35,1110.85],[1106.15,1110.85],[1106.15,1127.85],[1123.85,1127.85],[1123.85,1102.15],[1122.85,1102.15],[1122.85,1087.15],[1039.15,1087.15],[1039.15,1107.15],[1037.65,1107.15],[1037.65,1172.85],[1039.15,1172.85]]],[[[781.65,1124.85],[798.35,1124.85],[798.35,1103.85],[849.65,1103.85],[849.65,1162.15],[783.15,1162.15],[783.15,1185.85],[814.5,1185.85],[814.5,1192.0],[835.5,1192.0],[835.5,1185.85],[866.85,1185.85],[866.85,1165.85],[868.35,1165.85],[868.35,1100.15],[866.85,1100.15],[866.85,1080.15],[783.15,1080.15],[783.15,1099.15],[781.65,1099.15],[781.65,1124.85]]],[[[632.65,1072.65],[632.65,1181.35],[665.5,1181.35],[665.5,1187.0],[686.5,1187.0],[686.5,1181.35],[719.35,1181.35],[719.35,1072.65],[632.65,1072.65]],[[651.35,1117.35],[700.65,1117.35],[700.65,1158.65],[651.35,1158.65],[651.35,1117.35]],[[651.35,1102.65],[651.35,1095.35],[700.65,1095.35],[700.65,1102.65],[651.35,1102.65]]],[[[1192.85,1192.85],[1192.85,1169.15],[1175.15,1169.15],[1175.15,1192.85],[1192.85,1192.85]]],[[[1230.65,1141.35],[1230.65,1170.85],[1249.35,1170.85],[1249.35,1141.35],[1249.85,1141.35],[1249.85,1120.65],[1174.15,1120.65],[1174.15,1141.35],[1230.65,1141.35]]],[[[1174.15,1201.85],[1174.15,1212.85],[1205.5,1212.85],[1205.5,1218.0],[1226.5,1218.0],[1226.5,1212.85],[1251.85,1212.85],[1251.85,1191.15],[1189.85,1191.15],[1189.85,1174.15],[1172.15,1174.15],[1172.15,1201.85],[1174.15,1201.85]]],[[[1154.65,601.15],[1154.65,694.85],[1202.0,694.85],[1202.0,701.0],[1232.0,701.0],[1232.0,694.85],[1281.35,694.85],[1281.35,601.15],[1154.65,601.15]],[[1171.35,624.85],[1264.65,624.85],[1264.65,671.15],[1171.35,671.15],[1171.35,624.85]]],[[[1149.72,740.24],[1149.72,778.2],[1165.84,778.2],[1165.84,785.48],[1145.04,785.48],[1145.04,812.0],[1165.84,812.0],[1165.84,821.36],[1144.0,821.36],[1144.0,854.12],[1183.52,854.12],[1183.52,853.08],[1184.56,853.08],[1184.56,837.48],[1214.2,837.48],[1214.2,810.44],[1184.56,810.44],[1184.56,790.16],[1214.2,790.16],[1214.2,763.64],[1196.52,763.64],[1196.52,740.24],[1149.72,740.24]],[[1144.24,825.0],[1144.23,825.0],[1144.0,821.36],[1144.24,825.0]],[[1184.28,805.07],[1184.29,805.07],[1184.56,810.44],[1184.28,805.07]],[[1159.93,755.07],[1159.94,755.07],[1160.0,755.16],[1159.93,755.07]],[[1156.49,750.07],[1159.89,755.0],[1159.88,755.0],[1156.49,750.07]],[[1147.33,800.07],[1148.46,805.0],[1147.32,800.07],[1147.33,800.07]],[[1144.5,845.07],[1144.51,845.07],[1145.04,853.08],[1144.5,845.07]],[[1182.64,770.07],[1182.65,770.07],[1183.52,778.2],[1182.64,770.07]],[[1184.28,805.0],[1184.03,800.07],[1184.29,805.0],[1184.28,805.0]],[[1182.71,845.0],[1182.22,840.07],[1182.72,845.0],[1182.71,845.0]],[[1190.0,750.88],[1189.58,750.07],[1189.59,750.07],[1190.0,750.88]],[[1204.33,770.07],[1205.0,770.62],[1205.0,770.63],[1204.33,770.07]],[[1205.0,781.69],[1205.0,781.7],[1201.06,780.07],[1205.0,781.69]],[[1200.0,824.53],[1200.0,824.54],[1196.52,821.36],[1200.0,824.53]],[[1200.07,810.76],[1200.07,810.75],[1203.36,811.04],[1200.07,810.76]]],[[[1168.5,952.85],[1168.5,959.0],[1193.5,959.0],[1193.5,952.85],[1219.35,952.85],[1219.35,897.15],[1142.65,897.15],[1142.65,952.85],[1168.5,952.85]]],[[[948.6,912.0],[987.4,912.0],[987.4,914.0],[988.8,914.0],[988.8,912.0],[989.0,912.0],[989.0,909.0],[1030.5,909.0],[1030.5,807.0],[905.5,807.0],[905.5,909.0],[947.0,909.0],[947.0,912.0],[947.2,912.0],[947.2,914.0],[948.6,914.0],[948.6,912.0]]],[[[1372.54,1010.98],[1372.63,1015.25],[1372.93,1019.48],[1373.42,1023.69],[1374.1,1027.86],[1374.98,1031.98],[1376.04,1036.03],[1377.29,1040.0],[1378.72,1043.88],[1380.33,1047.65],[1382.11,1051.32],[1384.06,1054.85],[1386.16,1058.25],[1388.42,1061.49],[1390.83,1064.58],[1393.38,1067.5],[1396.05,1070.24],[1398.85,1072.8],[1401.77,1075.16],[1404.78,1077.32],[1407.9,1079.27],[1411.1,1081.01],[1414.37,1082.52],[1417.71,1083.81],[1421.1,1084.88],[1424.54,1085.71],[1428.01,1086.3],[1431.49,1086.66],[1435.0,1086.78],[1438.5,1086.66],[1441.99,1086.3],[1445.46,1085.71],[1448.9,1084.88],[1452.29,1083.81],[1455.63,1082.52],[1458.9,1081.01],[1462.1,1079.27],[1465.22,1077.32],[1468.23,1075.16],[1471.15,1072.8],[1473.95,1070.24],[1476.62,1067.5],[1479.17,1064.58],[1481.58,1061.49],[1483.84,1058.25],[1485.94,1054.85],[1487.89,1051.32],[1489.67,1047.65],[1491.28,1043.88],[1492.71,1040.0],[1493.96,1036.03],[1495.02,1031.98],[1495.9,1027.86],[1496.58,1023.69],[1497.07,1019.49],[1497.37,1015.25],[1497.46,1011.0],[1497.37,1006.75],[1497.07,1002.52],[1496.58,998.31],[1496.23,996.15],[1495.9,994.14],[1495.02,990.02],[1493.96,985.97],[1492.71,982.0],[1491.28,978.12],[1489.67,974.35],[1487.89,970.68],[1485.94,967.15],[1483.84,963.75],[1481.58,960.51],[1479.17,957.42],[1476.62,954.5],[1473.95,951.76],[1471.15,949.2],[1468.23,946.84],[1465.22,944.68],[1462.1,942.73],[1458.9,940.99],[1455.63,939.48],[1452.29,938.19],[1448.9,937.12],[1445.46,936.29],[1441.99,935.7],[1438.51,935.34],[1435.0,935.22],[1431.5,935.34],[1428.01,935.7],[1424.54,936.29],[1421.1,937.12],[1417.71,938.19],[1414.37,939.48],[1411.1,940.99],[1407.9,942.73],[1404.78,944.68],[1401.77,946.84],[1398.85,949.2],[1396.05,951.76],[1393.38,954.5],[1390.83,957.42],[1388.42,960.51],[1386.16,963.75],[1384.06,967.15],[1382.11,970.68],[1380.33,974.35],[1378.72,978.12],[1377.29,981.99],[1376.04,985.97],[1374.98,990.02],[1374.1,994.14],[1373.42,998.31],[1372.93,1002.52],[1372.63,1006.75],[1372.54,1010.98]],[[1434.99,1011.07],[1432.33,1017.73],[1434.97,1011.07],[1434.97,1011.06],[1434.92,1011.09],[1434.94,1010.98],[1430.04,1008.51],[1434.95,1010.97],[1430.19,1006.34],[1434.94,1010.94],[1430.9,1005.43],[1434.96,1010.94],[1435.02,1010.93],[1437.67,1004.27],[1435.03,1010.94],[1435.05,1010.95],[1440.02,1006.68],[1435.05,1010.97],[1440.91,1008.93],[1435.06,1010.98],[1435.06,1011.02],[1440.81,1013.47],[1435.05,1011.03],[1435.03,1011.06],[1437.98,1017.53],[1435.03,1011.07],[1437.03,1018.05],[1435.02,1011.07],[1435.01,1011.07],[1434.99,1011.07]],[[1433.83,1015.94],[1434.05,1014.99],[1434.99,1011.07],[1433.83,1015.94]],[[1431.73,1017.32],[1434.96,1011.07],[1434.97,1011.07],[1431.73,1017.32]],[[1434.89,1010.97],[1429.09,1008.93],[1434.94,1010.98],[1434.89,1010.97]],[[1435.12,1010.86],[1439.59,1006.02],[1435.05,1010.95],[1435.12,1010.86]],[[1435.69,1018.42],[1435.01,1011.14],[1435.01,1011.07],[1435.69,1018.42]],[[1413.81,1047.24],[1410.29,1053.26],[1410.28,1053.26],[1413.81,1047.24]],[[1416.82,948.96],[1416.76,949.86],[1416.75,949.83],[1416.82,948.96]],[[1411.39,1062.83],[1409.84,1064.1],[1409.84,1064.09],[1411.39,1062.83]],[[1392.28,1039.64],[1392.27,1039.64],[1391.02,1036.69],[1392.28,1039.64]],[[1392.79,981.32],[1392.78,981.31],[1393.67,979.5],[1392.79,981.32]],[[1380.0,1014.74],[1380.18,1014.73],[1380.0,1014.75],[1380.0,1014.74]],[[1391.02,985.31],[1386.09,982.43],[1391.02,985.3],[1391.02,985.31]],[[1398.17,1003.02],[1398.15,1003.02],[1393.35,999.47],[1398.17,1003.02]],[[1395.2,1045.26],[1400.22,1043.73],[1395.19,1045.27],[1395.2,1045.26]],[[1410.3,1010.91],[1404.52,1008.92],[1410.32,1010.91],[1410.3,1010.91]],[[1416.47,964.31],[1418.65,963.12],[1418.65,963.13],[1416.47,964.31]],[[1423.17,1060.8],[1424.86,1053.69],[1423.18,1060.79],[1423.17,1060.8]],[[1425.68,1001.38],[1425.67,1001.37],[1425.87,1001.1],[1425.68,1001.38]],[[1424.05,1022.29],[1424.09,1022.25],[1425.87,1020.9],[1424.05,1022.29]],[[1425.88,1020.88],[1430.65,1016.28],[1425.87,1020.9],[1425.88,1020.88]],[[1422.0,1020.23],[1422.02,1020.21],[1424.63,1018.91],[1422.0,1020.23]],[[1418.51,1014.62],[1418.56,1014.61],[1423.06,1014.31],[1418.51,1014.62]],[[1416.77,1008.51],[1422.81,1009.33],[1422.83,1009.34],[1416.77,1008.51]],[[1424.61,1003.08],[1422.06,1000.31],[1424.63,1003.09],[1424.61,1003.08]],[[1422.56,969.22],[1422.56,969.21],[1422.9,969.06],[1422.56,969.22]],[[1428.88,1011.84],[1422.88,1012.66],[1422.83,1012.66],[1428.88,1011.84]],[[1428.4,1055.73],[1425.5,1061.52],[1425.49,1061.52],[1428.4,1055.73]],[[1427.85,1062.08],[1427.84,1062.09],[1428.87,1054.8],[1427.85,1062.08]],[[1426.85,1054.32],[1429.46,1048.46],[1429.46,1048.49],[1426.85,1054.32]],[[1429.54,1069.81],[1432.6,1062.74],[1429.54,1069.83],[1429.54,1069.81]],[[1431.67,1083.0],[1431.63,1083.77],[1431.64,1083.47],[1431.67,1083.0]],[[1433.3,1018.17],[1433.63,1018.28],[1433.3,1018.18],[1433.3,1018.17]],[[1434.82,1011.1],[1434.05,1011.48],[1434.88,1011.06],[1434.82,1011.1]],[[1438.07,989.09],[1436.37,996.23],[1438.07,989.06],[1438.07,989.09]],[[1458.87,987.91],[1458.43,987.28],[1458.44,987.27],[1458.87,987.91]],[[1447.44,969.22],[1447.1,969.06],[1447.44,969.21],[1447.44,969.22]],[[1447.18,1011.83],[1442.19,1011.14],[1447.23,1011.83],[1447.18,1011.83]],[[1439.15,981.79],[1439.09,981.77],[1439.15,981.78],[1439.15,981.79]],[[1437.98,1004.47],[1440.83,998.18],[1440.87,998.11],[1437.98,1004.47]],[[1441.05,1031.98],[1440.81,1030.7],[1441.06,1032.0],[1441.05,1031.98]],[[1440.46,1028.88],[1439.88,1025.75],[1440.48,1028.93],[1440.46,1028.88]],[[1435.06,1011.06],[1439.35,1016.28],[1435.13,1011.16],[1435.06,1011.06]],[[1444.13,1001.1],[1445.96,999.7],[1445.94,999.73],[1444.13,1001.1]],[[1446.68,1045.2],[1446.68,1045.22],[1444.35,1038.39],[1446.68,1045.2]],[[1444.85,1043.49],[1444.84,1043.45],[1444.35,1038.39],[1444.85,1043.49]],[[1450.91,1022.03],[1451.05,1021.76],[1450.92,1022.04],[1450.91,1022.03]],[[1451.17,1003.96],[1452.31,1003.65],[1451.16,1003.97],[1451.17,1003.96]],[[1461.81,999.05],[1461.78,999.07],[1457.58,999.66],[1461.81,999.05]],[[1480.09,1033.66],[1476.42,1029.39],[1480.1,1033.66],[1480.09,1033.66]],[[1466.66,1033.29],[1466.67,1033.29],[1466.01,1034.64],[1466.66,1033.29]],[[1465.43,1057.28],[1465.43,1057.3],[1461.63,1051.52],[1465.43,1057.28]],[[1463.25,1059.29],[1463.24,1059.28],[1461.63,1051.52],[1463.25,1059.29]],[[1467.76,977.79],[1467.77,977.78],[1468.4,978.69],[1467.76,977.79]],[[1464.6,1004.76],[1465.1,1004.8],[1464.57,1004.77],[1464.6,1004.76]],[[1495.3,1027.7],[1495.28,1027.69],[1495.3,1027.69],[1495.3,1027.7]]],[[[444.08,540.88],[444.08,632.4],[464.88,632.4],[464.88,645.4],[494.52,645.4],[494.52,632.4],[495.04,632.4],[495.04,540.88],[444.08,540.88]]],[[[558.15,606.85],[585.85,606.85],[585.85,561.15],[558.15,561.15],[558.15,606.85]]],[[[525.15,624.65],[525.15,653.35],[584.85,653.35],[584.85,624.65],[525.15,624.65]]]]){
  ctx.beginPath()
  for(const ring of polygon){
   ctx.moveTo(...ring[0]);for(const point of ring.slice(1))ctx.lineTo(...point);ctx.closePath()
  }
  ctx.fill('evenodd')
 }
 ctx.restore()
 maskRoads(ctx,'#0000ff')
 maskPromenades(ctx,'#0000ff')
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 return {map,lamps}
}

// Soft halos are rendered together in one depth-tested draw.
function lampHalos(positions,level){
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{level},
  vertexShader:`varying float fade;
   void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    float dist=max(1.,-mv.z);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(3600./dist,2.,148.);
    fade=1.-smoothstep(80.,360.,dist);
   }`,
  fragmentShader:`varying float fade;uniform float level;
   void main(){
    float d=length(gl_PointCoord-.5);
    float a=pow(max(0.,1.-d*2.),3.);
    gl_FragColor=vec4(1.,.66,.29,a*fade*level*.74);
   }`
 })
 return new T.Points(geom,material)
}

// Pigment is a vertex colour baked by the Blender exporter. Restrict facade
// shading to building meshes so no blue-green foliage or road paint lights up.
function surface(o){
 const n=o.name
 if(o.material.map||n.includes('铺装')||n.includes('方砖')||n.includes('石阶'))return 'paving'
 if(n.startsWith('南门新铭')||n.startsWith('铭牌'))return 'letters'
 if(n.startsWith('p29_'))return 'gate'
 if(n.includes('水景')||n.startsWith('路灯'))return 'lamps'
 if(n.includes('书院窗格'))return 'court'
 if(/门厅玻璃|玻璃幕墙|深窗与采光顶|窄窗/.test(n))return 'building'
 if(n.includes('深窗格'))return 'hall'
 if(n.includes('门廊'))return 'lobby'
 if(n.startsWith('p23_'))return 'arena'
 if(/^p(0\d|1\d|2[0-3]|2[6-8])_/.test(n)||n.includes('附属建筑'))return 'building'
 return null
}
// A tileable RGBA field shared across every material. Each channel stores a
// different spatial frequency. Hardware mipmaps filter fine grain in motion.
function surfaceNoise(){
 const pixels=new Uint8Array(256*256*4)
 let seed=305
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24)
 for(const [ch,n] of [8,32,96,256].entries()){
  const values=Uint8Array.from({length:n*n},random)
  const at=(u,v)=>values[(u%n)+(v%n)*n]
  for(let i=0;i<256*256;i++){
   const x=(i%256)*n/256,y=(i>>8)*n/256,u=x|0,v=y|0,a=x-u,b=y-v
   pixels[4*i+ch]=Math.round((at(u,v)*(1-a)+at(u+1,v)*a)*(1-b)+(at(u,v+1)*(1-a)+at(u+1,v+1)*a)*b)
  }
 }
 const tex=new T.DataTexture(pixels,256,256,T.RGBAFormat)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}

const pane305=`
 // Keep the signboard, bronze mullions and lettering in their original material.
 if(abs(facadeNormal.y)<.48&&!isOrthographic){
  vec3 c=raw305;
  bool pane=c.b>c.r*1.53&&c.b>.071&&c.b>c.g*1.10&&c.b<.41;
  pane=pane&&distance(c,vec3(.036,.091,.141))>.005&&distance(c,vec3(.036,.058,.080))>.006;
  vec3 p=groundPos/${unit.toFixed(8)}+vec3(825.,0.,760.5);
  bool dormPlaque=p.y>8.5&&p.y<11.75&&(abs(p.z-699.12)<.2||abs(p.z-703.12)<.2||abs(p.z-837.12)<.2||abs(p.z-842.12)<.2||abs(p.z-321.12)<.2||abs(p.z-355.12)<.2);
  bool plaque305=distance(c,vec3(.022,.061,.098))<.006&&(dormPlaque||(p.z>1050.&&p.y>7.52&&p.y<10.33));
  if(plaque305)diffuseColor.rgb=vec3(.018,.051,.080);
  if(pane&&!plaque305){
   vec3 eye=normalize(groundPos-cameraPosition);
   vec3 N=normalize(facadeNormal);
   vec3 ray=reflect(eye,N);
   float graze=pow(1.-clamp(abs(dot(eye,N)),0.,1.),4.);
   float side=wn.x>.707?p.z:p.x;
   vec2 bay=vec2(side/4.41,(p.y-1.42)/4.7);
   bool front=p.z>904.&&p.z<906.&&abs(p.x-968.)<48.&&p.y>15.;
   if(front)bay=vec2((p.x-920.)/3.2,(p.y-15.05)/3.4);
   vec2 cell=floor(bay);
   float seed=grain39(cell);
   vec2 offset=fract(bay);
   float detail=1.-smoothstep(42.,125.,range39);
   float rim=seams39(bay)*detail*smoothstep(6.,10.,p.y);
   float bevel=(1.-smoothstep(.0,.105,1.-offset.y))*detail*smoothstep(6.,10.,p.y);
   ray.y+=(seed-.5)*.006;
   // Reflected horizon: overlapping ridges and a nearer line of campus buildings.
   vec2 az=normalize(ray.xz+vec2(.0001));
   float ridge=.056+.043*sin(dot(az,vec2(8.,11.)))+.029*sin(dot(az,vec2(23.,-17.)));
   vec4 hill=texture2D(mineral305,az*2.7);
   ridge+=dot(hill.rgb-.5,vec3(.042,.023,.013));
   float sky=smoothstep(ridge-.004,ridge+.006,ray.y);
   float clouds=texture2D(mineral305,az*1.3+vec2(ray.y,ray.y*2.+cloud65*.35)).r;
   float evening=smoothstep(.03,.46,lampLevel)*(1.-smoothstep(.58,.98,lampLevel));
   vec3 zenith=mix(vec3(.065,.205,.41),vec3(.21,.17,.285),evening);
   vec3 horizon=mix(vec3(.41,.64,.78),vec3(.92,.44,.205),evening);
   vec3 air=mix(horizon,zenith,smoothstep(.035,.57,ray.y));
   air+=vec3(.17,.17,.16)*smoothstep(.61,.91,clouds);
   vec3 hills=mix(vec3(.044,.094,.135),vec3(.135,.219,.285),hill.g);
   hills+=vec3(.18,.22,.24)*smoothstep(.092,.16,ridge)*smoothstep(ridge-.028,ridge,ray.y);
   vec3 reflected=mix(hills,air,sky);
   float street=side+70.*(wn.x>.707?ray.z:ray.x);
   float roof=.019+grain39(vec2(floor(street/12.),2.))*.067;
   float silhouette=1.-smoothstep(roof-.005,roof+.004,ray.y);
   vec2 opposite=vec2(street/2.7,ray.y*55.);
   vec2 op=abs(fract(opposite)-.5);
   float w=(1.-smoothstep(.24,.33,max(op.x,op.y)))*smoothstep(-.06,.02,ray.y);
   reflected=mix(reflected,mix(vec3(.048,.084,.093),vec3(.16,.18,.175)-w*.073,smoothstep(-.04,.02,ray.y)),silhouette*.86);
   float daylight=1.-smoothstep(.58,1.,lampLevel);
   // A narrow inner reveal, curtains, and an offset ceiling at a virtual depth.
   vec2 inside=fract(bay+vec2(wn.x>.707?eye.z:eye.x,eye.y)*.29/max(.3,abs(dot(eye,N))));
   float curtain=(1.-smoothstep(.0,.045,inside.x-.32*seed))*step(.50,seed)*detail*smoothstep(8.,13.,p.y);
   float ceiling=(1.-smoothstep(.008,.04,abs(inside.y-.82)))*step(.54,seed)*detail*smoothstep(7.,10.,p.y);
   // Group upper-storey panes by bay. Each unit shares the blind height
   // and curtain fabric but the view behind the glass moves with the eye.
   float upper=detail*smoothstep(5.9,9.8,p.y)*(1.-smoothstep(.05,.21,fwidth(bay.x)));
   vec2 frameUv=fract(bay*vec2(2.,1.));
   float rail=1.-smoothstep(.008,.024+fwidth(bay.x),min(frameUv.x,1.-frameUv.x));
   float header=1.-smoothstep(.006,.018+fwidth(bay.y),abs(frameUv.y-.42));
   float trim=max(rail,header)*upper;
   float blinds=smoothstep(.97-.55*seed,1.-.55*seed,inside.y)*step(.37,seed)*upper;
   float pleat=.7+.3*cos(inside.y*137.)*(1.-smoothstep(.006,.026,fwidth(bay.y)));
   reflected=mix(reflected,mix(vec3(.18,.25,.31),vec3(.54,.47,.34),seed)*pleat,blinds*.69);
   reflected=mix(reflected,vec3(.047,.067,.085),trim*.89);
   float sheen=(.45+.32*graze)*(.81+.24*seed)*(.45+.55*smoothstep(2.,11.,p.y));
   diffuseColor.rgb*=.37+.17*seed;
   totalEmissiveRadiance+=daylight*(reflected*sheen+vec3(.072,.063,.046)*curtain+vec3(.19,.15,.087)*ceiling)
                         *(1.-.56*rim-.28*bevel);
   roughnessFactor=.19+.12*seed;
  }
 }`

const windows=`
 float grain39(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float seams39(vec2 uv){
  vec2 aa=max(fwidth(uv),vec2(.0001));
  vec2 side=abs(fract(uv-.5)-.5);
  vec2 seam=1.-smoothstep(vec2(.001),.003+aa*.92,side);
  return max(seam.x,seam.y)*(1.-smoothstep(.06,.3,max(aa.x,aa.y)));
 }
 vec3 windowLight(float col,float row){
  vec2 cell=floor(vec2(col,row));
  vec2 uv=fract(vec2(col,row));
  float seed=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
  float brightness=seed>.42?.27+.52*seed:.045;
  vec3 tint=seed<.34?vec3(.31,.67,1.):mix(vec3(1.,.39,.13),vec3(1.,.82,.5),seed);
  float seam=smoothstep(0.,.06,min(uv.x,1.-uv.x));
  float light=.54+.46*smoothstep(.1,.9,uv.y);
  light+=.26*smoothstep(.74,.94,uv.y);
  return tint*brightness*mix(.45,1.,seam)*light;
 }`
function lightShader(kind,wet){
 const glazing=`
   // Keep the titanium frames and the dark signboard unlit.
   bool frameColor=distance(base,vec3(.036,.091,.141))<.003;
   bool isGlass=base.b>base.r*1.9&&base.g>base.r*1.38&&base.b<.4&&base.b>.07&&!frameColor;
   if(isGlass&&abs(facadeNormal.y)<.55){
    float axis=abs(facadeNormal.x)>.707?g.z:g.x;
    float row=(g.y-1.15)/4.9;
    float col=axis/4.8;
    ${kind==='hall'?`
     if(g.y>15.05&&g.y<35.7){
      row=(g.y-15.05)/3.4;col=(g.x-920.)/3.2;
      radiance+=windowLight(col,row);
     }else if(g.y<12.35){
      float shade=.33+.49*smoothstep(3.3,11.65,g.y);
      radiance+=vec3(.96,.56,.24)*shade*(.87+.12*cos(g.x*1.32));
     }else{
      radiance+=vec3(.14,.23,.32)*.69;
     }
    `:kind==='lobby'?`
     radiance+=vec3(1.,.62,.28)*(.23+.44*smoothstep(1.8,8.,g.y));
    `:kind==='arena'?`
     float a=atan((g.x-1435.)/55.,(g.z-1011.)/67.);
     float tint=.3+.25*cos(a*64.);
     radiance+=vec3(.96,.59,.28)*(.55+tint)*(.33+.52*smoothstep(3.,22.,g.y));
    `:`
     radiance+=windowLight(col,row);
    `}
   }`
 const shaders={
  letters:'radiance+=vec3(1.,.55,.16)*1.25;',
  paving:`
   float beam=texture2D(lightField,g.xz/vec2(1650.,1521.)).r;
   radiance+=vec3(1.,.54,.19)*beam*(base.r+.1)*.52;`,
  gate:`
   float side=abs(g.x-945.);
   float u=min(abs(side-11.),min(abs(side-16.),abs(side-26.)));
   float wash=exp(-u*u/(5.+g.y*.65))*exp(-g.y*.075);
   float inner=1.-smoothstep(4.,6.8,side);
   radiance+=vec3(1.,.50,.21)*base*(.06+1.8*wash+.59*inner*step(g.y,20.));`,
  lamps:`
   if(base.r>.95)radiance+=vec3(2.,1.4,.65);
   if(base.b>.48&&base.r<.12){
    float shimmer=.5+.5*sin(16.*g.z+2.*sin(g.x*.7+g.z*.83));
    radiance+=vec3(.012,.119,.22)*(.7+.34*shimmer);
    // Planar approximation of the academic centre reflected in the pool.
    vec3 ray=reflect(normalize(groundPos-cameraPosition),vec3(0.,1.,0.));
    if(ray.z<-.08 && !isOrthographic){
     float ripple=sin(14.*g.z+sin(g.x*1.82))*sin(6.*g.z+g.x*.83);
     vec3 hit=g+ray*((906.-g.z)/ray.z);
     hit.xy+=vec2(.23*shimmer,.39*ripple)*(1.+.041*hit.y);
     if(hit.y>15.05&&hit.y<35.7&&abs(hit.x-968.)<48.){
      radiance+=windowLight((hit.x-920.)/3.2,(hit.y-15.05)/3.4)*.37;
     }else if(hit.y<13.&&abs(hit.x-968.)<21.){
      radiance+=vec3(.21,.116,.04)*shimmer*(1.-smoothstep(10.,21.,abs(hit.x-968.)));
     }
    }
    radiance+=vec3(.07,.21,.29)*exp(-abs(abs(g.x-960.)-11.)*.62);
   }`,
  hall:glazing+`
   if(g.y>35.7&&base.r>.3)radiance+=vec3(.64,.30,.10)*exp(-(g.y-35.7)*1.45);
   if(g.y<14.6&&base.r>.36){
    float beam=pow(.5+.5*cos((g.x-968.)*1.0472),3.);
    radiance+=vec3(.42,.15,.042)*beam*exp(-abs(g.y-4.)*.16);
   }`,
  court:`
   // The six courtyards share a 15 bay facade, with a different origin each.
   float center=g.x<940.?883.:g.x<1200.?996.:g.z<790.?(g.x<1480.?1431.:1537.):(g.x<1480.?1425.:1530.);
   float dx=g.x-center;
   float origin=center<900.?270.:center<1100.?304.:g.z<790.?(center<1480.?648.:652.):(center<1480.?786.:791.);
   float dz=g.z-origin;
   if(base.b>.071&&base.b>1.92*base.r&&abs(facadeNormal.y)<.45&&dz<49.){
    vec2 cell=vec2(dx/4.41+.5,(g.y-1.5)/4.5);
    vec2 uv=vec2((fract(cell.x)-.5)*1.409+.5,fract(cell.y)*1.822);
    float n=grain39(floor(cell)+center);
    float curtain=1.-smoothstep(.06,.12,min(uv.x,1.-uv.x)-n*.31);
    float folds=.51+.29*sin(uv.x*55.+n);
    float beam=.45+.33*smoothstep(.04,.44,uv.y)+.22*smoothstep(.8,1.,uv.y);
    vec3 hue=n<.32?vec3(.69,.85,1.):mix(vec3(1.,.51,.19),vec3(1.,.79,.45),n);
    radiance+=dz>46.?vec3(.82,.48,.235)*(.19+.34*smoothstep(1.2,7.9,g.y)):hue*beam*(n<.24?.034:.37+n*.47)*mix(1.,folds,curtain);
   }`,
  lobby:glazing,arena:glazing,building:glazing
 }
 return `#include <emissivemap_fragment>
 // World-aligned stone, aggregate and glass. Filter fine frequencies at distance.
 vec3 wn=abs(facadeNormal);
 vec2 plane39=wn.y>.6?groundPos.xz:vec2(wn.x>.7?groundPos.z:groundPos.x,groundPos.y);
 float range39=length(groundPos-cameraPosition);

 float shade65=texture2D(mineral305,groundPos.xz*.0016+vec2(cloud65*.07,0.)).r;
 diffuseColor.rgb*=1.-.115*smoothstep(.37,.87,shade65)*(1.-smoothstep(.0,.49,lampLevel));
 vec3 raw305=diffuseColor.rgb;
 vec4 speck305=texture2D(mineral305,plane39*.37)-.5;
 vec4 patch305=texture2D(mineral305,plane39*.044)-.5;
 float near305=1.-smoothstep(15.,70.,range39);
 if(wn.y>.65){
  vec2 atlas=(groundPos.xz/${unit.toFixed(8)}+vec2(825.,760.5))/vec2(1650.,1521.);
  vec3 field=texture2D(lightField,atlas).rgb;
  float road=field.b*(1.-smoothstep(.2,.8,groundPos.y));
  // The aerial texture bleeds green across the paved central promenade.
  // Correct only the indexed path within the garden, preserving road markings.
  vec2 court=atlas*vec2(1650.,1521.);
  float walk=road*(1.-smoothstep(29.,32.,abs(court.x-946.)))*smoothstep(1292.,1300.,court.y)*(1.-smoothstep(1408.,1416.,court.y));
  walk+=road*(1.-smoothstep(4.9,6.35,abs(court.x-958.)))*smoothstep(1165.,1170.,court.y)*(1.-smoothstep(1269.,1276.,court.y));
  // Recover the surveyed footpath boundary even when bilinear filtering
  // mixes the pale pavers with grass. Do not repaint dark asphalt or markings.
  float apron=0.;
  if(court.x>1390.&&court.x<1580.){
   vec2 dorm=court.y<780.?(court.x<1480.?vec2(1430.,702.):vec2(1534.,707.)):
    (court.x<1480.?vec2(1425.,838.):vec2(1530.,843.));
   vec2 front=abs(court-dorm);
   apron=(1.-smoothstep(16.,17.,front.x))*(1.-smoothstep(4.,5.,front.y));
   apron=max(apron,(1.-smoothstep(5.88,6.04,front.x))*(1.-smoothstep(12.,13.,front.y)));
  }
  float path308=max(apron,smoothstep(.24,.48,road))*smoothstep(.107,.22,raw305.g);
  float green308=smoothstep(.015,.075,raw305.g-raw305.b)*smoothstep(-.052,.012,raw305.g-raw305.r);
  float spill=clamp(max(walk,path308)*green308,0.,1.)*(1.-smoothstep(.2,.41,groundPos.y));
  raw305=mix(raw305,vec3(1.,.959,.86)*(.26+.36*raw305.g),spill);
  diffuseColor.rgb=raw305;
  float grass=smoothstep(.017,.09,raw305.g-raw305.b)*smoothstep(-.075,.026,raw305.g-raw305.r)*(1.-road);
  float edge308=1.-smoothstep(.04,.43,abs(field.b-.51));
  float nearTurf=grass*near305;
  if(nearTurf>.001){
   float fibers=texture2D(mineral305,plane39*vec2(.51,1.49)).b-.5;
   vec3 tint=vec3(.081,.128,.045)*(.84+.34*patch305.r);
   vec3 turf=mix(raw305,tint,.24)*vec3(.94,.96,.91);
   turf=mix(turf,vec3(dot(turf,vec3(.3,.55,.15))),.22*smoothstep(.04,.19,turf.g-turf.r));
   float rows=sin(plane39.y*1.14+plane39.x*.17+patch305.g*.42);
   turf*=1.+.085*rows+.42*patch305.g+.31*speck305.r+.58*speck305.b+.64*fibers;
   turf*=1.-.21*edge308;
   diffuseColor.rgb=mix(raw305,turf,nearTurf);
  }
  float chroma=max(raw305.r,max(raw305.g,raw305.b))-min(raw305.r,min(raw305.g,raw305.b));
  float neutral=(1.-smoothstep(.10,.24,chroma))*(1.-grass);
  float paving=smoothstep(.16,.35,raw305.r)*neutral;
  float asphalt=(1.-smoothstep(.13,.3,raw305.r))*neutral;
  // Only horizontal, neutral slabs receive the staggered granite bond.
  vec2 slab=plane39/vec2(1.24,.62);
  slab.x+=.5*mod(floor(slab.y),2.);
  float joint=seams39(slab)*(1.-smoothstep(.032,.16,length(fwidth(plane39))));
  float varTile=grain39(floor(slab))-.5;
  float grit=dot(speck305.gba,vec3(.081,.17,.22));
  diffuseColor.rgb*=1.+paving*(.155*varTile-.32*joint-.085*seams39(plane39/vec2(6.2,3.72)))*(.29+.71*near305)
                     +near305*(grit+.042*patch305.r)*(paving+1.5*asphalt);
  ${kind==='paving'?`
  // Repaint the approaches to the east and west gates in metres. Keep the
  // central driving circuit and the junctions at both ends independent.
  bool east=court.x>1373.;
  float along=court.x;
  float middle=east?545.+(along-1373.)*5./235.:
    (along<448.?506.+(along-172.)*6./276.:512.+(along-448.)*6./176.);
  float lane=abs(court.y-middle)*.756;
  float start=east?1387.:175.,finish=east?1607.:610.;
  float u=(along-start)*.756;
  float band=abs(fract(u/6.2)-.5)*6.2;
  vec2 aa=max(vec2(.009),.66*fwidth(vec2(u,lane)));
  float dash=1.-smoothstep(1.43-aa.x,1.43+aa.x,band);
  float endMix=smoothstep(start,start+2.,along)*(1.-smoothstep(finish-2.,finish,along));
  float coverage=endMix*(1.-smoothstep(7.23,7.51,lane))*road;
  if(coverage>.001){
   float curb=1.-smoothstep(.064-aa.y,.064+aa.y,abs(lane-6.86));
   float white=1.-smoothstep(.062-aa.y,.062+aa.y,abs(lane-3.46));
   float yellow=1.-smoothstep(.091-aa.y,.091+aa.y,lane);
   float wear=.86+.12*speck305.g;
   float tyre=smoothstep(.51,.78,abs(mod(lane,3.46)-1.73))*(1.-smoothstep(.84,1.14,abs(mod(lane,3.46)-1.73)));
   vec3 tar=vec3(.103,.108,.116)*(1.+.17*patch305.g+.23*speck305.r+1.12*grit-.116*tyre);
   tar=mix(tar,vec3(.8,.78,.7),wear*max(white*dash,curb));
   tar=mix(tar,vec3(.94,.64,.12),wear*yellow*dash);
   diffuseColor.rgb=mix(diffuseColor.rgb,tar,coverage);
  }`:''}
  diffuseColor.rgb*=1.-.39*field.g*(1.-smoothstep(.1,3.5,groundPos.y));
  roughnessFactor=mix(roughnessFactor,.76+.12*varTile,paving);
  diffuseColor.rgb*=1.-.15*edge308*near305*neutral;
  roughnessFactor=mix(roughnessFactor,.94,asphalt);
  ${wet?`
  // Trace the direction of the reflected view through the campus light atlas.
  if(wet312.x>.0&&groundPos.y<.43&&near305>0.){
   float film=wet312.x*max(road,neutral)*(1.-grass)*near305;
   float basin=patch305.r+.49*patch305.g+.065*speck305.r;
   float puddle=smoothstep(.022,.106,basin)*(1.-joint*paving*.75);
   float amount=film*(.22+.78*puddle);
   diffuseColor.rgb*=1.-film*(.24+.26*puddle);
   roughnessFactor=mix(roughnessFactor,.21,amount);
   vec3 ray=normalize(groundPos-cameraPosition);
   float grazing=pow(max(0.,1.-abs(ray.y)),3.);
   vec2 offset=ray.xz/(vec2(1650.,1521.)*${unit.toFixed(8)});
   vec2 lightA=texture2D(lightField,atlas+offset*(2.6+patch305.g)).rg;
   vec2 lightB=texture2D(lightField,atlas+offset*7.4).rg;
   float sky=1.-.65*max(lightA.g,lightB.g);
   vec3 sheen=mix(vec3(.37,.52,.67),vec3(.029,.066,.129),lampLevel)*sky*(.105+.49*grazing);
   float glint=dot(vec3(field.r,lightA.r,lightB.r),vec3(.23,.51,.26));
   sheen+=vec3(1.,.55,.23)*lampLevel*glint*glint*(.56+grazing)*(.93+.42*speck305.g);
   if(wet312.z>.5&&range39<12.){
    vec2 cell=groundPos.xz*1.47;
    float seed=grain39(floor(cell));
    float age=fract(wet312.y*(.83+.67*seed)+seed*14.);
    float radius=length(fract(cell)-.5-vec2(seed-.5,fract(seed*7.)-.5)*.46);
    float ring=(1.-smoothstep(.004,.024,abs(radius-(.142+.106*seed)*age)))*smoothstep(.38,.56,fract(seed*57.));
    sheen+=vec3(.29,.39,.46)*ring*age*(1.-age)*3.*(1.-smoothstep(5.,12.,range39))*(1.-.65*lampLevel);
   }
   totalEmissiveRadiance+=sheen*amount;
  }`:''}
 }else{
  float stone=smoothstep(.17,.43,raw305.r);
  vec2 slabs=plane39/vec2(1.27,.64);
  float variation=grain39(floor(slabs))-.5;
  float seams=seams39(slabs)+.52*seams39(slabs/vec2(4.,5.));
  float grain=dot(speck305,vec4(.048,.081,.23,.17))+.078*patch305.g;
  float streaks=texture2D(mineral305,plane39*vec2(.16,.014)).g-.5;
  float baseShade=.72+.28*smoothstep(-.1,1.55,groundPos.y);
  diffuseColor.rgb*=baseShade*(1.+stone*(.127*variation-.22*seams+near305*(grain+.063*streaks)));
  roughnessFactor=mix(roughnessFactor,.73+.105*variation,stone);
 }
 ${['building','lobby','court','hall','arena'].includes(kind)?pane305:''}
 if(lampLevel>.0){
  vec3 g=groundPos/${unit.toFixed(8)}+vec3(825.,0.,760.5);
  vec3 base=raw305;
  vec3 radiance=vec3(0.);
  ${shaders[kind]}
  if(base.r>.9 && base.g>.69 && base.b<.67)radiance+=vec3(1.,.68,.28)*.6;
  totalEmissiveRadiance+=lampLevel*radiance;
 }`
}

export function createLighting({campus,scene,sun,ambient,dome,renderer,onChange,onMaterialReady,onPreviewReady}){
 const field=makeLightField(),mineral=surfaceNoise(),level={value:0}
 const wet=dome?(dome.userData.wet312={value:new T.Vector3()}):null
 const halos=dome?lampHalos(field.lamps,level):null
 if(halos)scene.add(halos)
 const cache=new Map()
 function dress(o){
  if(!o.isMesh)return
  const kind=surface(o)
  if(!kind)return
  const original=o.material,key=original.uuid+kind
  if(!cache.has(key)){
   // Keep existing material hooks when adding the campus lighting pass.
   const mat=original.clone()
   const water=kind==='paving'&&wet
   mat.customProgramCacheKey=()=>kind+(water?'-rain312-':'-')+original.customProgramCacheKey()
   mat.onBeforeCompile=(shader,r)=>{
    original.onBeforeCompile(shader,r)
    if(water)shader.uniforms.wet312=water
    shader.uniforms.lampLevel=level
    shader.uniforms.cloud65=dome?.material.uniforms.drift??{value:0}
    shader.uniforms.lightField={value:field.map}
    shader.uniforms.mineral305={value:mineral}
    shader.vertexShader='varying vec3 groundPos;varying vec3 facadeNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n facadeNormal=normalize(mat3(modelMatrix)*normal);groundPos=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=(water?'uniform vec3 wet312;':'')+'varying vec3 groundPos;varying vec3 facadeNormal;uniform float lampLevel;uniform float cloud65;uniform sampler2D lightField;uniform sampler2D mineral305;\n'+windows+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',lightShader(kind,water))
   }
   cache.set(key,mat)
  }
  o.material=cache.get(key)
 }
 campus.traverse(dress)
 onMaterialReady?.(dress)
 let choice=new URLSearchParams(location.search).get('time')
 if(modes.some(m=>m.id===choice)){
  // Preview links only override the active tab, leaving the saved choice intact.
  try{sessionStorage.setItem('light-preview',choice)}catch{}
 }else{
  try{choice=sessionStorage.getItem('light-preview')||localStorage.getItem('campus-light')}catch{}
 }
 const panel=document.getElementById('lightModes')
 const buttons=modes.map((m,i)=>{
  const b=document.createElement('button')
  b.title=m.name;b.setAttribute('aria-label',m.name)
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg><span>'+m.name+'</span>'
  b.onclick=()=>apply(i,true);panel.append(b)
  return b
 })
 const offset=new T.Vector3()
 function apply(i,remember=false,solarInfo=null){
  const m=modes[i]
  level.value=m.lamps
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
  document.documentElement.dataset.light=m.id
  ambient.color.setHex(m.sky);ambient.groundColor.setHex(m.earth);ambient.intensity=m.ambient
  sun.color.setHex(m.sun);sun.intensity=m.power;sun.userData.dryPower=m.power
  offset.fromArray(m.dir)
  const live=solarInfo&&m.id!=='night'
  if(live){
   offset.fromArray(solarInfo.direction).multiplyScalar(220)
   const strength=solarInfo.elevation>0?.45+2.18*Math.sqrt(Math.sin(solarInfo.elevation*Math.PI/180)):0
   sun.intensity=strength;sun.userData.dryPower=strength
   // Only clamp below horizon to keep decorative silhouette stable; sunlight is zero.
   if(offset.y<=0)offset.y=6
  }
  if(dome){
   const skyDirection=dome.material.uniforms.sunDirection75
   if(skyDirection){if(live)skyDirection.value.fromArray(solarInfo.direction).normalize();else skyDirection.value.copy(offset).normalize()}
   dome.material.uniforms.period.value=i
   scene.fog.color.setHex(m.fog);scene.fog.density=m.density*(new URLSearchParams(location.search).get('hd')==='1'?.67:1)
   scene.fog.userData57=scene.fog.density
   halos.visible=i>0
   sun.position.copy(sun.target.position).add(offset)
  }else{
   sun.position.copy(offset).setLength(1420)
  }
  renderer.shadowMap.needsUpdate=true
  if(remember){
   try{sessionStorage.removeItem('light-preview');localStorage.setItem('campus-light',m.id)}catch{}
   const url=new URL(location.href)
   if(url.searchParams.has('time')){
    url.searchParams.set('time',m.id)
    history.replaceState(null,'',url)
   }
  }
  onChange(m.id)
  if(solarInfo)window.dispatchEvent(new Event('solar75-change'))
 }
 if(dome)window.campusSolar75={applyDate(date){
  const s=solar75(date);apply(modes.findIndex(m=>m.id===s.mode),false,s)
  document.documentElement.dataset.solarMode75=s.mode
  document.documentElement.dataset.solarElevation75=s.elevation.toFixed(3)
  document.documentElement.dataset.solarAzimuth75=s.azimuth.toFixed(3)
  return s
 }}
 apply(Math.max(0,modes.findIndex(m=>m.id===choice)))
 onPreviewReady?.(i=>{if(modes[i])apply(i)})
 return offset
}
