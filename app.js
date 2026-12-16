const $=id=>document.getElementById(id);
const defaults={fuelPrice:6.40,consumption:21,oilPerKm:0.035,maintenancePerKm:0.144};
function readStore(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback}catch{return fallback}}
let settings={...defaults,...readStore('rnl_settings',{})};
let trips=readStore('rnl_trips',[]);if(!Array.isArray(trips))trips=[];
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n)||0);
const number=n=>Number(n)||0;
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmtDate=s=>new Date(`${s}T12:00:00`).toLocaleDateString('pt-BR');
function calc(km,rev){const fuel=km*settings.fuelPrice/settings.consumption,oil=km*settings.oilPerKm,maintenance=km*settings.maintenancePerKm,total=fuel+oil+maintenance;return{fuel,oil,maintenance,total,net:rev-total,perKm:km?(rev-total)/km:0}}
function updateEstimate(){const km=number($('distance').value),rev=number($('revenue').value),c=calc(km,rev);$('fuelCost').textContent=money(c.fuel);$('oilCost').textContent=money(c.oil);$('maintenanceCost').textContent=money(c.maintenance);$('totalCost').textContent=money(c.total);$('netProfit').textContent=money(c.net);$('netProfit').style.color=c.net<0?'#ff9b91':'#8ce0b6';$('profitKm').textContent=money(c.perKm)}
function save(){localStorage.setItem('rnl_trips',JSON.stringify(trips));localStorage.setItem('rnl_settings',JSON.stringify(settings))}
function render(){const month=today().slice(0,7),current=trips.filter(t=>t.date.startsWith(month));$('monthNet').textContent=money(current.reduce((s,t)=>s+t.net,0));$('monthKm').textContent=`${current.reduce((s,t)=>s+t.km,0).toLocaleString('pt-BR',{maximumFractionDigits:1})} km`;$('monthCosts').textContent=money(current.reduce((s,t)=>s+t.total,0));$('historyList').innerHTML=trips.length?trips.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map(t=>`<article class="trip"><div class="trip-top"><span class="trip-date">${fmtDate(t.date)} · ${t.km.toLocaleString('pt-BR')} km</span><strong class="trip-net" style="color:${t.net<0?'#b34c4c':'#08794b'}">${money(t.net)}</strong></div><div class="trip-meta">Faturamento ${money(t.revenue)} · Custos ${money(t.total)}${t.notes?` · ${escapeHtml(t.notes)}`:''}</div><div class="trip-actions"><button data-copy="${t.id}">Copiar WhatsApp</button><button class="delete" data-delete="${t.id}">Excluir</button></div></article>`).join(''):'<div class="empty">Seus fechamentos salvos aparecerão aqui.</div>';
$('settingsSummary').innerHTML=`<div class="setting-chip"><span>Gasolina</span><strong>${money(settings.fuelPrice)}/L</strong></div><div class="setting-chip"><span>Consumo médio</span><strong>${settings.consumption} km/L</strong></div><div class="setting-chip"><span>Reserva de óleo</span><strong>${money(settings.oilPerKm)}/km</strong></div><div class="setting-chip"><span>Manutenção</span><strong>${money(settings.maintenancePerKm)}/km</strong></div>`;}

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
$('weatherLocationBtn').addEventListener('click',()=>{
 if(!navigator.geolocation){setWeatherStatus('Este aparelho não disponibilizou a localização. Pesquise sua cidade.',true);return}
 setWeatherStatus('Aguardando permissão de localização...');
 navigator.geolocation.getCurrentPosition(position=>loadWeather(position.coords.latitude,position.coords.longitude,'Sua localização'),error=>{const messages={1:'Permissão de localização negada. Pesquise sua cidade abaixo.',2:'Localização indisponível. Tente pesquisar sua cidade.',3:'A localização demorou demais. Tente novamente.'};setWeatherStatus(messages[error.code]||'Não foi possível obter a localização. Pesquise sua cidade.',true)},{enableHighAccuracy:false,timeout:12000,maximumAge:600000});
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
$('tripForm').addEventListener('submit',e=>{e.preventDefault();const km=number($('distance').value),revenue=number($('revenue').value);if(km<=0||revenue<0||!$('date').value){toast('Informe data, distância e faturamento');return}const c=calc(km,revenue);const t={id:Date.now(),date:$('date').value,km,revenue,...c,notes:$('notes').value.trim()};trips.push(t);save();render();$('tripForm').reset();$('date').value=today();updateEstimate();toast('Fechamento salvo no aparelho')});
['distance','revenue'].forEach(id=>$(id).addEventListener('input',updateEstimate));
$('historyList').addEventListener('click',e=>{const copy=e.target.dataset.copy,del=e.target.dataset.delete;if(copy){const t=trips.find(x=>x.id===Number(copy));if(t)copyText(whatsappText(t))}if(del){if(confirm('Excluir este fechamento?')){trips=trips.filter(x=>x.id!==Number(del));save();render();toast('Fechamento excluído')}}});
function openSettings(){for(const k of Object.keys(defaults))$(k).value=settings[k];$('settingsModal').hidden=false}function closeSettings(){$('settingsModal').hidden=true}
$('settingsBtn').onclick=openSettings;$('settingsBtn2').onclick=openSettings;$('closeSettings').onclick=closeSettings;$('settingsModal').addEventListener('click',e=>{if(e.target===$('settingsModal'))closeSettings()});
$('settingsForm').addEventListener('submit',e=>{e.preventDefault();for(const k of Object.keys(defaults)){const v=number($(k).value);if(v<0||(k==='consumption'&&v===0)){toast('Confira os valores informados');return}settings[k]=v}save();render();updateEstimate();closeSettings();toast('Configurações atualizadas')});
$('resetSettings').onclick=()=>{settings={...defaults};openSettings();toast('Valores padrão restaurados')};
$('exportBtn').onclick=()=>{if(!trips.length){toast('Ainda não há fechamentos');return}const rows=[['Data','Distância km','Faturamento','Gasolina','Óleo','Manutenção','Custos totais','Lucro líquido','Observações'],...trips.map(t=>[t.date,t.km,t.revenue,t.fuel,t.oil,t.maintenance,t.total,t.net,t.notes])];const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='roda-no-lucro-historico.csv';a.click();URL.revokeObjectURL(url);toast('Histórico exportado')};
$('backupBtn').onclick=()=>{const data={app:'Roda no Lucro Motoboy',version:1,exportedAt:new Date().toISOString(),settings,trips};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='backup-roda-no-lucro.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup criado')};
$('todayLabel').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'});$('date').value=today();render();updateEstimate();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
const premiumBtn=$('premiumBtn');
if(premiumBtn)premiumBtn.addEventListener('click',()=>toast('Premium ainda não está disponível para compra.'));
const premiumActive=false; // Só ativar após validação segura do pagamento.
const adContainer=$('adContainer');
if(adContainer&&!premiumActive){
  // O espaço fica oculto até a integração oficial do SDK de anúncios e a aprovação da conta.
  adContainer.hidden=true;
}