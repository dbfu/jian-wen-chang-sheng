// The original illustration is the texture atlas. Contours are registered
// in its 1672 × 941 coordinates. Soft mattes preserve the fine flyaway hairs.
const clamp=n=>Math.min(1,Math.max(0,n))
const dark=(r,g,b)=>clamp((172-.25*r-.58*g-.17*b)/90)
const red=(r,g,b)=>clamp((r-g-12)/44)
function layer(img,x,y,w,h,outline,matte,underlay){
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const c=sheet.getContext('2d',{willReadFrequently:!!matte})
  c.translate(-x,-y)
  c.save();c.clip(new Path2D(outline))
  c.drawImage(img,0,0)
  c.restore()
  if(matte){
    const pixels=c.getImageData(0,0,w,h),data=pixels.data
    for(let j=0;j<data.length;j+=4){
      if(!data[j+3])continue
      const col=(j/4)%w,row=Math.floor(j/4/w)
      data[j+3]*=matte(data[j],data[j+1],data[j+2],x+col,y+row)
    }
    c.putImageData(pixels,0,0)
  }
  if(underlay){
    c.globalCompositeOperation='destination-over'
    underlay(c,img)
  }
  return {sheet,x,y,w,h}
}

// The raised sleeve reveals the folds of the tunic and the continuation
// of the brocade belt. Both belong behind the moving arm.
function waist(c){
  const pleats=c.createLinearGradient(1166,318,1202,328)
  for(const [n,color] of [[0,'#947b64'],[.46,'#d6bfa7'],[.59,'#af9682'],[.84,'#78645b'],[1,'#ad9883']])pleats.addColorStop(n,color)
  c.fillStyle=pleats
  c.fill(new Path2D('M1162 272L1186 270L1218 319L1214 329Q1186 332 1160 349Z'))
}
function belt(c,img){
  const stripe='M1166 340Q1190 328 1225 325'
  c.save()
  c.clip(new Path2D(stripe+'V375L1155 399L1160 363Z'))
  // A reflected continuation of the visible right-hand brocade disappears
  // under the center clasp when the sleeve drops.
  c.save()
  c.translate(1222,326);c.transform(-1.43,.44,0,1.05,0,0)
  c.drawImage(img,1228,325,24,57,0,0,24,57)
  c.restore()
  for(const [offset,color] of [[0,'#9a784b'],[2,'#534333'],[16,'#9b7b55'],[19,'#785337'],[33,'#986e46'],[35,'#614829'],[55,'#ad905e']]){
    c.save();c.translate(0,offset)
    c.lineWidth=1.35;c.strokeStyle=color
    c.stroke(new Path2D('M1155 353Q1189 327 1227 325'))
    c.restore()
  }
  const braid=c.createLinearGradient(1193,331,1204,381)
  for(const [n,color] of [[0,'#263238'],[.25,'#152129'],[.4,'#614736'],[.53,'#30211a'],[.72,'#182124'],[1,'#604735']]){
    braid.addColorStop(n,color)
  }
  c.fillStyle=braid;c.fillRect(1150,320,88,84)
  c.restore()
}
function thread(path,color,width){
  return c=>{
    c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.stroke(new Path2D(path))
  }
}

export function summitArt(img){
  const part=(...args)=>layer(img,...args)
  return {
    // Planted boots, underskirt and belt
    legs:part(1054,321,286,466,`M1154 395Q1191 391 1191 377Q1216 368 1223 352L1209 325L1250 329L1255 366L1270 390L1301 421
      L1339 771L1334 782Q1333 776 1312 776L1279 765Q1278 779 1248 770L1250 750L1242 745
      Q1207 746 1194 724L1168 720L1152 710L1146 731L1147 777Q1130 781 1116 774
      Q1070 775 1076 755L1097 748L1116 734L1122 718Q1103 728 1102 710L1111 681L1103 670
      L1107 643L1092 659L1086 680L1091 695L1082 690L1083 675Q1043 634 1074 609L1104 582
      L1110 560Q1105 547 1116 527L1133 483L1130 468L1142 443L1151 410Z`,null,belt),
    // Rear white silk, the outer robe and the embroidered front fold overlap.
    train:part(1250,354,422,247,`M1250 420L1292 415L1318 417Q1365 359 1431 380
      Q1513 355 1519 417Q1545 401 1558 402Q1631 353 1672 359V568L1386 595Z`),
    robe:part(1220,380,452,450,`M1220 389L1248 382Q1307 428 1340 439L1377 477
      Q1447 475 1464 489Q1539 431 1576 430Q1620 399 1672 424V598Q1634 584 1604 610
      L1594 612Q1626 645 1672 641V820Q1612 833 1560 813L1538 803
      Q1455 845 1376 795L1342 759L1320 753L1264 734L1232 590Z`),
    fold:part(1230,456,442,158,`M1230 469Q1271 506 1364 491Q1420 482 1497 533
      Q1519 536 1548 516Q1614 472 1672 486V577Q1585 506 1512 578
      Q1458 639 1386 566Q1349 502 1267 577L1230 544Z`),
    // Right sleeve, chest and shoulder armor
    torso:part(1142,206,216,220,`M1145 236L1174 232L1195 210L1217 208L1268 270
      L1310 317Q1330 343 1355 357Q1353 373 1324 389Q1314 405 1298 401L1297 418
      L1266 394L1257 375L1258 350L1250 334L1209 326L1190 294Q1180 253 1145 236Z`,null,waist),
    sleeve:part(1104,234,121,162,`M1155 239Q1189 249 1190 289Q1212 324 1222 352
      Q1212 371 1188 377Q1175 399 1141 389L1136 378L1114 380L1106 370L1113 358
      L1108 343L1129 320L1129 310L1136 291L1136 281L1140 282Q1143 254 1155 239Z`),
    forearm:part(1094,340,68,102,`M1113 367L1152 340L1159 365L1131 402L1118 426L1099 440L1095 436L1099 415L1107 392Z`),
    grip:part(1042,401,100,144,`M1098 436L1116 423L1132 403L1139 402L1135 418L1132 417
      L1119 436L1123 443L1118 446L1116 452L1115 456L1109 459Q1109 468 1103 464
      L1101 462L1099 469L1101 474L1109 477L1110 473Q1114 481 1105 490L1105 483
      L1094 486L1087 492L1085 503L1077 504L1045 544L1065 496L1072 483L1078 475
      L1075 467L1070 471L1072 462L1081 454L1081 460L1093 461L1095 456L1092 450Z`),
    head:part(1166,121,102,122,`M1166 177L1178 158L1194 155L1204 125L1237 123
      L1235 144L1268 146L1265 161L1231 161L1236 188L1252 224L1211 241L1203 216
      L1188 221L1183 205L1167 198Z`,
      (r,g,b,x,y)=>x>1208&&x<1226&&y>=144&&y<158?1:x<1204&&y>189&&x>1182?clamp((241-g)/45):dark(r,g,b)),
    hair:part(1200,175,227,151,`M1200 179L1232 177L1254 198L1286 216L1310 199
      Q1399 201 1427 231L1417 290L1377 298L1348 291L1345 322L1318 326
      L1312 298L1260 285L1240 317L1207 274Z`,
      (r,g,b,x,y)=>x<1236&&y<262?1:dark(r,g,b)*clamp((62-r+g)/38)),
    tie:part(1220,150,213,41,`M1220 159L1234 158Q1258 180 1292 164L1311 150L1338 151
      L1373 173L1433 160L1401 191L1357 184L1337 168L1300 170L1279 178L1243 176Z`,red,
      thread('M1335 161C1351 162 1357 180 1374 181','#ab3428',1.85)),
    knot:part(1220,157,161,48,`M1220 160L1230 160L1242 173L1260 179L1299 176
      L1339 193L1379 181L1374 204L1323 202L1300 187L1269 185L1249 185Z`,red,
      thread('M1252 181Q1260 184 1288 179','#951e15',1.45)),
    scarf:part(1248,113,424,265,`M1248 259L1337 281L1370 303L1414 277L1444 230
      L1503 207L1534 228L1552 181L1610 127L1672 116V322L1557 377L1421 367L1314 333Z`,red,
      thread('M1434 255C1468 249 1457 219 1501 224Q1519 223 1532 239 M1540 365C1594 354 1570 300 1641 299 M1312 293Q1335 316 1353 312','#af3e2f',1.6))
  }
}
