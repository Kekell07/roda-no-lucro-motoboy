import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { App } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CapacitorPluginMlKitTextRecognition } from '@pantrist/capacitor-plugin-ml-kit-text-recognition';
const $=id=>document.getElementById(id);
const defaults={fuelPrice:6.40,consumption:21,oilPerKm:0.035,maintenancePerKm:0.144};
function readStore(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback}catch{return fallback}}
let settings={...defaults,...readStore('rnl_settings',{})};
let trips=readStore('rnl_trips',[]);if(!Array.isArray(trips))trips=[];
const SHIFT_STORE='rnl_active_shift';
let activeShift=readStore(SHIFT_STORE,null);
let weatherEnabled=readStore('rnl_weather_enabled',true);
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n)||0);
const number=n=>Number(n)||0;
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmtDate=s=>new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR');
function calc(km,rev){const fuel=km*settings.fuelPrice/settings.consumption,oil=km*settings.oilPerKm,maintenance=km*settings.maintenancePerKm,total=fuel+oil+maintenance;return{fuel,oil,maintenance,total,net:rev-total,perKm:km?(rev-total)/km:0}}
function updateEstimate(){const km=number($('distance').value),rev=number($('revenue').value),c=calc(km,rev);$('fuelCost').textContent=money(c.fuel);$('oilCost').textContent=money(c.oil);$('maintenanceCost').textContent=money(c.maintenance);$('totalCost').textContent=money(c.total);$('netProfit').textContent=money(c.net);$('netProfit').style.color=c.net<0?'#ff9b91':'#8ce0b6';$('profitKm').textContent=money(c.perKm)}
function save(){localStorage.setItem('rnl_trips',JSON.stringify(trips));localStorage.setItem('rnl_settings',JSON.stringify(settings));if(premiumActive)renderReport();scheduleCloudSync()}
function render(){const month=today().slice(0,7),current=trips.filter(t=>t.date.startsWith(month));$('monthNet').textContent=money(current.reduce((s,t)=>s+t.net,0));$('monthKm').textContent=`${current.reduce((s,t)=>s+t.km,0).toLocaleString('pt-BR',{maximumFractionDigits:1})} km`;$('monthCosts').textContent=money(current.reduce((s,t)=>s+t.total,0));$('historyList').innerHTML=trips.length?(window.rnlFilterTrips?window.rnlFilterTrips(trips):trips.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)).map(t=>`<article class="trip"><div class="trip-top"><span class="trip-date">${fmtDate(t.date)} · ${t.km.toLocaleString('pt-BR')} km</span><strong class="trip-net" style="color:${t.net<0?'#b34c4c':'#08794b'}">${money(t.net)}</strong></div><div class="trip-meta">Faturamento ${money(t.revenue)} · Custos ${money(t.total)}${t.notes?` · ${escapeHtml(t.notes)}`:''}</div><div class="trip-actions"><button data-copy="${t.id}">Copiar WhatsApp</button><button class="delete" data-delete="${t.id}">Excluir</button></div></article>`).join(''):'<div class="empty">Seus fechamentos salvos aparecerão aqui.</div>';
if(window.rnlRenderAdvancedHistory)window.rnlRenderAdvancedHistory();$('settingsSummary').innerHTML=`<div class="setting-chip"><span>Gasolina</span><strong>${money(settings.fuelPrice)}/L</strong></div><div class="setting-chip"><span>Consumo médio</span><strong>${settings.consumption} km/L</strong></div><div class="setting-chip"><span>Reserva de óleo</span><strong>${money(settings.oilPerKm)}/km</strong></div><div class="setting-chip"><span>Manutenção</span><strong>${money(settings.maintenancePerKm)}/km</strong></div>`;}
window.rnlRenderApp=render;

function persistShift(){localStorage.setItem('rnl_active_shift_updated_at',new Date().toISOString());if(activeShift)localStorage.setItem(SHIFT_STORE,JSON.stringify(activeShift));else localStorage.removeItem(SHIFT_STORE);
  if(snapshot.activeShiftUpdatedAt)localStorage.setItem('rnl_active_shift_updated_at',snapshot.activeShiftUpdatedAt);scheduleCloudSync()}
function renderShift(){
 const active=!!activeShift;
 const locked=false;
 $('shiftLocked').hidden=true;$('shiftStartArea').hidden=active;$('shiftActiveArea').hidden=!active;
 $('shiftState').textContent=active?'Em andamento':'Não iniciado';
 $('shiftState').classList.toggle('is-active',active);
 if(active){$('shiftStartedKm').textContent=Number(activeShift.startKm).toLocaleString('pt-BR')+' km';$('shiftStartedAt').textContent='Iniciado em '+new Date(activeShift.startedAt).toLocaleString('pt-BR');}
 $('shiftPremiumHint').hidden=premiumActive;
 document.querySelectorAll('.premium-photo-btn').forEach(b=>b.hidden=!premiumActive);
}
function startShift(){
 const km=number($('shiftStartKm').value);
 if($('shiftStartKm').value.trim()===''||km<0){toast('Informe o km inicial do painel.');return}
 if(activeShift){toast('Já existe um turno em andamento.');return}
 activeShift={startKm:km,startedAt:new Date().toISOString(),vehicleId:localStorage.getItem('rnl_active_vehicle_id')||'vehicle-default'};
 persistShift();renderShift();$('shiftFeedback').textContent='Turno iniciado e salvo neste aparelho.';
}
function finishShift(){
 if(!activeShift)return;
 const endRaw=$('shiftEndKm').value, endKm=number(endRaw), revenue=number($('shiftRevenue').value);
 if(endRaw.trim()===''||endKm<Number(activeShift.startKm)){toast('O km final precisa ser igual ou maior que o inicial.');return}
 if($('shiftRevenue').value.trim()===''||revenue<0){toast('Informe o faturamento do turno.');return}
 const km=endKm-Number(activeShift.startKm);if(km<=0){toast('A distância precisa ser maior que zero.');return}
 const c=calc(km,revenue),vehicleId=activeShift.vehicleId||localStorage.getItem('rnl_active_vehicle_id')||'vehicle-default',vehicleName=(JSON.parse(localStorage.getItem('rnl_vehicles')||'[]').find(v=>v.id===vehicleId)||{}).name||'Minha moto',t={id:Date.now(),date:today(),km,startKm:Number(activeShift.startKm),endKm,revenue,...c,vehicleId,vehicleName,notes:'Turno iniciado às '+new Date(activeShift.startedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};
 trips.push(t);save();activeShift=null;persistShift();render();renderShift();$('shiftEndKm').value='';$('shiftRevenue').value='';$('shiftFeedback').textContent='Turno encerrado e registrado no histórico.';toast('Turno salvo com sucesso.');
}
$('startShiftBtn').addEventListener('click',startShift);

$('finishShiftBtn').addEventListener('click',finishShift);
async function readOdometerPhoto(){
 if(!premiumActive){toast('O registro por foto é exclusivo do Premium.');return}
 try{
  const photo=await Camera.getPhoto({quality:90,allowEditing:false,resultType:CameraResultType.Base64,source:CameraSource.Camera});
  if(!photo.base64String)throw new Error('A câmera não retornou a imagem.');
  const result=await CapacitorPluginMlKitTextRecognition.detectText({base64Image:photo.base64String});
  const candidates=(result.text.match(/\d[\d.,\s]{2,}/g)||[]).map(raw=>{const value=raw.replace(/\s/g,'');if(/[.,]\d$/.test(value))return Number(value.replace(/,/g,'.'));return Number(value.replace(/[.,]/g,''))}).filter(v=>Number.isFinite(v)&&v>=0&&v<1000000);
  if(!candidates.length){toast('Não consegui ler os números. Digite o km manualmente.');return}
  const field=activeShift?'shiftEndKm':'shiftStartKm';
  const candidate=candidates.sort((a,b)=>b-a)[0];
  $(field).value=String(candidate);
  $('shiftFeedback').textContent='Leitura sugerida: '+candidate.toLocaleString('pt-BR')+' km. Confira o valor antes de confirmar.';
 }catch(error){toast(error.message||'Não foi possível ler a foto. Digite o km manualmente.')}
}
$('startPhotoBtn').addEventListener('click',readOdometerPhoto);
$('endPhotoBtn').addEventListener('click',readOdometerPhoto);
renderShift();
const weatherDescription=code=>{if(code===0)return'céu limpo';if([1,2].includes(code))return'parcialmente nublado';if(code===3)return'nublado';if([45,48].includes(code))return'neblina';if([51,53,55].includes(code))return'garoa';if([56,57].includes(code))return'garoa congelante';if([61,63,65].includes(code))return'chuva';if([66,67].includes(code))return'chuva congelante';if([71,73,75,77].includes(code))return'neve';if([80,81,82].includes(code))return'chuva passageira';if([85,86].includes(code))return'neve passageira';if([95,96,99].includes(code))return'trovoadas';return'condição variável'};
const weatherIcon=code=>{if(code===0)return'☀️';if([1,2].includes(code))return'🌤️';if([3,45,48].includes(code))return'☁️';if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return'🌧️';if([95,96,99].includes(code))return'⛈️';return'🌦️'};
const weatherTime=s=>new Date(s).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const weatherDay=s=>new Date(s+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit'});
function setWeatherStatus(message,isError=false){const el=$('weatherStatus');el.textContent=message;el.classList.toggle('error',isError)}
async function loadWeather(lat,lon,place){
 setWeatherStatus('Buscando previsão atualizada...');
 $('weatherResults').hidden=true;
 try{
  const params=new URLSearchParams({latitude:String(lat),longitude:String(lon),current:'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',hourly:'precipitation_probability,precipitation,weather_code,temperature_2m',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum',forecast_days:'7',timezone:'auto'});
  const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params.toString());
  if(!response.ok)throw new Error('Não foi possível consultar o serviço de previsão.');
  const data=await response.json(),current=data.current,hourly=data.hourly,daily=data.daily;
  $('weatherPlace').textContent=place;
  $('weatherHeadline').textContent=weatherIcon(current.weather_code)+' '+weatherDescription(current.weather_code);
  $('weatherCurrentDetails').textContent=Math.round(current.temperature_2m)+'°C · sensação '+Math.round(current.apparent_temperature)+'°C · vento '+Math.round(current.wind_speed_10m)+' km/h';
  const now=new Date();const startIndex=Math.max(0,hourly.time.findIndex(t=>new Date(t)>=now));const nowChance=hourly.precipitation_probability?.[startIndex]??0;
  $('weatherNowChance').textContent=nowChance+'%';
  let nextRain=-1;
  for(let i=0;i<hourly.time.length;i++){if(new Date(hourly.time[i])>=now&&Number(hourly.precipitation_probability[i]||0)>=40){nextRain=i;break}}
  const rain=$('rainWindow');
  if(nextRain>=0){rain.textContent='☔ Atenção: há chance de chuva a partir de '+weatherTime(hourly.time[nextRain])+'. Probabilidade prevista: '+hourly.precipitation_probability[nextRain]+'%.';rain.classList.add('rain-alert')}
  else{rain.textContent='✓ Sem sinal de chuva significativa nas próximas horas.';rain.classList.remove('rain-alert')}
  $('hourlyForecast').innerHTML=hourly.time.slice(startIndex,startIndex+12).map((time,i)=>{const n=startIndex+i,p=hourly.precipitation_probability[n]??0;return '<div class="hour-item"><span>'+weatherTime(time)+'</span><strong>'+weatherIcon(hourly.weather_code[n])+'</strong><b>'+p+'%</b><small>'+Math.round(hourly.temperature_2m[n])+'°</small></div>'}).join('');
  $('dailyForecast').innerHTML=daily.time.map((day,i)=>'<div class="day-item"><span>'+weatherDay(day)+'</span><strong>'+weatherIcon(daily.weather_code[i])+'</strong><span>'+Math.round(daily.temperature_2m_min[i])+'° / '+Math.round(daily.temperature_2m_max[i])+'°</span><b>'+daily.precipitation_probability_max[i]+'% chuva</b></div>').join('');
  $('weatherUpdated').textContent='Atualizado às '+weatherTime(current.time);
  $('weatherResults').hidden=false;setWeatherStatus('Previsão carregada. Os dados podem mudar ao longo do dia.');
 }catch(error){setWeatherStatus(error.message||'Falha ao carregar a previsão. Verifique sua conexão e tente novamente.',true)}
}
$('weatherLocationBtn').addEventListener('click',async()=>{
 $('weatherLocationBtn').disabled=true;
 setWeatherStatus('Solicitando acesso à localização do aparelho...');
 try{
  let permission=await Geolocation.checkPermissions();
  if(permission.location!=='granted')permission=await Geolocation.requestPermissions();
  if(permission.location!=='granted'&&permission.coarseLocation!=='granted')throw new Error('Permissão de localização não concedida. Ative a localização nas configurações do Android ou pesquise sua cidade.');
  setWeatherStatus('Obtendo sua posição atual...');
  const position=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:20000,maximumAge:120000});
  await loadWeather(position.coords.latitude,position.coords.longitude,'Sua localização');
 }catch(error){setWeatherStatus((error?.message||'Não foi possível obter sua localização.')+' Você também pode pesquisar a cidade manualmente.',true)}
 finally{$('weatherLocationBtn').disabled=false}
});
$('weatherCityBtn').addEventListener('click',async()=>{
 const city=$('weatherCity').value.trim();if(!city){setWeatherStatus('Digite o nome de uma cidade.',true);return}
 setWeatherStatus('Localizando '+city+'...');
 try{const url='https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=pt&format=json';const response=await fetch(url);if(!response.ok)throw new Error();const data=await response.json();if(!data.results?.length){setWeatherStatus('Cidade não encontrada. Confira o nome e tente novamente.',true);return}const p=data.results[0];loadWeather(p.latitude,p.longitude,[p.name,p.admin1,p.country].filter(Boolean).join(' · '))}catch{setWeatherStatus('Não foi possível localizar a cidade. Verifique sua conexão.',true)}
});
$('weatherCity').addEventListener('keydown',e=>{if(e.key==='Enter')$('weatherCityBtn').click()});

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function whatsappText(t){return `🏍️ FECHAMENTO ${fmtDate(t.date)}\n\n📍 Distância: ${t.km.toLocaleString('pt-BR')} km\n💰 Faturamento: ${money(t.revenue)}\n\nCustos estimados\n⛽ Gasolina: ${money(t.fuel)}\n🛢️ Óleo: ${money(t.oil)}\n🔧 Manutenção: ${money(t.maintenance)}\n\n✅ Resultado: ${money(t.net)}${t.notes?`\n\nObservações: ${t.notes}`:''}`}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2200)}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Fechamento copiado!')}catch{const a=document.createElement('textarea');a.value=text;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();toast('Fechamento copiado!')}}
$('tripForm').addEventListener('submit',e=>{e.preventDefault();const km=number($('distance').value),revenue=number($('revenue').value);if(km<=0||revenue<0||!$('date').value){toast('Informe data, distância e faturamento');return}const c=calc(km,revenue),vehicleId=localStorage.getItem('rnl_active_vehicle_id')||'vehicle-default',vehicleName=(JSON.parse(localStorage.getItem('rnl_vehicles')||'[]').find(v=>v.id===vehicleId)||{}).name||'Minha moto';const t={id:Date.now(),date:$('date').value,km,revenue,...c,vehicleId,vehicleName,notes:$('notes').value.trim()};trips.push(t);save();render();$('tripForm').reset();$('date').value=today();updateEstimate();toast('Fechamento salvo no aparelho')});
['distance','revenue'].forEach(id=>$(id).addEventListener('input',updateEstimate));
$('historyList').addEventListener('click',e=>{const copy=e.target.dataset.copy,del=e.target.dataset.delete;if(copy){const t=trips.find(x=>x.id===Number(copy));if(t)copyText(whatsappText(t))}if(del){if(confirm('Excluir este fechamento?')){const deleted=readStore('rnl_deleted_trip_ids',[]);deleted.push(Number(del));localStorage.setItem('rnl_deleted_trip_ids',JSON.stringify([...new Set(deleted.map(Number))]));trips=trips.filter(x=>x.id!==Number(del));save();render();toast('Fechamento excluído')}}});
function openSettings(){for(const k of Object.keys(defaults))$(k).value=settings[k];$('settingsModal').hidden=false}function closeSettings(){$('settingsModal').hidden=true}
$('settingsBtn').onclick=openSettings;$('settingsBtn2').onclick=openSettings;$('closeSettings').onclick=closeSettings;$('settingsModal').addEventListener('click',e=>{if(e.target===$('settingsModal'))closeSettings()});
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();for(const k of Object.keys(defaults)){const v=number($(k).value);if(v<0||(k==='consumption'&&v===0)){toast('Confira os valores informados');return}settings[k]=v}if(window.rnlUpdateActiveVehicle)window.rnlUpdateActiveVehicle(settings);save();render();updateEstimate();closeSettings();toast('Configurações atualizadas')});
$('resetSettings').onclick=()=>{settings={...defaults};openSettings();toast('Valores padrão restaurados')};
$('exportBtn').onclick=()=>{if(!requirePremium('Exportação CSV'))return;if(!trips.length){toast('Ainda não há fechamentos');return}const rows=[['Data','Distância km','Faturamento','Gasolina','Óleo','Manutenção','Custos totais','Lucro líquido','Observações'],...trips.map(t=>[t.date,t.km,t.revenue,t.fuel,t.oil,t.maintenance,t.total,t.net,t.notes])];const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='roda-no-lucro-historico.csv';a.click();URL.revokeObjectURL(url);toast('Histórico exportado')};
// Backup e restauração são gratuitos; os controles são conectados em advanced.js.
$('todayLabel').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'});$('date').value=today();render();updateEstimate();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

const SUPABASE_URL='https://cbhufhyolnxdbfsdjudo.supabase.co';
const SUPABASE_KEY='sb_publishable_77AbOJDRGMk8fBoFSmaMvw_tedvQVJc';
const AUTH_STORE='rnl_auth_session';
const NATIVE_AUTH_REDIRECT_URL='rodanolucro://auth/callback';
function authRedirectUrl(){
 if(Capacitor.isNativePlatform())return NATIVE_AUTH_REDIRECT_URL;
 // No navegador, retornar à própria origem publicada, nunca ao localhost fixo.
 return window.location.origin+window.location.pathname;
}
let authSession=readStore(AUTH_STORE,null);
let accountMode='login';
let premiumActive=false;window.rnlIsPremium=()=>premiumActive;
window.addEventListener('rnl:vehicle-settings',e=>{const v=e.detail;if(!v)return;settings={fuelPrice:Number(v.fuelPrice),consumption:Number(v.consumption),oilPerKm:Number(v.oilPerKm),maintenancePerKm:Number(v.maintenancePerKm)};localStorage.setItem('rnl_settings',JSON.stringify(settings));render();updateEstimate();scheduleCloudSync();});
function reportDate(value){const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d)}
function reportDateKey(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
function renderReport(){
 const locked=$('reportLocked'),content=$('reportContent');
 if(!premiumActive){locked.hidden=false;content.hidden=true;return}
 locked.hidden=true;content.hidden=false;
 if(!$('reportStart').value){const start=new Date();start.setDate(start.getDate()-29);$('reportStart').value=reportDateKey(start)}
 if(!$('reportEnd').value)$('reportEnd').value=today();
 const startValue=$('reportStart').value,endValue=$('reportEnd').value;
 if(startValue>endValue){$('reportMessage').textContent='A data inicial precisa ser anterior à data final.';$('reportResults').hidden=true;return}
 const start=reportDate(startValue),end=reportDate(endValue);
 const selected=trips.filter(t=>t.date>=startValue&&t.date<=endValue);
 const totals=selected.reduce((a,t)=>{a.revenue+=number(t.revenue);a.costs+=number(t.total);a.net+=number(t.net);a.fuel+=number(t.fuel);a.oil+=number(t.oil);a.maintenance+=number(t.maintenance);a.km+=number(t.km);return a},{revenue:0,costs:0,net:0,fuel:0,oil:0,maintenance:0,km:0});
 $('reportRevenue').textContent=money(totals.revenue);$('reportCosts').textContent=money(totals.costs);$('reportNet').textContent=money(totals.net);
 $('reportNet').style.color=totals.net<0?'#b34c4c':'#08794b';
 $('reportFuel').textContent=money(totals.fuel);$('reportOil').textContent=money(totals.oil);$('reportMaintenance').textContent=money(totals.maintenance);$('reportKm').textContent=totals.km.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km';
 const groups=new Map(),mode=$('reportGroup').value;
 selected.forEach(t=>{
  let key,label;
  const date=reportDate(t.date);
  if(mode==='day'){key=t.date;label=date.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}
  else if(mode==='week'){const monday=new Date(date);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));key=reportDateKey(monday);label='Sem. '+monday.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}
  else{key=t.date.slice(0,7);label=date.toLocaleDateString('pt-BR',{month:'short',year:'2-digit'})}
  if(!groups.has(key))groups.set(key,{key,label,revenue:0,costs:0,net:0});
  const g=groups.get(key);g.revenue+=number(t.revenue);g.costs+=number(t.total);g.net+=number(t.net);
 });
 const rows=[...groups.values()].sort((a,b)=>a.key.localeCompare(b.key));
 $('reportMessage').textContent=selected.length?selected.length+' fechamento(s) no período selecionado.':'Nenhum fechamento encontrado neste intervalo.';
 $('reportResults').hidden=!selected.length;
 if(!selected.length){$('reportChart').innerHTML='';return}
 const max=Math.max(1,...rows.flatMap(g=>[g.revenue,g.costs]));
 $('reportChart').innerHTML=rows.map(g=>'<div class="report-bar-group"><div class="report-bar-head"><strong>'+g.label+'</strong><span>Lucro '+money(g.net)+'</span></div><div class="report-bar-line"><span>Entrou</span><div class="report-track"><i class="report-bar revenue-bar" style="width:'+Math.max(g.revenue?1:0,g.revenue/max*100)+'%"></i></div><b>'+money(g.revenue)+'</b></div><div class="report-bar-line"><span>Custos</span><div class="report-track"><i class="report-bar cost-bar" style="width:'+Math.max(g.costs?1:0,g.costs/max*100)+'%"></i></div><b>'+money(g.costs)+'</b></div></div>').join('');
}


let cloudSyncTimer=null,cloudSyncBusy=false,cloudSyncPending=false;
const cloudSyncKey=userId=>'rnl_cloud_sync_v1_'+userId;
function localSnapshot(){return {version:2,trips,settings,activeShift,weatherEnabled,deletedIds:readStore('rnl_deleted_trip_ids',[]),vehicles:readStore('rnl_vehicles',[]),activeVehicleId:localStorage.getItem('rnl_active_vehicle_id')||'',goals:readStore('rnl_goals',{daily:100,weekly:600,monthly:2500}),maintenance:readStore('rnl_maintenance',[]),activeShiftUpdatedAt:localStorage.getItem('rnl_active_shift_updated_at')||'',updatedAt:readStore('rnl_local_updated_at',new Date(0).toISOString())}}
function setCloudStatus(message){const el=$('accountNote');if(el)el.textContent=message}
function scheduleCloudSync(){
 localStorage.setItem('rnl_local_updated_at',new Date().toISOString());
 if(!authSession?.access_token)return;
 setCloudStatus('☁ Alterações aguardando sincronização...');
 clearTimeout(cloudSyncTimer);
 cloudSyncTimer=setTimeout(()=>syncCloudData(true),700);
}
window.rnlScheduleCloudSync=scheduleCloudSync;
window.rnlSyncNow=()=>syncCloudData(true);
async function cloudRequest(method,body){
 const url=method==='GET'?SUPABASE_URL+'/rest/v1/rnl_user_data?select=data,updated_at&user_id=eq.'+encodeURIComponent(authSession.user.id):SUPABASE_URL+'/rest/v1/rnl_user_data?on_conflict=user_id';
 const response=await fetch(url,{method,headers:{...authHeaders(authSession.access_token),'Prefer':method==='POST'?'resolution=merge-duplicates,return=minimal':'return=representation'},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.message||'Falha ao sincronizar os dados.');}
 return method==='GET'?response.json():null;
}
async function syncCloudData(forceLocal=false){
 if(!authSession?.access_token){setCloudStatus('Entre na sua conta para sincronizar os dados.');return}
 if(cloudSyncBusy){cloudSyncPending=true;return}
 cloudSyncBusy=true;cloudSyncPending=false;
 try{
  setCloudStatus('☁ Sincronizando e preservando os dados deste aparelho...');
  const rows=await cloudRequest('GET');
  const remote=rows?.[0]?.data||{};
  const local=localSnapshot();
  const deleted=new Set([...(remote.deletedIds||[]),...(local.deletedIds||[])].map(String));
  const mergedTrips=new Map();
  [...(remote.trips||[]),...(local.trips||[])].forEach(t=>{if(!deleted.has(String(t.id)))mergedTrips.set(String(t.id),t)});
  const mergeById=(remoteList,localList)=>{const map=new Map();[...(remoteList||[]),...(localList||[])].forEach(x=>map.set(String(x.id),x));return [...map.values()]};
  const localHasSettings=JSON.stringify(local.settings)!==JSON.stringify(defaults);
  const localHasVehicleData=(local.trips||[]).length>0||!!local.activeShift||localHasSettings||(local.vehicles||[]).length>1||(local.activeVehicleId&&local.activeVehicleId!=='vehicle-default');
  const mergedVehicles=localHasVehicleData?mergeById(remote.vehicles||[],local.vehicles||[]):mergeById(local.vehicles||[],remote.vehicles||[]);
  const chosenVehicle=(localHasVehicleData?local.activeVehicleId:remote.activeVehicleId)||local.activeVehicleId||mergedVehicles[0]?.id||'';
  const mergedMaintenance=mergeById(remote.maintenance||[],local.maintenance||[]);
  const snapshot={
   version:2,
   trips:[...mergedTrips.values()],
   settings:localHasSettings?local.settings:{...defaults,...(remote.settings||{})},
   activeShift:local.activeShift||(local.activeShiftUpdatedAt&&(!remote.activeShiftUpdatedAt||Date.parse(local.activeShiftUpdatedAt)>=Date.parse(remote.activeShiftUpdatedAt))?null:(remote.activeShift||null)),
   activeShiftUpdatedAt:local.activeShiftUpdatedAt||remote.activeShiftUpdatedAt||'',
   weatherEnabled:localStorage.getItem('rnl_weather_enabled')!==null?local.weatherEnabled:remote.weatherEnabled!==false,
   deletedIds:[...deleted],
   vehicles:mergedVehicles,
   activeVehicleId:chosenVehicle,
   goals:localStorage.getItem('rnl_goals')?local.goals:(remote.goals||{daily:100,weekly:600,monthly:2500}),
   maintenance:mergedMaintenance,
   updatedAt:new Date().toISOString()
  };
  trips=snapshot.trips;settings={...defaults,...snapshot.settings};activeShift=snapshot.activeShift;weatherEnabled=snapshot.weatherEnabled;
  localStorage.setItem('rnl_trips',JSON.stringify(trips));
  localStorage.setItem('rnl_settings',JSON.stringify(settings));
  if(activeShift)localStorage.setItem(SHIFT_STORE,JSON.stringify(activeShift));else localStorage.removeItem(SHIFT_STORE);
  localStorage.setItem('rnl_weather_enabled',JSON.stringify(weatherEnabled));
   if(snapshot.activeShiftUpdatedAt)localStorage.setItem('rnl_active_shift_updated_at',snapshot.activeShiftUpdatedAt);
  localStorage.setItem('rnl_deleted_trip_ids',JSON.stringify(snapshot.deletedIds));
  localStorage.setItem('rnl_vehicles',JSON.stringify(snapshot.vehicles));
  localStorage.setItem('rnl_active_vehicle_id',snapshot.activeVehicleId);
  localStorage.setItem('rnl_goals',JSON.stringify(snapshot.goals));
  localStorage.setItem('rnl_maintenance',JSON.stringify(snapshot.maintenance));
  const payload={user_id:authSession.user.id,data:snapshot,updated_at:snapshot.updatedAt};
  await cloudRequest('POST',payload);
  localStorage.setItem(cloudSyncKey(authSession.user.id),'1');
  localStorage.setItem('rnl_local_updated_at',snapshot.updatedAt);
  render();renderShift();updateEstimate();updateAccountUI();if(window.rnlRenderAdvanced)window.rnlRenderAdvanced();
  setCloudStatus('☁ Dados sincronizados. '+trips.length+' turno(s) protegidos na nuvem.');
 }catch(error){setCloudStatus('⚠ Dados continuam neste aparelho. Sincronização pendente: '+error.message)}
 finally{cloudSyncBusy=false;if(cloudSyncPending){cloudSyncPending=false;scheduleCloudSync()}}
}

function authHeaders(token){return {'apikey':SUPABASE_KEY,'Authorization':'Bearer '+(token||SUPABASE_KEY),'Content-Type':'application/json'}}
async function authRequest(path,body){
 const response=await fetch(SUPABASE_URL+'/auth/v1/'+path,{method:'POST',headers:authHeaders(),body:JSON.stringify(body)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.msg||data.message||data.error_description||'Não foi possível concluir. Confira os dados.');
 return data;
}
function updateAccountUI(){
 const logged=!!authSession?.access_token;
 $('accountState').textContent=logged?(authSession.user?.email||'Conectado'):'Não conectado';
 $('accountOpenBtn').hidden=logged;$('accountLogoutBtn').hidden=!logged;
 if(!logged){$('accountNote').textContent='O aplicativo funciona sem conta, mas entrar permite recuperar seus dados e o Premium em outro aparelho.';}else if(!$('accountNote').textContent.startsWith('☁')&&!$('accountNote').textContent.startsWith('⚠')){$('accountNote').textContent='Conta conectada. Verificando sincronização...';}
}
function setModalNote(msg){$('accountModalNote').textContent=msg}
function setAccountMode(mode){
 accountMode=mode;const signup=mode==='signup';
 $('accountSignupMode').classList.toggle('active',signup);$('accountLoginMode').classList.toggle('active',!signup);
 $('accountConfirmWrap').hidden=!signup;$('accountPasswordConfirm').required=signup;
 $('accountPassword').autocomplete=signup?'new-password':'current-password';
 $('accountModalTitle').textContent=signup?'Criar sua conta':'Entrar na conta';
 $('accountSubmitBtn').textContent=signup?'Criar conta':'Entrar';
 $('accountForgotBtn').hidden=signup;setModalNote('');
}
function openAccount(){$('accountModal').hidden=false;setAccountMode('login')}
function closeAccount(){$('accountModal').hidden=true}
async function checkPremium(){
 premiumActive=false;
 if(!authSession?.access_token)return;
 try{
  const response=await fetch(SUPABASE_URL+'/rest/v1/rnl_entitlements?select=premium_active&user_id=eq.'+encodeURIComponent(authSession.user.id),{headers:authHeaders(authSession.access_token)});
  if(response.ok){const rows=await response.json();premiumActive=!!rows?.[0]?.premium_active}
 }catch{}
}
async function completeEmailConfirmation(url){
 try{
  const parsed=new URL(url),params=new URLSearchParams(parsed.hash.replace(/^#/,''));
  for(const [key,value] of parsed.searchParams)params.set(key,value);
  const authError=params.get('error_description')||params.get('error');
  if(authError){openAccount();setModalNote(authError);return}
  const accessToken=params.get('access_token'),refreshToken=params.get('refresh_token');
  if(!accessToken||!refreshToken)return;
  const response=await fetch(SUPABASE_URL+'/auth/v1/user',{headers:authHeaders(accessToken)});
  const user=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(user.message||'Não foi possível validar o e-mail.');
  authSession={access_token:accessToken,refresh_token:refreshToken,user,token_type:params.get('token_type')||'bearer',expires_in:Number(params.get('expires_in')||3600),expires_at:Math.floor(Date.now()/1000)+Number(params.get('expires_in')||3600)};
  localStorage.setItem(AUTH_STORE,JSON.stringify(authSession));
  await checkPremium();await syncCloudData();updateAccountUI();updatePremiumUI();
  openAccount();
  if(params.get('type')==='recovery'){
   $('accountForm').hidden=true;$('accountForgotBtn').hidden=true;
   $('recoveryPasswordWrap').hidden=false;$('recoveryPasswordConfirmWrap').hidden=false;$('recoverySaveBtn').hidden=false;
   setModalNote('Defina sua nova senha para concluir a recuperação.');
  }else{
   $('accountForm').hidden=false;$('recoveryPasswordWrap').hidden=true;$('recoveryPasswordConfirmWrap').hidden=true;$('recoverySaveBtn').hidden=true;
   setModalNote('E-mail confirmado com sucesso. Sua conta está pronta para uso.');
  }
 }catch(error){openAccount();setModalNote(error.message||'Falha ao concluir a confirmação do e-mail.')}
}
App.addListener('appUrlOpen',({url})=>{if(url&&url.startsWith(NATIVE_AUTH_REDIRECT_URL))completeEmailConfirmation(url)});
async function restoreAuth(){
 if(!authSession?.refresh_token){updateAccountUI();return}
 try{
  const response=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:authHeaders(),body:JSON.stringify({refresh_token:authSession.refresh_token})});
  if(!response.ok)throw new Error('Sessão expirada');
  authSession=await response.json();localStorage.setItem(AUTH_STORE,JSON.stringify(authSession));await checkPremium();await syncCloudData();
 }catch{authSession=null;localStorage.removeItem(AUTH_STORE)}
 updateAccountUI();
}
$('accountOpenBtn').onclick=openAccount;$('accountCloseBtn').onclick=closeAccount;
$('accountModal').addEventListener('click',e=>{if(e.target===$('accountModal'))closeAccount()});
$('accountLoginMode').onclick=()=>setAccountMode('login');$('accountSignupMode').onclick=()=>setAccountMode('signup');
$('accountShowPassword').onchange=e=>{$('accountPassword').type=e.target.checked?'text':'password';$('accountPasswordConfirm').type=e.target.checked?'text':'password'};
$('accountForm').addEventListener('submit',async e=>{
 e.preventDefault();const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
 if(accountMode==='signup'&&password!==$('accountPasswordConfirm').value){setModalNote('As senhas não coincidem.');return}
 $('accountSubmitBtn').disabled=true;setModalNote('Aguarde...');
 try{
  if(accountMode==='signup'){
   const data=await authRequest('signup?redirect_to='+encodeURIComponent(authRedirectUrl()),{email,password});
   if(data.access_token){authSession=data;localStorage.setItem(AUTH_STORE,JSON.stringify(data));await checkPremium();await syncCloudData();updateAccountUI();updatePremiumUI();closeAccount();toast('Conta criada com sucesso.')}
   else{setModalNote('Cadastro iniciado. Abra o e-mail enviado e toque em Confirmar cadastro. O aplicativo será aberto para concluir a confirmação. Depois, entre com seu e-mail e senha.')}
  }else{
   const response=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:authHeaders(),body:JSON.stringify({email,password})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.msg||data.message||data.error_description||'E-mail ou senha inválidos.');
   authSession=data;localStorage.setItem(AUTH_STORE,JSON.stringify(data));await checkPremium();await syncCloudData();updateAccountUI();updatePremiumUI();closeAccount();toast('Login realizado.');
  }
 }catch(err){setModalNote(err.message)}
 finally{$('accountSubmitBtn').disabled=false}
});
$('accountForgotBtn').onclick=async()=>{
 const email=$('accountEmail').value.trim();if(!email){setModalNote('Digite seu e-mail primeiro.');return}
 try{await authRequest('recover?redirect_to='+encodeURIComponent(authRedirectUrl()),{email});setModalNote('Se o e-mail estiver cadastrado, você receberá instruções para redefinir a senha.')}
 catch(err){setModalNote(err.message)}
};

$('recoverySaveBtn').addEventListener('click',async()=>{
 const password=$('recoveryPassword').value,confirmPassword=$('recoveryPasswordConfirm').value;
 if(password.length<8){setModalNote('A nova senha precisa ter pelo menos 8 caracteres.');return}
 if(password!==confirmPassword){setModalNote('As senhas não coincidem.');return}
 $('recoverySaveBtn').disabled=true;setModalNote('Atualizando senha...');
 try{
  const response=await fetch(SUPABASE_URL+'/auth/v1/user',{method:'PUT',headers:authHeaders(authSession?.access_token),body:JSON.stringify({password})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.message||data.msg||'Não foi possível atualizar a senha.');
  $('recoveryPassword').value='';$('recoveryPasswordConfirm').value='';
  $('accountForm').hidden=false;$('accountForgotBtn').hidden=false;
  $('recoveryPasswordWrap').hidden=true;$('recoveryPasswordConfirmWrap').hidden=true;$('recoverySaveBtn').hidden=true;
  setModalNote('Senha redefinida com sucesso. Use a nova senha no próximo acesso.');
 }catch(error){setModalNote(error.message)}
 finally{$('recoverySaveBtn').disabled=false}
});
$('accountLogoutBtn').onclick=()=>{authSession=null;premiumActive=false;localStorage.removeItem(AUTH_STORE);updateAccountUI();updatePremiumUI();toast('Você saiu da conta. Os dados locais foram preservados.')};
const premiumBtn=$('premiumBtn');
let currentPaymentId=null,paymentPoll=null;
function showPayment(message){$('pixPanel').hidden=false;$('pixStatus').textContent=message}
function stopPaymentPoll(){if(paymentPoll){clearInterval(paymentPoll);paymentPoll=null}}
async function refreshPayment(){
 if(!authSession?.access_token||!currentPaymentId)return;
 try{
  const response=await fetch(SUPABASE_URL+'/rest/v1/rnl_pix_payments?select=status&id=eq.'+encodeURIComponent(currentPaymentId),{headers:authHeaders(authSession.access_token)});
  if(!response.ok)return;
  const rows=await response.json();
  if(rows?.[0]?.status==='paid'){
   await checkPremium();updatePremiumUI();
   if(premiumActive){
    stopPaymentPoll();
    $('pixStatus').textContent='Pagamento confirmado! O Premium está ativo nesta conta.';
    toast('Premium liberado!');
   }else{
    $('pixStatus').textContent='Pagamento confirmado. Estamos concluindo a liberação do Premium. Aguarde alguns instantes.';
   }
  }
 }catch{}
}
function requirePremium(feature){if(premiumActive)return true;toast(feature+' é um recurso Premium.');activateTab('plans');return false}
function updatePremiumUI(){
 renderReport();
 if(premiumActive){
  premiumBtn.textContent='Premium ativo ✓';premiumBtn.disabled=true;
  $('premiumBillingNotice').textContent='Sua conta tem Premium ativo. O acesso poderá ser restaurado ao entrar novamente neste aparelho ou em outro.';
  $('adContainer').hidden=true;
  if(typeof renderShift==='function')renderShift();
  if(window.rnlRenderAdvanced)window.rnlRenderAdvanced();
 }else{
  if(typeof renderShift==='function')renderShift();
  if(window.rnlRenderAdvanced)window.rnlRenderAdvanced();
  premiumBtn.textContent='Comprar Premium por R$ 14,90';premiumBtn.disabled=false;
 }
}
async function beginPix(){
 if(!authSession?.access_token){openAccount();return}
 if(premiumActive){toast('Seu Premium já está ativo.');return}
 premiumBtn.disabled=true;premiumBtn.textContent='Gerando Pix...';
 showPayment('Conectando ao PagBank...');
 try{
  const response=await fetch(SUPABASE_URL+'/functions/v1/rnl-create-pix',{
   method:'POST',headers:{...authHeaders(authSession.access_token)},body:JSON.stringify({})
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Não foi possível gerar o Pix.');
  currentPaymentId=data.payment_id;
  $('pixCopyPaste').value=data.pix_copy_paste||'';
  $('pixQrImage').hidden=!data.qr_code_url;
  if(data.qr_code_url)$('pixQrImage').src=data.qr_code_url;
  $('pixExpires').textContent='Válido até '+new Date(data.expires_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  showPayment('Pix gerado. Pague pelo aplicativo do seu banco. A confirmação é automática.');
  stopPaymentPoll();paymentPoll=setInterval(refreshPayment,5000);
 }catch(error){showPayment(error.message);premiumBtn.disabled=false;premiumBtn.textContent='Tentar novamente'}
}
if(premiumBtn)premiumBtn.addEventListener('click',beginPix);
$('pixCopyBtn').addEventListener('click',async()=>{
 const value=$('pixCopyPaste').value;if(!value)return;
 try{await navigator.clipboard.writeText(value);toast('Pix copia e cola copiado!')}
 catch{$('pixCopyPaste').select();document.execCommand('copy');toast('Pix copiado!')}
});
$('pixCheckBtn').addEventListener('click',refreshPayment);
const adContainer=$('adContainer');if(adContainer)adContainer.hidden=true;
const weatherToggle=$('weatherEnabled');
if(weatherToggle){weatherToggle.checked=weatherEnabled;const weatherTab=document.querySelector('[data-tab="weather"]');const weatherPage=document.querySelector('[data-page="weather"]');const applyWeather=()=>{weatherEnabled=weatherToggle.checked;localStorage.setItem('rnl_weather_enabled',JSON.stringify(weatherEnabled));scheduleCloudSync();if(weatherTab)weatherTab.hidden=!weatherEnabled;if(weatherPage)weatherPage.hidden=!weatherEnabled;if(!weatherEnabled&&document.querySelector('[data-page="weather"].active'))activateTab('home')};weatherToggle.addEventListener('change',applyWeather);applyWeather();}
updateAccountUI();restoreAuth().then(()=>{updatePremiumUI();renderShift();if(window.rnlRenderAdvanced)window.rnlRenderAdvanced()});
if(location.hash.includes('access_token=')||location.search.includes('access_token=')||location.search.includes('code='))completeEmailConfirmation(location.href);

function activateTab(name){
 const allowed=['home','weather','history','management','plans','settings'];
 if(!allowed.includes(name))name='home';
 document.querySelectorAll('[data-page]').forEach(page=>page.classList.toggle('active',page.dataset.page===name));
 document.querySelectorAll('[data-tab]').forEach(button=>{const active=button.dataset.tab===name;button.classList.toggle('active',active);button.setAttribute('aria-current',active?'page':'false')});
 window.scrollTo({top:0,behavior:'instant'});
}
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>activateTab(button.dataset.tab)));
$('reportUpgradeBtn').addEventListener('click',()=>activateTab('plans'));
$('reportApply').addEventListener('click',renderReport);
$('reportGroup').addEventListener('change',renderReport);
$('reportStart').addEventListener('change',renderReport);
$('reportEnd').addEventListener('change',renderReport);
$('settingsBtn').onclick=()=>activateTab('settings');
$('settingsBtn2').onclick=()=>{activateTab('settings');openSettings()};

// Build da interface em abas e ajustes de navegacao.
