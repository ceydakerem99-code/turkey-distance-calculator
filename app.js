// ─── API ───
const CACHE={},PENDING={};
function ck(a,b){return a<b?a+"_"+b:b+"_"+a}
function dFB(a,b){if(a.id===b.id)return 0;return(RKM[a.id]&&RKM[a.id][b.id])?RKM[a.id][b.id]:0;}
function cFB(km,i1,i2){const s=(BSP[i1]&&BSP[i1][i2])?Math.min(BSP[i1][i2]+12,110):95;const h=Math.floor(km/s),m=Math.round((km/s%1)*60);return h>0?h+" sa "+(m<10?"0":"")+m+" dk":m+" dk";}
function bFB(km,i1,i2){const s=(BSP[i1]&&BSP[i1][i2])?BSP[i1][i2]:74;let r=km/s;r+=Math.floor(r/3)*.25;const h=Math.floor(r),m=Math.round((r-h)*60);const mm=m>=60?0:m,hh=m>=60?h+1:h;return hh>0?hh+" sa "+(mm<10?"0":"")+mm+" dk":mm+" dk";}
function getYHTTime(id1, id2) {
  const k1 = id1+"_"+id2, k2 = id2+"_"+id1;
  return YHT_TIMES[k1] || YHT_TIMES[k2] || null;
}
function getFlightTime(id1, id2) {
  const k1 = id1+"_"+id2, k2 = id2+"_"+id1;
  return FLIGHT_TIMES[k1] || FLIGHT_TIMES[k2] || null;
}
async function fetchRoute(c1,c2){ return null; }


function dist(a,b){const k=ck(a.id,b.id);return CACHE[k]?CACHE[k].km:dFB(a,b);}
function carT(km,i1,i2){const k=ck(i1,i2);return(CACHE[k]&&CACHE[k].car)?CACHE[k].car:cFB(km,i1,i2);}
function busT(km,i1,i2){const k=ck(i1,i2);return(CACHE[k]&&CACHE[k].bus)?CACHE[k].bus:bFB(km,i1,i2);}
function showAsync(c1,c2,isH,mode){
  showFast(c1,c2,isH,mode); updLineXY(c1,c2,mode==="lock"?"b":"gr");
}

// ─── State ───
let sc=null,sc2=null,lc=null,locked=false,hov=null;
let routeMode=false, routeStops=[];

function toggleRouteMode(){
  routeMode=!routeMode;
  const btn=document.getElementById('routebtn');
  const panel=document.getElementById('routepanel');
  if(routeMode){
    btn.classList.add('active');
    document.getElementById('routebtn-txt').textContent='Rota Modu Aktif';
    panel.classList.add('show');
    // Normal seçimi temizle
    resetAll();
    document.getElementById('lkbtn').disabled=true;
  } else {
    btn.classList.remove('active');
    document.getElementById('routebtn-txt').textContent='Rota Planlayıcı';
    panel.classList.remove('show');
    clearRoute();
  }
}

function addRouteStop(p){
  if(routeStops.find(s=>s.id===p.id)) return; // tekrar ekleme
  routeStops.push(p);
  renderRoute();
}

function removeRouteStop(idx){
  routeStops.splice(idx,1);
  renderRoute();
}

function clearRoute(){
  // SVG'deki rota çizgilerini temizle
  d3.selectAll('.route-line').remove();
  d3.selectAll('.route-dot').remove();
  routeStops=[];
  renderRoute();
}

function renderRoute(){
  const container=document.getElementById('route-stops');
  const hint=document.getElementById('route-hint');
  const totalDiv=document.getElementById('route-total');

  // SVG çizgilerini temizle ve yeniden çiz
  d3.selectAll('.route-line').remove();
  d3.selectAll('.route-dot').remove();

  container.innerHTML='';

  if(routeStops.length===0){
    hint.style.display='block';
    totalDiv.style.display='none';
    return;
  }
  hint.style.display='none';

  let totalKm=0;
  const svg=d3.select('#map-svg');

  routeStops.forEach((stop,i)=>{
    // Durak satırı
    const div=document.createElement('div');
    div.className='route-stop';
    div.innerHTML=`<div class="route-stop-num">${i+1}</div>
      <div class="route-stop-name">${stop.id} ${fn(stop)}</div>
      <button class="route-stop-del" onclick="removeRouteStop(${i})">✕</button>`;
    container.appendChild(div);

    // Durak noktası SVG
    const c=centroids[stop.id];
    if(c){
      svg.select('#line-g').append('circle')
        .attr('class','route-dot')
        .attr('cx',c[0]).attr('cy',c[1]).attr('r',5)
        .attr('fill','#7c3aed').attr('stroke','#fff').attr('stroke-width',1.5)
        .attr('pointer-events','none');
    }

    // Bacak bilgisi (bir sonraki durağa)
    if(i < routeStops.length-1){
      const next=routeStops[i+1];
      const km=distById(stop.id,next.id);
      totalKm+=km;
      const ct=carTById(km,stop.id,next.id);
      const bt=busTById(km,stop.id,next.id);

      // Bacak metni
      const leg=document.createElement('div');
      leg.className='route-leg';
      const fly=getFlightTime(stop.id,next.id);
      const yht=getYHTTime(stop.id,next.id);
      let extras='';
      if(fly)extras+=` · ✈️${fly}`;
      if(yht)extras+=` · 🚄${yht}`;
      leg.innerHTML=`<b>${km} km</b> · 🚗${ct} · 🚌${bt}${extras}`;
      container.appendChild(leg);

      // Çizgi SVG
      const c1=centroids[stop.id], c2=centroids[next.id];
      if(c1&&c2){
        svg.select('#line-g').append('line')
          .attr('class','route-line')
          .attr('x1',c1[0]).attr('y1',c1[1])
          .attr('x2',c2[0]).attr('y2',c2[1])
          .attr('stroke','#7c3aed').attr('stroke-width',2.5)
          .attr('stroke-dasharray','8 4')
          .attr('opacity',.85).attr('pointer-events','none')
          .style('animation','dash 1s linear infinite');
      }
    }
  });

  // Toplam
  if(routeStops.length>1){
    const totalCt=carTById(totalKm,routeStops[0].id,routeStops[routeStops.length-1].id);
    totalDiv.style.display='block';
    totalDiv.innerHTML=`<div class="route-total">
      <div class="route-total-lbl">📍 Toplam Rota (${routeStops.length} durak)</div>
      <div class="route-total-val">${totalKm.toLocaleString('tr-TR')} km</div>
      <div style="font-size:.62rem;color:#7c3aed;margin-top:2px">🚗 ${totalCt} (kesintisiz)</div>
    </div>`;
  } else {
    totalDiv.style.display='none';
  }
}

// Yardımcı — id ile dist/car/bus
function distById(id1,id2){
  if(id1===id2)return 0;
  const k=ck(id1,id2);
  return CACHE[k]?CACHE[k].km:((RKM[id1]&&RKM[id1][id2])?RKM[id1][id2]:0);
}
function carTById(km,id1,id2){
  const s=(BSP[id1]&&BSP[id1][id2])?Math.min(BSP[id1][id2]+12,110):95;
  const h=Math.floor(km/s),m=Math.round((km/s%1)*60);
  return h>0?h+' sa '+(m<10?'0':'')+m+' dk':m+' dk';
}
function busTById(km,id1,id2){
  const s=(BSP[id1]&&BSP[id1][id2])?BSP[id1][id2]:74;
  let r=km/s;r+=Math.floor(r/3)*.25;
  const h=Math.floor(r),m=Math.round((r-h)*60);
  const mm=m>=60?0:m,hh=m>=60?h+1:h;
  return hh>0?hh+' sa '+(mm<10?'0':'')+mm+' dk':mm+' dk';
}
let proj,path,centroids={};

// ─── D3 MAP ───
async function initMap(){
  const mapw=document.getElementById("mapw");
  const W=mapw.clientWidth,H=mapw.clientHeight;
  const svg=d3.select("#map-svg").attr("width",W).attr("height",H);
  svg.append("rect").attr("width",W).attr("height",H).attr("fill","#a8c8de");

  // Türkiye illeri GeoJSON — birden fazla kaynak dene
  const SOURCES=[
    "https://cdn.jsdelivr.net/gh/alpers/Turkey-Maps-GeoJSON@master/tr-cities.json",
    "https://raw.githubusercontent.com/alpers/Turkey-Maps-GeoJSON/master/tr-cities.json",
  ];

  let geo=null;
  for(const url of SOURCES){
    try{
      document.getElementById("ls").textContent="Yükleniyor: "+url.split("/").slice(-1)[0];
      const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
      if(!r.ok)continue;
      const raw=await r.json();
      if(raw.type==="Topology"){
        const key=Object.keys(raw.objects)[0];
        geo=topojson.feature(raw,raw.objects[key]);
      }else if(raw.type==="FeatureCollection"){
        geo=raw;
      }else if(raw.features){
        geo=raw;
      }else if(Array.isArray(raw)){
        // turkey-map-react format: array of {id, name, d, ...}
        geo={type:"FeatureCollection",features:raw.map(p=>({
          type:"Feature",
          _id: p.plateNumber||p.id,
          properties:{name:p.name||p.il_adi||p.ad},
          geometry:{type:"Polygon",coordinates:[[]]} // placeholder
        }))};
      }
      if(geo&&geo.features&&geo.features.length>10){
        console.log("✓ Loaded:",url,geo.features.length,"features");
        break;
      }
    }catch(e){console.warn("✗",url,e.message);}
  }

  if(!geo){
    document.getElementById("ls").textContent="⚠ İnternet bağlantısı gerekli";
    document.getElementById("inst").textContent="⚠ Harita için internet bağlantısı gerekli";
    document.getElementById("loader").classList.add("gone");
    buildList();
    return;
  }

  // D3 Mercator projeksiyonu — Türkiye'yi ekrana tam oturtur
  proj=d3.geoMercator().fitExtent([[20,20],[W-20,H-20]],geo);
  path=d3.geoPath().projection(proj);

  // Province paths
  const provG=svg.append("g").attr("id","prov-g");
  const lblG=svg.append("g").attr("id","lbl-g").attr("pointer-events","none");
  const lineG=svg.append("g").attr("id","line-g");

  // Mesafe çizgileri
  lineG.append("line").attr("id","dline").attr("class","dist-line blue").attr("opacity",0);
  lineG.append("line").attr("id","dline2").attr("class","dist-line green").attr("opacity",0);
  const lg=lineG.append("g").attr("id","lgrp").attr("opacity",0);
  lg.append("rect").attr("class","dist-lbl-bg").attr("x",-36).attr("y",-11).attr("width",72).attr("height",20).attr("rx",4);
  lg.append("text").attr("id","ltxt").attr("class","dist-lbl-txt").attr("x",0).attr("y",0);

  geo.features.forEach(f=>{
    const rawName=f.properties.name||f.properties.NAME||f.properties.il_adi||f.properties.NAME_1||f.properties.ad||"";
    const id=nameToId(rawName);
    if(id)f._id=id;
  });

  provG.selectAll(".pg")
    .data(geo.features)
    .enter().append("g")
    .attr("class","pg")
    .attr("id",d=>d._id?"pg"+d._id:"pg-unk")
    .each(function(d){
      d3.select(this).append("path")
        .attr("class","province")
        .attr("id",d._id?"pv"+d._id:null)
        .attr("d",path);
    })
    .on("click",function(ev,d){if(d._id)click(CITIES[d._id]);} )
    .on("mouseenter",function(ev,d){if(d._id)hover(CITIES[d._id],ev);})
    .on("mouseleave",leave);

  // Centroid hesapla
  geo.features.forEach(f=>{
    if(!f._id)return;
    const c=path.centroid(f);
    if(c&&!isNaN(c[0]))centroids[f._id]=c;
  });

  // Etiketler
  geo.features.forEach(f=>{
    if(!f._id)return;
    const c=centroids[f._id];if(!c)return;
    const city=CITIES[f._id];
    const short={"Afyonkarahisar":"Afyon","Kahramanmaraş":"K.Maraş","Şanlıurfa":"Ş.Urfa","Kırklareli":"Kırklareli"}[city.n]||city.n;
    const g=lblG.append("g").attr("class","pg").attr("id","pl"+f._id);
    g.append("text").attr("class","city-plate").attr("x",c[0]).attr("y",c[1]-4).attr("font-size","8").text(f._id);
    g.append("text").attr("class","city-label").attr("x",c[0]).attr("y",c[1]+5)
      .attr("font-size",String(Math.max(5,7.5-short.length*.18))).text(short);
    // İkonlar
    let iconX=c[0],iconY=c[1]+14;
    const icons=[];
    if(AIRPORTS.has(f._id))icons.push("✈");
    if(YHT.has(f._id))icons.push("⇌");
    if(icons.length){
      g.append("text").attr("x",iconX).attr("y",iconY)
        .attr("font-size","7").attr("text-anchor","middle").attr("dominant-baseline","central")
        .attr("pointer-events","none")
        .attr("paint-order","stroke fill").attr("stroke","#fff").attr("stroke-width","2.5px").attr("stroke-linejoin","round")
        .attr("fill","#333")
        .text(icons.join(" "));
    }
  });

  buildList();
  document.getElementById("inst").textContent="Şehre tıklayın";
  document.getElementById("loader").classList.add("gone");
}

function click(p){
  if(routeMode){ addRouteStop(p); return; }
  if(!p)return;
  if(locked&&lc){if(p.id===lc.id)return;if(sc2)setCls(sc2.id,null);sc2=p;setCls(p.id,"sel2");h2(p.id);showAsync(lc,p,false,"lock");updDists(lc);}
  else{
    if(!sc){sc=p;setCls(p.id,"sel");h1(p.id);clrRes();hideLine();document.getElementById("lkbtn").disabled=false;updDists(p);}
    else if(p.id===sc.id){setCls(sc.id,null);if(sc2)setCls(sc2.id,null);sc=null;sc2=null;clrRes();hideLine();clrDists();document.getElementById("lkbtn").disabled=true;}
    else if(!sc2){sc2=p;setCls(p.id,"sel2");h2(p.id);showAsync(sc,p,false,"free");updDists(sc);}
    else if(p.id===sc2.id){setCls(sc2.id,null);sc2=null;clrRes();hideLine();h1(sc.id);}
    else{setCls(sc.id,null);sc=sc2;setCls(sc.id,"sel");sc2=p;setCls(p.id,"sel2");h1(sc.id);h2(p.id);showAsync(sc,p,false,"free");updDists(sc);}
  }
  updInst();
}
function hover(p,ev){
  if(!p)return;hov=p;
  if(locked&&lc&&p.id!==lc.id){const km=dist(lc,p),ct=carT(km,lc.id,p.id),bt=busT(km,lc.id,p.id);showFast(lc,p,true,"lock");updLineXY(lc,p,"b");showTT(p,ev,lc,km,ct,bt);}
  else if(!locked&&sc&&p.id!==sc.id){const km=dist(sc,p),ct=carT(km,sc.id,p.id),bt=busT(km,sc.id,p.id);showFast(sc,p,true,"free");updLineXY(sc,p,"gr");showTT(p,ev,sc,km,ct,bt);}
  else showTT(p,ev,null,0,"","");
}
function leave(){hov=null;hideTT();if(locked&&lc){if(sc2){showFast(lc,sc2,false,"lock");updLineXY(lc,sc2,"b");}else{clrRes();hideLine();}};if(!locked&&sc&&sc2){showFast(sc,sc2,false,"free");updLineXY(sc,sc2,"gr");}else if(!locked){clrRes();hideLine();}}
function toggleLock(){
  if(!sc)return;
  if(locked){locked=false;const o=lc;lc=null;document.getElementById("lkbtn").classList.remove("on");document.getElementById("lki").textContent="🔓";document.getElementById("lkt").textContent="Şehri Kilitle";setCls(o.id,"sel");if(sc2){showFast(sc,sc2,false,"free");updLineXY(sc,sc2,"gr");}else{clrRes();hideLine();}document.getElementById("hst").textContent=fn(sc)+" seçili";}
  else{locked=true;lc=sc;if(sc2){setCls(sc2.id,null);sc2=null;}document.getElementById("lkbtn").classList.add("on");document.getElementById("lki").textContent="🔒";document.getElementById("lkt").textContent=fn(lc)+" Kilitli";setCls(lc.id,"lck");document.getElementById("hst").textContent="🔒 "+fn(lc)+" kilitli";clrRes();hideLine();updDists(lc);}
  updInst();
}
function setCls(id,cls){
  // province path
  d3.select("#pg"+id).attr("class",cls?"pg "+cls:"pg");
  d3.select("#pv"+id).attr("class",cls?"province "+cls:"province");
  // label
  d3.select("#pl"+id).attr("class",cls?"pg "+cls:"pg");
  // list
  const li=document.getElementById("li"+id);if(li)li.className=cls?"cli "+cls:"cli";
}
function h1(id){document.querySelectorAll(".cli").forEach(e=>e.className="cli");const e=document.getElementById("li"+id);if(e)e.className="cli sel";if(lc){const le=document.getElementById("li"+lc.id);if(le)le.className="cli lck";}}
function h2(id){document.querySelectorAll(".cli").forEach(e=>e.className="cli");if(locked&&lc){const le=document.getElementById("li"+lc.id);if(le)le.className="cli lck";}else if(sc){const se=document.getElementById("li"+sc.id);if(se)se.className="cli sel";}const e=document.getElementById("li"+id);if(e)e.className="cli sel2";}
function updDists(ref){Object.values(CITIES).forEach(p=>{const e=document.getElementById("ld"+p.id);if(!e)return;if(p.id===ref.id){e.textContent="";return;}e.textContent=dist(ref,p)+" km";});}
function clrDists(){Object.values(CITIES).forEach(p=>{const e=document.getElementById("ld"+p.id);if(e)e.textContent="";});}
function showFast(c1,c2,isH,mode){
  const km=dist(c1,c2),ct=carT(km,c1.id,c2.id),bt=busT(km,c1.id,c2.id);
  const card=document.getElementById("rcard");card.classList.add("active");
  const isL=mode==="lock",lbl=isH?"👁 Önizleme":(isL?"🔒 Kilitli Rota":"✅ Seçilen Rota");
  const cached=CACHE[ck(c1.id,c2.id)];
  const tag=cached?"<span style='font-size:.52rem;color:#15803d;background:#f0fdf4;padding:1px 5px;border-radius:3px;border:1px solid #bbf7d0;margin-left:5px'>✓ AI</span>":"<span style='font-size:.52rem;color:var(--muted);margin-left:4px'>~</span>";
  const t1=isL?`<div class="ctag g">🔒 ${c1.id} ${fn(c1)}</div>`:`<div class="ctag">${c1.id} ${fn(c1)}</div>`;
  const t2=`<div class="ctag ${isL?"":"gr"}">${c2.id} ${fn(c2)}</div>`;
  const bothAir=AIRPORTS.has(c1.id)&&AIRPORTS.has(c2.id);
  const fly=bothAir?getFlightTime(c1.id,c2.id):null;
  const flyRow=bothAir&&fly
    ? `<div class="bus-row" style="background:#eff6ff;border-color:#bfdbfe;margin-top:6px"><span>✈️</span><div><div class="bus-lbl" style="color:#1d4ed8">Uçuş Süresi (direkt)</div><div class="bus-val" style="color:#1d4ed8">${fly}</div></div></div>`
    : bothAir&&!fly
    ? `<div class="bus-row" style="background:#f8fafc;border-color:#e2e8f0;margin-top:6px"><span>✈️</span><div><div class="bus-lbl" style="color:var(--muted)">Direkt Uçuş Yok</div><div class="bus-val" style="color:var(--muted);font-size:.8rem">İstanbul veya Ankara aktarmalı</div></div></div>`
    : "";
  const yhtTime=getYHTTime(c1.id,c2.id);
  const bothYHT=YHT.has(c1.id)&&YHT.has(c2.id);
  const yhtRow=yhtTime
    ? `<div class="bus-row" style="background:#f0fdf4;border-color:#bbf7d0;margin-top:6px"><span>🚄</span><div><div class="bus-lbl" style="color:#15803d">YHT Süresi (direkt)</div><div class="bus-val" style="color:#15803d">${yhtTime}</div></div></div>`
    : bothYHT
    ? `<div class="bus-row" style="background:#f8fafc;border-color:#e2e8f0;margin-top:6px"><span>🚄</span><div><div class="bus-lbl" style="color:var(--muted)">YHT Aktarmalı</div><div class="bus-val" style="color:var(--muted);font-size:.8rem">Ankara üzerinden bağlantı</div></div></div>`
    : "";
  card.innerHTML=`<div class="rlbl">${lbl}${tag}</div><div class="rcit">${t1}<div class="rarr">→</div>${t2}</div><div class="mets"><div class="met"><div class="met-l">Karayolu</div><div class="met-v b">${km.toLocaleString("tr-TR")}<span class="met-u"> km</span></div></div><div class="met"><div class="met-l">🚗 Araçla</div><div class="met-v o">${ct}</div></div></div><div class="bus-row"><span>🚌</span><div><div class="bus-lbl">Otobüsle Ortalama Süre</div><div class="bus-val">${bt}</div></div></div>${flyRow}${yhtRow}`;
}
function clrRes(){document.getElementById("rcard").classList.remove("active");document.getElementById("rcard").innerHTML='<div class="rph"><div class="rph-icon">🗺</div><div class="rph-txt">İki şehre tıklayın.<br>Ya da kilitleyin ve ikinci şehri seçin.</div></div>';}
function updLineXY(c1,c2,col){
  const cc1=centroids[c1.id],cc2=centroids[c2.id];
  if(!cc1||!cc2)return;
  const isB=col==="b";
  d3.select(isB?"#dline":"#dline2").attr("x1",cc1[0]).attr("y1",cc1[1]).attr("x2",cc2[0]).attr("y2",cc2[1]).attr("opacity",isB?.9:.85);
  d3.select(isB?"#dline2":"#dline").attr("opacity",0);
  const mx=(cc1[0]+cc2[0])/2,my=(cc1[1]+cc2[1])/2;
  d3.select("#lgrp").attr("transform",`translate(${mx},${my})`).attr("opacity",1);
  d3.select("#ltxt").text(dist(c1,c2).toLocaleString("tr-TR")+" km").attr("fill",isB?"#1d4ed8":"#15803d");
}
function hideLine(){d3.select("#dline").attr("opacity",0);d3.select("#dline2").attr("opacity",0);d3.select("#lgrp").attr("opacity",0);}
function showTT(p,ev,ref,km,ct,bt){
  document.getElementById("ttc").textContent=p.id+" — "+fn(p);
  if(ref){const c=CACHE[ck(ref.id,p.id)];const s=c?"<span style='color:#15803d'>✓</span>":"~";document.getElementById("ttd").innerHTML=s+" <b>"+km.toLocaleString("tr-TR")+" km</b>";document.getElementById("ttt").innerHTML="🚗 Araç: <b>"+ct+"</b>";document.getElementById("ttb").innerHTML="🚌 Otobüs: <b>"+bt+"</b>";}
  else{document.getElementById("ttd").innerHTML="Tıklayarak seç";document.getElementById("ttt").innerHTML="";document.getElementById("ttb").innerHTML="";}
  posTT(ev);document.getElementById("tt").classList.add("vis");
}
function posTT(ev){const tt=document.getElementById("tt"),w=document.getElementById("mapw"),r=w.getBoundingClientRect();let x=ev.clientX-r.left+14,y=ev.clientY-r.top-12;if(x+200>r.width)x-=215;if(y+95>r.height)y-=100;tt.style.left=x+"px";tt.style.top=y+"px";}
function hideTT(){document.getElementById("tt").classList.remove("vis");}
document.getElementById("mapw").addEventListener("mousemove",ev=>{if(hov&&document.getElementById("tt").classList.contains("vis"))posTT(ev);});
function updInst(){const el=document.getElementById("inst");if(!sc&&!lc)el.textContent="Şehre tıklayın";else if(sc&&!sc2&&!locked)el.textContent=fn(sc)+" seçildi — İkinci şehre tıklayın veya kilitle";else if(sc&&sc2&&!locked)el.textContent=fn(sc)+" → "+fn(sc2)+" · Yeni tık ikinci şehri kaydırır";else if(locked){el.classList.add("h");setTimeout(()=>{el.textContent="🔒 "+fn(lc)+" kilitli — Başka şehirlere tıklayın";el.classList.remove("h");},200);}}
function resetAll(){[sc,sc2,lc].forEach(p=>{if(p)setCls(p.id,null);});sc=null;sc2=null;lc=null;locked=false;hov=null;const b=document.getElementById("lkbtn");b.classList.remove("on");b.disabled=true;document.getElementById("lki").textContent="🔓";document.getElementById("lkt").textContent="Şehri Kilitle";document.getElementById("hst").textContent="Bir şehir seçin";clrRes();hideLine();hideTT();clrDists();document.querySelectorAll(".cli").forEach(e=>e.className="cli");updInst();}
function cityIcons(id){let s="";if(AIRPORTS.has(id))s+='<span title="Havalimanı" style="font-size:.75rem">✈️</span>';if(YHT.has(id))s+='<span title="Hızlı Tren" style="font-size:.75rem">🚄</span>';return s;}
function buildList(){const el=document.getElementById("clist");Object.values(CITIES).sort((a,b)=>a.n.localeCompare(b.n,"tr")).forEach(p=>{const d=document.createElement("div");d.className="cli";d.id="li"+p.id;d.innerHTML=`<span>${p.id} — ${fn(p)} ${cityIcons(p.id)}</span><span class="cli-d" id="ld${p.id}"></span>`;d.addEventListener("click",()=>click(p));el.appendChild(d);});}
window.addEventListener("load",initMap);
