/* React (UMD) frontend; no npm or build step required. Data comes only from FastAPI. */
(function () {
'use strict';
var h=React.createElement;
var NAV=[['overview','layout-dashboard','ภาพรวมการผลิต'],['forecast','map-pinned','คาดการณ์ปี 2569/70'],['model','bar-chart-3','ผลการทดลองโมเดล'],['weather','cloud-rain','ข้อมูลฝน CHIRPS'],['quality','shield-check','คุณภาพข้อมูล']];
var TITLES={overview:'ภาพรวมผลผลิตข้าวนาปี',forecast:'คาดการณ์ผลผลิตข้าวนาปี 2569/70',model:'ผลการพัฒนาและทดสอบโมเดล',weather:'วิเคราะห์สภาพฝน CHIRPS',quality:'คุณภาพและข้อจำกัดของข้อมูล'};
var COLOR={green:'#2e8966',teal:'#50b394',blue:'#4f82be',orange:'#da9e58',gray:'#bbc9bd'};
function num(n,d){if(n===null||n===undefined||!isFinite(Number(n)))return '—';return Number(n).toLocaleString('th-TH',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function formatTonnes(n){if(n===null||n===undefined)return {value:'—',unit:'ตัน'};return Number(n)>=1000000?{value:num(Number(n)/1000000,2),unit:'ล้านตัน'}:{value:num(n,0),unit:'ตัน'};}
function tonnesText(n){var f=formatTonnes(n);return f.value+' '+f.unit;}
var MODEL_NAMES={BASE:'ใช้ค่าจริงของปีก่อนทำนาย (Persistence)',A0:'Random Forest (ไม่แปลง Log)',A1:'Random Forest + Log Target',A2:'Gradient Boosting',A3:'Gradient Boosting + Log Target'};
function fullModelName(code){return code+' — '+MODEL_NAMES[code]}
function icon(name,options){return window.RiceIcon(name,options)}
function pct(n){return num(n,1)+'%';}
function el(tag,props){var args=[tag,props];for(var i=2;i<arguments.length;i++)args.push(arguments[i]);return h.apply(null,args);}
function field(label,value,values,fn,emptyLabel){return el('div',{className:'field'},el('label',null,label),el('select',{className:'select',value:value,onChange:function(e){fn(e.target.value)}},(emptyLabel!==undefined?[el('option',{key:'all',value:''},emptyLabel)]:[]).concat(values.map(function(v){var val=typeof v==='string'?v:v.value;var lbl=typeof v==='string'?v:v.label;return el('option',{key:val,value:val},lbl)}))));}
function cardTitle(title,sub,right){return el('div',{className:'card-head'},el('div',null,el('h3',{className:'card-title'},title),sub?el('div',{className:'card-subtitle'},sub):null),right||null);}
function kpi(title,val,foot,iconName,warn){return el('div',{className:'card kpi'+(warn?' warning':'')},el('span',{className:'kpi-icon'},icon(iconName)),el('div',{className:'kpi-label'},title),el('div',{className:'kpi-value'},val),el('div',{className:'kpi-foot'},foot));}
function note(t,desc){return el('div',{className:'note'},el('div',{className:'note-head'},t),el('div',{className:'note-desc'},desc));}
function empty(t){return el('div',{className:'zero-note'},t||'ไม่มีข้อมูลในตัวกรองนี้');}
function ranks(data,labelKey,valueKey,maxRows,color,mode){if(!data||!data.length)return empty();var arr=data.slice(0,maxRows||8);var max=Math.max.apply(null,arr.map(function(r){return Number(r[valueKey]||0)}))||1;return el('div',null,arr.map(function(r,i){return el('div',{className:'rank',key:r[labelKey]+i},el('div',{className:'rank-name',title:r[labelKey]},r[labelKey]),el('div',{className:'rank-bar-container'},el('div',{className:'rank-bar',style:{width:100*(r[valueKey]||0)/max+'%',background:color||undefined}})),el('div',{className:'rank-number'},mode==='mm'?num(r[valueKey],0)+' มม.':tonnesText(r[valueKey])))}));}
function simpleTable(headers,records,rowFn,highlightFn){
 if(!records||!records.length)return empty();
 var header=el('thead',null,el('tr',null,headers.map(function(col){
  return el('th',{key:col.name,className:col.num?'numeric':''},col.label);
 })));
 var body=el('tbody',null,records.map(function(r,i){
  var cells=headers.map(function(col){
   return el('td',{key:col.name,className:col.num?'numeric':''},col.render?col.render(r):r[col.name]);
  });
  return el('tr',{key:i,className:(rowFn?'row-click ':'')+(highlightFn&&highlightFn(r)?'row-selected':''),onClick:rowFn?function(){rowFn(r)}:undefined},cells);
 }));
 return el('div',{className:'table-wrap'},el('table',{className:'table'},header,body));
}

function lineChart(data,series,opts){
 opts=opts||{}; if(!data||data.length===0)return empty('ยังไม่มีข้อมูลกราฟ');
 var W=710,H=270,left=57,right=20,top=17,bottom=42,plotW=W-left-right,plotH=H-top-bottom;
 var years=data.map(function(d){return Number(d[opts.xKey||'year'])});
 var ymin=opts.zeroMin?0:Infinity,ymax=-Infinity;
 data.forEach(function(r){series.forEach(function(s){var v=Number(r[s.key]);if(isFinite(v)){ymin=Math.min(ymin,v);ymax=Math.max(ymax,v)}})});
 if(!isFinite(ymin))return empty();if(opts.zeroMin)ymin=0;else{var gap=(ymax-ymin)*.14||1;ymin=Math.max(0,ymin-gap);ymax=ymax+gap}
 if(ymax<=ymin)ymax=ymin+1;
 var xpos=function(i){return left+(data.length===1?plotW/2:i*plotW/(data.length-1))};var ypos=function(v){return top+(ymax-v)/(ymax-ymin)*plotH};
 var children=[];
 for(var j=0;j<=4;j++){var v=ymin+(ymax-ymin)*j/4;var yy=ypos(v);children.push(el('line',{key:'g'+j,x1:left,y1:yy,x2:W-right,y2:yy,className:'chart-guide'}));children.push(el('text',{key:'y'+j,x:left-10,y:yy+3,className:'chart-label',textAnchor:'end'},opts.formatY?opts.formatY(v):(opts.compact?num(v/1000,1)+'k':num(v,opts.yDigits||0))))}
 var step=years.length>12?2:1;years.forEach(function(yr,i){if(i%step===0||i===years.length-1)children.push(el('text',{key:'x'+i,x:xpos(i),y:H-17,className:'chart-label',textAnchor:'middle'},String(yr)))});
 series.forEach(function(s,j){var pts=data.map(function(r,i){return Number(r[s.key])}).map(function(v,i){return isFinite(v)?[xpos(i),ypos(v),v,i]:null}).filter(Boolean);
 var d=pts.map(function(p,i){return (i===0?'M':'L')+p[0].toFixed(2)+' '+p[1].toFixed(2)}).join(' ');
 children.push(el('path',{key:'line'+j,d:d,className:'chart-line',stroke:s.color||COLOR.green}));
 pts.forEach(function(p){children.push(el('circle',{key:s.key+p[3],cx:p[0],cy:p[1],r:3.3,fill:s.color||COLOR.green,className:'chart-point'},el('title',null,years[p[3]]+' (พ.ศ. '+(years[p[3]]+543)+') • '+s.label+': '+num(p[2],opts.tipDigits===undefined?2:opts.tipDigits)+(opts.tooltipUnit?' '+opts.tooltipUnit:''))))});
 });
 return el('div',null,el('svg',{className:'chart-svg',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':opts.label||'Line chart'},children),el('div',{className:'chart-legend'},series.map(function(s){return el('span',{key:s.key},el('span',{className:'legend-dot',style:{background:s.color||COLOR.green}}),s.label)})));
}
function scatter(data){if(!data||!data.length)return empty();var W=600,H=300,margin=45,plotW=W-margin-15,plotH=H-margin-15;var max=Math.max.apply(null,data.map(function(r){return Math.max(Number(r.actual)||0,Number(r.predicted)||0)}))||1;var pos=function(v){return margin+Number(v)/max*plotW};var yy=function(v){return H-margin-Number(v)/max*plotH};return el('svg',{viewBox:'0 0 '+W+' '+H,className:'chart-svg',role:'img','aria-label':'Actual vs Predicted scatter'},[el('line',{key:'diag',x1:margin,y1:H-margin,x2:W-15,y2:15,stroke:'#c0ccc4',strokeDasharray:'7 5',strokeWidth:2})].concat(data.map(function(r,i){return el('circle',{key:i,cx:pos(r.actual),cy:yy(r.predicted),r:2.6,fill:'#338966',opacity:.33},el('title',null,r.province+' '+r.district+' '+r.year+'\nจริง '+num(r.actual,2)+' · ทำนาย '+num(r.predicted,2)))})).concat([el('text',{key:'xl',x:W/2,y:H-6,textAnchor:'middle',className:'chart-label'},'ค่าจริง (Actual)'),el('text',{key:'yl',x:15,y:19,className:'chart-label'},'ค่าทำนาย ↑') ]));}
function geomPaths(geo){
 if(!geo||!geo.features)return [];
 var fs=geo.features,coords=[];
 fs.forEach(function(f){var g=f.geometry;var polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;polys.forEach(function(poly){poly.forEach(function(ring){ring.forEach(function(pt){coords.push(pt)})})})});
 var lon=coords.map(function(v){return v[0]});var lat=coords.map(function(v){return v[1]});
 var lo=Math.min.apply(null,lon),hi=Math.max.apply(null,lon),la=Math.min.apply(null,lat),ha=Math.max.apply(null,lat);var W=540,H=440,pad=17;var sx=(W-2*pad)/(hi-lo),sy=(H-2*pad)/(ha-la),scale=Math.min(sx,sy);var px=pad+(W-2*pad-(hi-lo)*scale)/2;var py=pad+(H-2*pad-(ha-la)*scale)/2;
 function pt(p){return [(px+(p[0]-lo)*scale).toFixed(1),(py+(ha-p[1])*scale).toFixed(1)]}
 return fs.map(function(f){var g=f.geometry,polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;var d=[];polys.forEach(function(poly){poly.forEach(function(ring){if(!ring.length)return;d.push(ring.map(function(p,i){var xy=pt(p);return (i===0?'M':'L')+xy[0]+','+xy[1]}).join(' ')+' Z')})});return {key:f.properties.district_key,province:f.properties.province,district:f.properties.district,path:d.join(' ')}});
}
function mapComponent(paths,values,selected,fn){if(!paths||!paths.length)return empty('กำลังโหลดแผนที่…');var dict={};(values||[]).forEach(function(r){dict[r.district_key]=r});var max=Math.max.apply(null,(values||[]).map(function(r){return Number(r.production_tonnes)||0}))||1;function color(v){if(v===null||v===undefined)return '#e2e9e4';var t=Math.sqrt(Math.max(0,Number(v))/max);return t<.20?'#c5e6d0':t<.4?'#8fcdab':t<.60?'#58ad81':t<.8?'#308c64':'#1d6149'}var shapes=paths.map(function(f){var d=dict[f.key];var v=d?d.production_tonnes:null;return el('path',{key:f.key,d:f.path,fill:color(v),className:'map-shape'+(selected===f.key?' is-active':''),onClick:function(){fn(f.key)}},el('title',null,f.province+' / '+f.district+'\n'+(v===null||v===undefined?'ไม่มีค่าพยากรณ์':num(v,0)+' ตัน')))});return el('div',null,el('svg',{viewBox:'0 0 540 440',className:'map-svg',role:'img','aria-label':'แผนที่อำเภอภาคตะวันออกเฉียงเหนือ',preserveAspectRatio:'xMidYMid meet'},shapes),el('div',{className:'map-legend'},[['#c5e6d0','ต่ำ'],['#58ad81','ปานกลาง'],['#1d6149','สูง'],['#e2e9e4','ขาดข้อมูล']].map(function(t){return el('span',{key:t[1]},el('span',{className:'legend-swatch',style:{background:t[0]}}),t[1])})),el('div',{className:'caption'},'คลิกแผนที่เพื่อดูผลรายอำเภอ • สีเทาหมายถึงขาดข้อมูลหรืออยู่นอกตัวกรอง • สีอ้างอิง Production ไม่ใช่ Yield'));
}
function route(path,params){var query=params?Object.keys(params).filter(function(k){return params[k]!==null&&params[k]!==undefined&&params[k]!==''}).map(function(k){return encodeURIComponent(k)+'='+encodeURIComponent(params[k])}).join('&'):'';return '/api/'+path+(query?'?'+query:'')}
async function api(path,params){var res=await fetch(route(path,params));if(!res.ok)throw Error('API '+res.status+': '+(await res.text()).slice(0,150));return await res.json()}

class Dashboard extends React.Component {
 constructor(props){super(props);this.state={page:'overview',year:2025,province:'',target:'Production',variant:'A0',trendMetric:'yield',trendExpanded:false,search:'',selectedKey:'',selectedDetail:null,inference:null,loading:true,error:'',filters:{provinces:[],districts:[]},meta:null,geo:[],overview:null,trend:[],provinceRanking:[],forecastSummary:null,forecastProvinces:[],forecastDistricts:[],modelSummary:[],modelYearly:[],modelPredictions:[],weatherYearly:[],quality:null};this.req=0;this.geoPaths=[];this.selectPage=this.selectPage.bind(this)}
 componentDidMount(){var self=this;Promise.all([api('filters'),api('meta'),fetch('/assets/districts_simplified.geojson').then(function(r){return r.json()})]).then(function(res){self.geoPaths=geomPaths(res[2]);self.setState({filters:res[0],meta:res[1],geo:res[2].features||[]},function(){self.refresh()})}).catch(function(e){self.setState({error:String(e),loading:false})})}
 selectPage(pg){this.setState({page:pg,error:''},this.refresh)}
 refresh(){var s=this.state,req=++this.req,self=this;this.setState({loading:true,error:''});var q={province:s.province||null};Promise.all([
 api('overview',{year:s.year,province:s.province}),api('trend',q),api('province-ranking',{year:s.year}),api('forecast/summary',q),api('forecast/provinces'),api('forecast/districts',{province:s.province,limit:400}),api('model/summary',{target:s.target,province:s.province}),api('model/yearly',{target:s.target,province:s.province}),api('model/predictions',{target:s.target,variant:s.variant,province:s.province,limit:2500}),api('weather/yearly',q),api('quality/summary',q)
 ]).then(function(a){if(req!==self.req)return;self.setState({overview:a[0],trend:a[1],provinceRanking:a[2],forecastSummary:a[3],forecastProvinces:a[4],forecastDistricts:a[5],modelSummary:a[6],modelYearly:a[7],modelPredictions:a[8],weatherYearly:a[9],quality:a[10],loading:false})}).catch(function(e){if(req===self.req)self.setState({error:String(e),loading:false})})}
 changeProvince(value){this.setState({province:value,selectedKey:'',selectedDetail:null,inference:null},this.refresh)}
 chooseDistrict(key){var self=this;this.setState({selectedKey:key,inference:null,selectedDetail:null});api('forecast/district',{district_key:key}).then(function(r){self.setState({selectedDetail:r})}).catch(function(e){self.setState({error:String(e)})})}
 verify(){var self=this,key=this.state.selectedKey;if(!key)return;fetch('/api/inference/2026/'+encodeURIComponent(key),{method:'POST'}).then(function(r){if(!r.ok)throw Error('ไม่สามารถคำนวณใหม่ได้: '+r.status);return r.json()}).then(function(r){self.setState({inference:r})}).catch(function(e){self.setState({error:String(e)})})}
 filters(){var s=this.state;return el('div',{className:'filters'},field('จังหวัด',s.province,s.filters.provinces,this.changeProvince.bind(this),'ทุกจังหวัด'),(s.page==='overview'||s.page==='quality')?field('ปีเพาะปลูก',String(s.year),Array.from({length:14},function(_,i){return {value:String(2025-i),label:(2025-i)+' / '+(2025-i+543)}}),function(v){this.setState({year:Number(v)},this.refresh)}.bind(this)):null,(s.page==='model'?field('ค่าที่ต้องการประเมิน',s.target,[{value:'Production',label:'ปริมาณผลผลิต (ตัน)'},{value:'Yield',label:'ผลผลิตเฉลี่ยต่อไร่ (กก./ไร่)'}],function(v){this.setState({target:v},this.refresh)}.bind(this)):null),(s.page==='model'?field('เลือกวิธีพยากรณ์เพื่อดูผล',s.variant,Object.keys(MODEL_NAMES).map(function(k){return {value:k,label:fullModelName(k)}}),function(v){this.setState({variant:v},this.refresh)}.bind(this)):null));}
 overview(){
  var s=this.state,o=s.overview,tr=s.trend,ranking=s.provinceRanking;
  var kpis=el('div',{className:'grid grid4'},
   kpi('ผลผลิตจริง ปี '+(s.year+543),formatTonnes(o.production_tonnes).value,formatTonnes(o.production_tonnes).unit+' · จากข้อมูลระดับอำเภอ','wheat'),
   kpi('ผลผลิตเฉลี่ย',num(o.weighted_yield_kg_per_rai,1),'กก./ไร่ · ถ่วงน้ำหนักด้วยพื้นที่เก็บเกี่ยว','trending-up'),
   kpi('จำนวนอำเภอในข้อมูล',num(o.n_districts),'รายการอำเภอที่รายงานในปีนี้','map-pin'),
   kpi('รายการที่ต้องตรวจสอบ',num(o.flagged_rows),'รายการที่ควรตรวจสอบ · ยังไม่ได้ยืนยันว่าผิด','circle-alert',o.flagged_rows>0));
  var isYield=s.trendMetric==='yield';
  var maximum=tr.length?Math.max.apply(null,tr.map(function(r){return Number(r.production_tonnes)||0})):0;
  var unitScale=maximum>=1000000?1000000:1;
  var productionUnit=unitScale===1000000?'ล้านตัน':'ตัน';
  var trendPoints=tr.map(function(r){return {year:Number(r.year),value:isYield?r.weighted_yield:Number(r.production_tonnes)/unitScale}});
  var trendSeries=[{key:'value',label:isYield?'ผลผลิตเฉลี่ยต่อไร่ (กก./ไร่)':'ผลผลิตรวม ('+productionUnit+')',color:COLOR.green}];
  var controls=el('div',{className:'chart-switch',role:'group','aria-label':'เลือกประเภทข้อมูลในกราฟ'},
   el('button',{type:'button',className:'chart-switch-button'+(!isYield?' active':''),'aria-pressed':!isYield,onClick:function(){this.setState({trendMetric:'production'})}.bind(this)},'ผลผลิตรวม'),
   el('button',{type:'button',className:'chart-switch-button'+(isYield?' active':''),'aria-pressed':isYield,onClick:function(){this.setState({trendMetric:'yield'})}.bind(this)},'ผลผลิตเฉลี่ยต่อไร่'));
  var detailRows=tr.map(function(r){return {year:r.year,season:(r.year+543)+'/'+String(r.year+544).slice(-2),yield:r.weighted_yield,production:r.production_tonnes,n:r.n_districts}});
  var trendCard=el('section',{className:'card'},
   cardTitle('แนวโน้มการผลิตข้าวนาปี','ปีเริ่มฤดูเพาะปลูก 2012–2025 · '+(s.province?'จังหวัด'+s.province:'20 จังหวัดในภาคตะวันออกเฉียงเหนือ'),controls),
   el('div',{className:'chart-current-label'},isYield?'ผลผลิตเฉลี่ยต่อพื้นที่เก็บเกี่ยว (กก./ไร่)':'ปริมาณผลผลิตรวม ('+productionUnit+')'),
   lineChart(trendPoints,trendSeries,{label:'แนวโน้ม'+(isYield?'ผลผลิตต่อไร่':'ผลผลิตรวม')+'ตามปี',zeroMin:!isYield,
     yDigits:isYield?1:(unitScale===1000000?2:0),tipDigits:isYield?1:(unitScale===1000000?2:0),tooltipUnit:isYield?'กก./ไร่':productionUnit}),
   el('div',{className:'caption'},'ชี้จุดบนกราฟเพื่อดูค่าของแต่ละปี • ผลผลิตเฉลี่ยต่อไร่ = ผลผลิตรวม (กก.) ÷ พื้นที่เก็บเกี่ยวรวม (ไร่) ไม่ใช่ค่าเฉลี่ย Yield รายอำเภอ'),
   el('button',{type:'button',className:'button outline small-button show-trend-table','aria-expanded':s.trendExpanded,onClick:function(){this.setState({trendExpanded:!this.state.trendExpanded})}.bind(this)},
     el('span',{className:'inline-action'},icon(s.trendExpanded?'chevron-up':'chevron-down',{size:15}),s.trendExpanded?'ซ่อนตารางข้อมูลรายปี':'ดูตัวเลขรายปีทั้งหมด (2012–2025)')),
   s.trendExpanded?el('div',{className:'trend-detail-table'},simpleTable([
    {name:'season',label:'ฤดูเพาะปลูก'},
    {name:'production',label:'ผลผลิตรวม (ตัน)',num:true,render:function(r){return num(r.production,0)}},
    {name:'yield',label:'ผลผลิตเฉลี่ย (กก./ไร่)',num:true,render:function(r){return num(r.yield,1)}},
    {name:'n',label:'อำเภอที่มีข้อมูล',num:true}
   ],detailRows),el('div',{className:'caption'},'บางปีมีข้อมูลอำเภอไม่ครบ 322 แห่ง และค่า Yield คำนวณแบบถ่วงน้ำหนักด้วยพื้นที่เก็บเกี่ยว')):null);
  var rankCard=el('section',{className:'card'},cardTitle('10 จังหวัดที่ผลิตมากที่สุด','ผลผลิตจริง ปี '+s.year),
   ranks(s.province?ranking.filter(function(r){return r.province===s.province}):ranking,'province','production_tonnes',10),
   el('div',{className:'caption'},'อันดับแสดงผลผลิตรวม ไม่ใช่ Yield ต่อไร่'));
  var infoCard=el('section',{className:'card'},cardTitle('ภาพรวมการสำรวจข้อมูล','งานวิจัยครอบคลุม 14 ฤดู · 20 จังหวัด'),
   el('div',{className:'note-grid',style:{gridTemplateColumns:'1fr 1fr'}},
    note('2012–2025','ข้อมูลข้าวนาปี 14 ฤดูเพาะปลูก'),note('322 อำเภอ','ทะเบียนอำเภอที่เคยปรากฏในข้อมูล'),
    note('4,461 รายการ','ข้อมูลจริงระดับอำเภอ–ปี'),note('CHIRPS','ข้อมูลฝนพฤษภาคม–สิงหาคม')),
   el('div',{className:'footnote'},'ผลรวมปีหนึ่ง ๆ อาจมีจำนวนอำเภอไม่ครบ 322 เพราะข้อมูลต้นทางขาดบางฤดู'));
  var forecastCard=el('section',{className:'card'},
   cardTitle('พร้อมสำหรับ Forecast 2026','A0 · Random Forest (ไม่แปลง Log Target)'),
   el('div',{className:'big-total'},tonnesText(s.meta.forecast_total_tonnes)),
   el('p',{className:'caption'},'ยอดผลผลิตคาดการณ์สำหรับ 316/322 อำเภอที่มีข้อมูลปี 2025'),
   el('div',{className:'progress'},el('div',{className:'progress-bar',style:{width:'98.14%'}})),
   el('p',{className:'caption'},'มีค่าพยากรณ์ 316 จาก 322 อำเภอที่เคยพบในชุดข้อมูล · ฤดู 2569/70'),
   el('button',{className:'button',onClick:function(){this.selectPage('forecast')}.bind(this)},el('span',{className:'inline-action'},'ดูผลคาดการณ์',icon('arrow-right',{size:15}))));
  return el('div',null,kpis,
   el('div',{className:'grid grid65 section-margin'},trendCard,rankCard),
   el('div',{className:'grid grid2 section-margin'},infoCard,forecastCard));
 }

 forecast(){
  var self=this,s=this.state,f=s.forecastSummary,provinces=s.forecastProvinces;var ftonnes=formatTonnes(f.covered_production_tonnes);var scope=s.province?'ในจังหวัด'+s.province:'ในภาคตะวันออกเฉียงเหนือ';
  var filtered=s.forecastDistricts.filter(function(r){return !s.search||(r.province+' '+r.district).toLowerCase().indexOf(s.search.toLowerCase())>=0});
  var alert=el('div',{className:'soft-alert'},'คำพยากรณ์รุ่น A0 นี้ออกวันที่ 25 พ.ย. 2026 จากข้อมูลย้อนหลังที่อัปเดตถึง 30 ต.ค. 2026 ไม่ใช่การพยากรณ์ที่เผยแพร่ ณ 1 ต.ค. และยังไม่มีผลผลิตจริงปี 2026 สำหรับตรวจสอบ');
  var kpis=el('div',{className:'grid grid4 section-margin'},
   kpi('ปริมาณข้าวที่คาดว่าจะผลิตได้',ftonnes.value,ftonnes.unit+' · รวมเฉพาะ '+num(f.available_count)+' อำเภอที่พยากรณ์ได้','wheat'),
   kpi('จำนวนอำเภอที่พยากรณ์ได้',num(f.available_count)+' / '+num(f.registry_count),s.province?'อำเภอในจังหวัดที่เลือก':'อำเภอในพื้นที่ศึกษาทั้งหมด','map'),
   kpi('สัดส่วนอำเภอที่มีคำพยากรณ์',pct(f.coverage_pct),num(f.available_count)+' จาก '+num(f.registry_count)+' อำเภอ'+(s.province?'ในจังหวัดนี้':'ในพื้นที่ศึกษา'),'check-circle-2'),
   kpi('อำเภอที่ยังพยากรณ์ไม่ได้',num(f.missing_count),f.missing_count?'ไม่มีข้อมูลปี 2568 · ไม่แทนด้วยศูนย์':'มีข้อมูลครบทุกอำเภอในพื้นที่ที่เลือก','circle-alert',f.missing_count>0));
  var sel=s.selectedDetail;
  var detail=sel?el('div',{className:'selection-box'},
   el('div',{className:'selection-title'},sel.province+' · '+sel.district),
   el('div',{className:'selection-grid'},
    el('div',null,el('span',null,'ผลผลิตที่คาดการณ์'),el('strong',null,sel.production_tonnes===null?'ไม่มีข้อมูล':num(sel.production_tonnes,0)+' ตัน')),
    el('div',null,el('span',null,'ผลผลิตเฉลี่ยต่อไร่ที่คาดการณ์'),el('strong',null,sel.yield_kg_per_rai===null?'ไม่มีข้อมูล':num(sel.yield_kg_per_rai,1)+' กก./ไร่')),
    el('div',null,el('span',null,'ผลผลิตปี 2568'),el('strong',null,num(sel.production_lag_1_tonnes,0)+' ตัน')),
    el('div',null,el('span',null,'สถานะ'),el('strong',null,sel.status==='forecast_available'?'พร้อมพยากรณ์':'ขาดข้อมูลปี 2568'))),
   el('div',{style:{marginTop:12}},
    el('button',{className:'button small-button',disabled:sel.status!=='forecast_available',onClick:this.verify.bind(this)},'ตรวจโมเดล A0 จากไฟล์ที่บันทึก'),
    s.inference?el('span',{className:'inline-pill',style:{marginLeft:9}},s.inference.matches_saved_csv?'ผลตรงกับโมเดลที่บันทึกไว้':'พบความต่าง โปรดตรวจสอบ'):null)):
   el('div',{className:'table-hint'},'เลือกพื้นที่บนแผนที่ หรือเลือกแถวในตารางเพื่อดูรายละเอียด');
  var mapCard=el('section',{className:'card'},
   cardTitle('แผนที่ผลคาดการณ์รายอำเภอ','เลือกอำเภอบนแผนที่เพื่อดูผลคาดการณ์ปี 2569/70',el('span',{className:'inline-pill'},'322 อำเภอ')),
   mapComponent(this.geoPaths,s.forecastDistricts,s.selectedKey,this.chooseDistrict.bind(this)),detail);
  var rankCard=el('section',{className:'card'},
   cardTitle(s.province?'ผลผลิตที่คาดการณ์ของจังหวัด'+s.province:'จังหวัดที่มีผลผลิตคาดการณ์สูง','รวมเฉพาะอำเภอที่พยากรณ์ได้'),
   ranks(provinces.filter(function(r){return !s.province||r.province===s.province}),'province','covered_production_tonnes',12),
   el('div',{className:'soft-alert section-margin'},'ยอดรวมจังหวัดคำนวณจากอำเภอที่มีค่าพยากรณ์เท่านั้น หากบางอำเภอขาดข้อมูล ยอดนี้จะยังไม่ใช่ยอดรวมทั้งจังหวัด'));
  var headers=[
   {name:'province',label:'จังหวัด'}, {name:'district',label:'อำเภอ'},
   {name:'production_tonnes',label:'ผลผลิต (ตัน)',num:true,render:function(r){return num(r.production_tonnes,0)}},
   {name:'yield_kg_per_rai',label:'ผลผลิตต่อไร่ (กก./ไร่)',num:true,render:function(r){return num(r.yield_kg_per_rai,1)}},
   {name:'status',label:'สถานะ',render:function(r){return el('span',{className:r.status==='forecast_available'?'status-available':'status-missing'},r.status==='forecast_available'?'มีค่าพยากรณ์':'ไม่มีข้อมูลปี 2568')}}
  ];
  var search=el('div',{className:'filters'},el('div',{className:'field'},
   el('label',null,'ค้นหาจังหวัดหรืออำเภอ'),
   el('input',{className:'search-input',placeholder:'พิมพ์ชื่ออำเภอ...',value:s.search,onChange:function(e){self.setState({search:e.target.value})}})));
  var table=el('section',{className:'card section-margin'},
   cardTitle('ตารางผลคาดการณ์รายอำเภอ','สามารถค้นหาและเลือกอำเภอได้',el('a',{className:'button outline small-button',href:'/api/export/forecast2026.csv'},el('span',{className:'inline-action'},icon('download',{size:15}),'ดาวน์โหลด CSV'))),
   search,simpleTable(headers,filtered,this.chooseDistrict.bind(this)),
   el('div',{className:'table-hint'},'แสดง '+filtered.length+' รายการ · ข้อมูลขาดไม่ถูกแทนเป็น 0'));
  return el('div',null,alert,kpis,el('div',{className:'coverage-explain'},icon('info',{size:17}),el('span',null,'สัดส่วนอำเภอที่มีคำพยากรณ์ = จำนวนอำเภอที่พยากรณ์ได้ ÷ จำนวนอำเภอทั้งหมดที่เคยอยู่ในข้อมูล'+(s.province?'ของจังหวัด'+s.province:'ของภาคตะวันออกเฉียงเหนือ')+' ('+num(f.available_count)+' ÷ '+num(f.registry_count)+') · เป็นสัดส่วนจำนวนอำเภอ ไม่ใช่ความแม่นยำของโมเดลหรือสัดส่วนพื้นที่ปลูก')),
   el('div',{className:'grid grid65 section-margin'},mapCard,rankCard),table);
 }

 model(){
  var self=this,s=this.state,unit=s.target==='Production'?'ตัน/อำเภอ':'กก./ไร่';
  var sum=s.modelSummary.slice().sort(function(a,b){return ['BASE','A0','A1','A2','A3'].indexOf(a.variant)-['BASE','A0','A1','A2','A3'].indexOf(b.variant)}), selected=sum.find(function(r){return r.variant===s.variant})||{};
  var baseline=sum.find(function(r){return r.variant==='BASE'})||{};
  var years=[2018,2019,2020,2021,2022,2023];
  var comparisonVariant=s.variant==='BASE'?'A0':s.variant;
  var yearly=years.map(function(y){
     var a=s.modelYearly.find(function(r){return r.year===y&&r.variant==='BASE'});
     var b=s.modelYearly.find(function(r){return r.year===y&&r.variant===comparisonVariant});
     return {year:y,base:a?a.MAE:null,choice:b?b.MAE:null};
  });
  var titleFull=fullModelName(s.variant),scope=s.province?'จังหวัด'+s.province:'ทุกจังหวัดในพื้นที่ศึกษา';
  var mainSeries=[{key:'base',label:'Baseline — ใช้ค่าปีก่อน',color:COLOR.orange},
      {key:'choice',label:fullModelName(comparisonVariant),color:COLOR.green}];
  var selectedRows=s.modelPredictions.length;
  var improvement=baseline.MAE&&selected.MAE!==undefined?100*(baseline.MAE-selected.MAE)/baseline.MAE:null;
  var improvementText=s.variant==='BASE'?'Baseline คือจุดอ้างอิงสำหรับเปรียบเทียบกับโมเดลอื่น':
       (improvement===null?'กำลังคำนวณเทียบ Baseline':
       (improvement>=0?'MAE ลดลง '+num(improvement,2)+'% เมื่อเทียบกับวิธีใช้ค่าปีก่อน':'MAE สูงกว่าวิธีใช้ค่าปีก่อน '+num(-improvement,2)+'%'));
  var featureRows=[
   {feature:'จังหวัด (province)',meaning:'พื้นที่ตั้งของอำเภอ',window:'ข้อมูลระบุตำแหน่ง',type:'กลุ่ม (Categorical)'},
   {feature:'อำเภอ (district)',meaning:'ชื่ออำเภอที่ต้องการพยากรณ์',window:'ข้อมูลระบุตำแหน่ง',type:'กลุ่ม (Categorical)'},
   {feature:'yield_lag_1',meaning:'ผลผลิตเฉลี่ยต่อไร่ของอำเภอในฤดูก่อน',window:'ปีก่อนหน้า (t−1)',type:'กก./ไร่'},
   {feature:'production_lag_1_tonnes',meaning:'ปริมาณผลผลิตข้าวจริงของอำเภอในฤดูก่อน',window:'ปีก่อนหน้า (t−1)',type:'ตัน'},
   {feature:'planted_lag_1_rai',meaning:'พื้นที่เพาะปลูกข้าวของอำเภอในฤดูก่อน',window:'ปีก่อนหน้า (t−1)',type:'ไร่'},
   {feature:'yield_mean_prev3_kg_per_rai',meaning:'ค่าเฉลี่ยผลผลิตต่อไร่จากข้อมูลย้อนหลังไม่เกิน 3 ฤดู',window:'t−1 ถึง t−3',type:'กก./ไร่'},
   {feature:'production_mean_prev3_tonnes',meaning:'ค่าเฉลี่ยปริมาณผลผลิตจริงย้อนหลังไม่เกิน 3 ฤดู',window:'t−1 ถึง t−3',type:'ตัน'}
  ];
  return el('div',null,
   el('div',{className:'soft-alert under'},'คำพยากรณ์ฤดู 2569/70 ใช้ A0 — Random Forest (ไม่แปลง Log) เท่านั้น ตัวเลือกบนหน้านี้เปลี่ยนผลประเมินย้อนหลัง ไม่ได้เปลี่ยน Forecast 2026'),
   el('section',{className:'selection-summary section-margin'},el('div',null,el('div',{className:'selection-eyebrow'},'กำลังดูผลการประเมิน'),el('strong',{className:'selection-model-name'},titleFull),el('div',{className:'selection-model-foot'},(s.target==='Production'?'ปริมาณผลผลิตข้าว':'ผลผลิตเฉลี่ยต่อไร่')+' · '+scope+' · ปี 2018–2023 · '+num(selected.n||0)+' ตัวอย่าง')),el('span',{className:'model-tag'},s.variant==='A0'?'โมเดลที่เลือกใช้งาน':s.variant==='BASE'?'วิธีอ้างอิง':'โมเดลทดลองเปรียบเทียบ')),
   el('div',{className:'grid grid4 section-margin'},
    kpi('MAE',num(selected.MAE,2),unit+' · ยิ่งต่ำยิ่งดี','trending-down'),
    kpi('RMSE',num(selected.RMSE,2),unit+' · ยิ่งต่ำยิ่งดี','activity'),
    kpi('R²',num(selected.R2,4),'อาจติดลบได้ · ไม่ใช่เปอร์เซ็นต์ความแม่นยำ','trending-up'),
    kpi('Bias',num(selected.Bias,2),unit+' · บวก = สูงกว่าจริง, ลบ = ต่ำกว่าจริง','scale')),
   el('section',{className:'baseline-comparison section-margin'},
    el('span',{className:'baseline-comparison-heading'},icon('git-compare',{size:17}), ' เทียบกับวิธีพื้นฐาน (Baseline)'),
    el('strong',{className:'baseline-comparison-result'},improvementText),
    el('div',{className:'baseline-explain'},'Baseline (Persistence) ใช้ค่าผลผลิตจริงของอำเภอเดียวกันในปีก่อนหน้าเป็นคำพยากรณ์ปีถัดไป โดยทดสอบบนอำเภอ–ปีเดียวกับ A0–A3 ไม่ได้ใช้ค่าเฉลี่ยทั้งภาค')),
   el('div',{className:'grid grid65 section-margin'},
    el('section',{className:'card'},cardTitle('ความคลาดเคลื่อน (MAE) รายปี','ปี 2018–2023 · เทียบ Baseline กับ '+fullModelName(comparisonVariant)+' · หน่วย '+unit),
        lineChart(yearly,mainSeries,{compact:s.target==='Production',label:'MAE รายปีเทียบ Baseline',tipDigits:2,tooltipUnit:unit})),
    el('section',{className:'card'},cardTitle('ผลประเมิน Baseline และทุกโมเดล','คลิกแถวเพื่อดูคะแนนและกราฟของวิธีนั้น'),
     simpleTable([
      {name:'variant',label:'วิธีพยากรณ์ / โมเดล',render:function(r){return el('span',{className:r.variant===s.variant?'metric-highlight':'model-cell-name'},fullModelName(r.variant))}},
      {name:'MAE',label:'MAE',num:true,render:function(r){return num(r.MAE,2)}},
      {name:'RMSE',label:'RMSE',num:true,render:function(r){return num(r.RMSE,2)}},
      {name:'R2',label:'R²',num:true,render:function(r){return num(r.R2,3)}},
      {name:'Bias',label:'Bias',num:true,render:function(r){return num(r.Bias,2)}}
     ],sum,function(r){self.setState({variant:r.variant},self.refresh)},function(r){return r.variant===s.variant}),
     el('div',{className:'table-hint'},'ทุกวิธีใช้รายการประเมินชุดเดียวกัน ('+(s.target==='Production'?'Production':'Yield')+') · เมื่อเลือกจังหวัด ระบบคำนวณคะแนนใหม่เฉพาะจังหวัดนั้น'))),
   el('div',{className:'grid grid65 section-margin'},
    el('section',{className:'card'},cardTitle('ค่าจริงเทียบกับค่าพยากรณ์',titleFull+' · '+scope+' · '+num(selectedRows)+' ตัวอย่าง'),scatter(s.modelPredictions),el('div',{className:'caption'},'เส้นประแสดงค่าพยากรณ์เท่าค่าจริง · จุดยิ่งอยู่ใกล้เส้น ยิ่งผิดพลาดน้อย')),
    el('section',{className:'card'},cardTitle('เหตุผลที่เลือก A0','สรุปจากการทดสอบย้อนหลังปี 2018–2023'),
     el('div',{className:'note-grid',style:{gridTemplateColumns:'1fr'}},
      note('Production','A2 ลด MAE จาก A0 ได้เพียงประมาณ 0.19% สำหรับผลรวมทุกจังหวัด และไม่ได้ชนะทุกปี'),
      note('Yield','A0 มี MAE และ RMSE ต่ำที่สุดในกลุ่ม A0–A3 จากผลรวมทุกจังหวัด'),
      note('Log Target','A1/A3 มี Bias ของ Production ติดลบมาก ไม่เหมาะเป็นตัวเลือกหลักในรอบนี้')),
     el('div',{style:{marginTop:14}},el('a',{className:'button outline small-button',href:'/api/export/model-metrics-with-baseline.csv'},el('span',{className:'inline-action'},icon('download',{size:15}),'ดาวน์โหลดคะแนน Baseline และ A0–A3'))))),
   el('section',{className:'card section-margin'},
    cardTitle('โมเดล A0 ใช้ข้อมูลอะไรในการพยากรณ์?','Model A ใช้ข้อมูลข้าวในอดีต 7 ตัวแปร (รวมข้อมูลจังหวัดและอำเภอ) · ไม่มีข้อมูลฝน CHIRPS ในการฝึก A0'),
    el('div',{className:'feature-intro'},
     'ตัวอย่าง: หากทำนายผลผลิตปี 2026 ระบบใช้ข้อมูลข้าวของอำเภอเดียวกันจากปี 2025 และค่าเฉลี่ยย้อนหลังในช่วงปี 2023–2025 ไม่ใช้ผลผลิตจริงของปี 2026 เป็นตัวแปร'),
    simpleTable([
     {name:'feature',label:'ชื่อ Feature'},
     {name:'meaning',label:'ความหมาย'},
     {name:'window',label:'ช่วงเวลา'},
     {name:'type',label:'ประเภท / หน่วย'}
    ],featureRows),
    el('div',{className:'footnote'},'ข้อมูลย้อนหลังที่ขาดหายจะไม่ถูกสมมติว่าเป็นศูนย์: ขั้นเตรียมข้อมูลใช้ค่าเฉลี่ยย้อนหลังจากข้อมูลที่มีอยู่ และ Pipeline เติมค่าที่ขาดจากสถิติของชุดฝึกเท่านั้น อำเภอและจังหวัดถูกเข้ารหัสแบบ One-Hot ส่วน CHIRPS ใช้ใน Model B/C และหน้า Weather EDA แยกต่างหาก')),
   el('section',{className:'card section-margin'},
    cardTitle('วิธีอ่านค่า MAE, RMSE, R² และ Bias','คะแนนในหน้านี้เป็นการทดสอบย้อนหลัง ไม่ใช่ความแม่นยำที่รับประกันในอนาคต'),
    el('div',{className:'note-grid'},
      note('MAE','ความผิดพลาดสัมบูรณ์เฉลี่ย เช่น MAE 8,000 ตัน หมายถึงพลาดโดยเฉลี่ย 8,000 ตันต่อหนึ่งรายการอำเภอ–ปี'),
      note('RMSE','ให้ความสำคัญกับความผิดพลาดขนาดใหญ่มากกว่า MAE ยิ่งต่ำยิ่งดี'),
      note('R²','เปรียบเทียบกับการใช้ค่าเฉลี่ยของค่าจริงในชุดประเมิน อาจมีค่าติดลบได้ และไม่ใช่เปอร์เซ็นต์ทำนายถูก'),
      note('Bias','ค่าเฉลี่ย (พยากรณ์ − จริง): บวกคือมีแนวโน้มทำนายสูงเกินจริง ลบคือต่ำเกินจริง ใกล้ศูนย์เป็นกลางกว่า'))));
 }

 weather(){var s=this.state;return el('div',null,
 el('div',{className:'soft-alert under'},'ข้อมูลฝน CHIRPS เป็นปริมาณฝนช่วงพฤษภาคม–สิงหาคม ปี 2012–2025 กราฟแสดงค่าเฉลี่ยในพื้นที่ที่เลือก ไม่ใช่ปริมาณฝนรวมทั้งภาค และไม่สามารถใช้สรุปความสัมพันธ์เชิงสาเหตุได้'),
 el('div',{className:'grid grid65 section-margin'},el('section',{className:'card'},cardTitle('ฝนสะสม พ.ค.–ส.ค. รายปี','ค่าเฉลี่ยระดับอำเภอ หน่วยมิลลิเมตร'),lineChart(s.weatherYearly,[{key:'mean_rain_mm',label:'ฝนเฉลี่ย (มม.)',color:COLOR.blue}],{label:'CHIRPS mean May to August rainfall'})),
 el('section',{className:'card'},cardTitle('ค่าเฉลี่ยฝนรายเดือน','เฉลี่ยพื้นที่ที่เลือก ตลอดปี 2012–2025'),ranks((function(){var keys=[['may_mm','พฤษภาคม'],['jun_mm','มิถุนายน'],['jul_mm','กรกฎาคม'],['aug_mm','สิงหาคม']];return keys.map(function(k){return {name:k[1],millimeters:s.weatherYearly.reduce(function(acc,r){return acc+Number(r[k[0]]||0)},0)/(s.weatherYearly.length||1)}})})(),'name','millimeters',4,'linear-gradient(90deg,#5c9bc2,#2c6a96)','mm'),el('div',{className:'caption'},'แถบแสดงค่าเฉลี่ยรายเดือน (มม.) ไม่ใช่ค่าฝนรายวัน'))),
 el('section',{className:'card section-margin'},cardTitle('ตารางฝนรายปี','CHIRPS v3 · ค่าเฉลี่ยอำเภอ–ปี'),simpleTable([{name:'year',label:'ปี'},{name:'n_districts',label:'รายการอำเภอ',num:true},{name:'mean_rain_mm',label:'ฝนสะสมเฉลี่ย (มม.)',num:true,render:function(r){return num(r.mean_rain_mm,1)}},{name:'min_rain_mm',label:'ต่ำสุด (มม.)',num:true,render:function(r){return num(r.min_rain_mm,1)}},{name:'max_rain_mm',label:'สูงสุด (มม.)',num:true,render:function(r){return num(r.max_rain_mm,1)}}],s.weatherYearly)));
}
 quality(){var s=this.state,q=s.quality||{};return el('div',null,
 el('div',{className:'grid grid4'},kpi('ข้อมูลที่รายงาน',num(q.rows_total),'รายการระดับอำเภอ–ปีในตัวกรอง','database'),kpi('รายการที่ควรตรวจสอบ',num(q.flagged_rows),'รายการที่ควรตรวจสอบ ไม่ได้แปลว่าผิดทุกแถว','circle-alert',q.flagged_rows>0),kpi('ข้อมูลผลผลิตต่อไร่ที่ขาด',num(q.missing_yield),'รายการที่ไม่มี Yield จริง','help-circle'),kpi('อำเภอที่พบในตัวกรอง',num(q.districts),'อำเภอไม่ซ้ำ','map-pin')),
 el('div',{className:'grid grid2 section-margin'},el('section',{className:'card'},cardTitle('กติกาการใช้ข้อมูล','ป้องกัน Data Leakage และการนำผลพยากรณ์ไปตีความเกินจริง'),el('div',{className:'note-grid',style:{gridTemplateColumns:'1fr'}},note('การป้องกันข้อมูลรั่วไหล','ไม่ใช้ผลผลิตจริงหรือพื้นที่เก็บเกี่ยวจริงของปีที่กำลังพยากรณ์เป็น Feature'),note('การแบ่งข้อมูลตามเวลา','ประเมินแบบ Nested Rolling 2018–2023; ผลตัวเลขย้อนหลังอ้างอิงข้อมูลฉบับปรับปรุง'),note('ข้อมูลที่ควรตรวจสอบ','ใช้เพื่อวิเคราะห์คุณภาพข้อมูลเท่านั้น ไม่ใส่ Flag ของปีเป้าหมายในโมเดล'),note('ความครบถ้วนของผลคาดการณ์','ปี 2026 มีค่าพยากรณ์ 316/322 อำเภอ ไม่เติม 6 อำเภอด้วยศูนย์'))),
 el('section',{className:'card'},cardTitle('แหล่งที่มาและเวอร์ชัน','สำหรับอธิบายในการนำเสนอ'),el('div',{className:'tag-row'},['ข้อมูลข้าวนาปีระดับอำเภอ','14 ฤดูเพาะปลูก','CHIRPS v3','Random Forest A0','ตรวจสอบย้อนหลัง 2018–2023','FastAPI + SQLite','React'].map(function(x){return el('span',{key:x,className:'tag'},x)})),el('div',{className:'section-margin'},el('div',{className:'area-subheading'},'Forecast A0 ฉบับสร้างซ้ำได้'),el('div',{className:'caption'},s.meta.model_version),el('div',{className:'area-subheading section-margin'},'ข้อมูลอ้างอิง'),el('div',{className:'caption'},'แหล่งข้อมูลข้าว ณ 30 ต.ค. 2026 • พยากรณ์ออก 25 พ.ย. 2026 • ไม่ใช่ Point-in-time Forecast วันที่ 1 ต.ค.'),el('div',{className:'area-subheading section-margin'},'แบบจำลอง'),el('div',{className:'caption'},'A0 Random Forest 120 trees / minimum leaf 20 / seed 42 • มีไฟล์ Pipeline ที่โหลดใช้งานได้และรองรับ inference')))));
}
 render(){var s=this.state;var navigation=NAV.map(function(n){return el('button',{className:'nav-item'+(s.page===n[0]?' active':''),key:n[0],onClick:function(){this.selectPage(n[0])}.bind(this)},el('span',{className:'nav-icon'},icon(n[1],{size:19})),el('span',null,n[2]))}.bind(this));return el('div',{className:'layout'},
 el('aside',{className:'sidebar'},el('div',{className:'brand'},el('div',{className:'brand-icon'},icon('sprout',{size:25})),el('div',null,el('div',{className:'brand-title'},'RICE NE'),el('div',{className:'brand-sub'},'INTELLIGENCE'))),el('div',{className:'nav-title'},'เมนูหลัก'),el('nav',{className:'nav'},navigation),el('div',{className:'side-spacer'}),el('div',{className:'side-model'},el('div',{className:'small-head'},'โมเดลที่ใช้คาดการณ์'),el('div',{className:'model-name'},'A0 · Random Forest'),el('div',{className:'model-note'},'ตรวจสอบย้อนหลัง 6 ปี (2018–2023)')),el('div',{className:'side-foot'},'โครงการวิจัย · 20 จังหวัด')),
 el('main',{className:'main'},el('header',{className:'topbar'},el('div',null,el('div',{className:'crumbs'},'ข้าวนาปี  /  ภาคตะวันออกเฉียงเหนือ'),el('h1',{className:'page-title'},TITLES[s.page])),el('div',{className:'header-right'},el('span',{className:'small-year'},'ฤดู 2569/70'),el('span',{className:'ready-pill'},el('span',{className:'inline-action'},icon('check-circle-2',{size:15}),'โมเดล A0 พร้อมใช้งาน')))),s.filters.provinces.length?this.filters():null,s.error?el('div',{className:'error'},s.error):null,s.loading||!s.meta?el('div',{className:'loading'},'กำลังอ่านข้อมูลผ่าน FastAPI…'):s.page==='overview'?this.overview():s.page==='forecast'?this.forecast():s.page==='model'?this.model():s.page==='weather'?this.weather():this.quality(),el('footer',{className:'footer'},el('span',null,'Rice NE Intelligence · สร้างจากข้อมูลวิจัยย้อนหลัง ไม่ใช่การรับประกันผลผลิต'),el('span',null,'A0 / Dashboard v4 · 2026'))),
 el('nav',{className:'mobile-nav'},NAV.map(function(n){return el('button',{key:n[0],className:s.page===n[0]?'active':'',onClick:function(){this.selectPage(n[0])}.bind(this)},el('span',{className:'nav-mobile-icon'},icon(n[1],{size:19})),el('span',null,n[0]==='overview'?'ภาพรวม':n[0]==='forecast'?'Forecast':n[0]==='model'?'โมเดล':n[0]==='weather'?'CHIRPS':'ข้อมูล'))}.bind(this))));}
}
ReactDOM.render(h(Dashboard),document.getElementById('root'));
})();
