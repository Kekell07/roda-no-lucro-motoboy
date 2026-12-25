const $ = id => document.getElementById(id);
const read = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)||'null'); return v ?? fallback; } catch { return fallback; } };
const write = (key, value) => { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new CustomEvent('rnl:advanced-updated')); };
const money = n => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n)||0);
const today = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const premium = () => typeof window.rnlIsPremium==='function' && window.rnlIsPremium();
let goals=read('rnl_goals',{daily:100,weekly:600,monthly:2500});
let vehicles=read('rnl_vehicles',[]);
let maintenance=read('rnl_maintenance',[]);
let searchText='';
let searchFrom='';
let searchTo='';
let activeVehicleId=localStorage.getItem('rnl_active_vehicle_id')||'';
function trips(){return read('rnl_trips',[])}
function settings(){return read('rnl_settings',{fuelPrice:6.4,consumption:21,oilPerKm:.035,maintenancePerKm:.144})}
function toast(message){const el=$('toast');if(el){el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400)}}
function ensureVehicle(){
 if(!Array.isArray(vehicles))vehicles=[];
 if(!vehicles.length){const s=settings();vehicles=[{id:'vehicle-default',name:'Minha moto',...s,createdAt:new Date().toISOString()}];write('rnl_vehicles',vehicles);}
 const runningShift=read('rnl_active_shift',null);
 if(runningShift?.vehicleId&&vehicles.some(v=>v.id===runningShift.vehicleId))activeVehicleId=runningShift.vehicleId;
 if(!activeVehicleId||!vehicles.some(v=>v.id===activeVehicleId))activeVehicleId=vehicles[0].id;
 localStorage.setItem('rnl_active_vehicle_id',activeVehicleId);
}
function applyVehicle(){
 const v=vehicles.find(x=>x.id===activeVehicleId);if(!v)return;
 window.dispatchEvent(new CustomEvent('rnl:vehicle-settings',{detail:{fuelPrice:Number(v.fuelPrice),consumption:Number(v.consumption),oilPerKm:Number(v.oilPerKm),maintenancePerKm:Number(v.maintenancePerKm),vehicleId:v.id}}));
}
function updateVehicleSettings(s){
 ensureVehicle();const v=vehicles.find(x=>x.id===activeVehicleId);if(!v)return;
 Object.assign(v,{fuelPrice:s.fuelPrice,consumption:s.consumption,oilPerKm:s.oilPerKm,maintenancePerKm:s.maintenancePerKm});
 write('rnl_vehicles',vehicles);
}
function periodTotals(from,to){
 return trips().filter(t=>t.date>=from&&t.date<=to).reduce((a,t)=>{a.revenue+=Number(t.revenue)||0;a.net+=Number(t.net)||0;a.km+=Number(t.km)||0;return a;},{revenue:0,net:0,km:0});
}
function renderGoals(){
 const now=new Date(),day=today(),monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7));
 const weekStart=monday.getFullYear()+'-'+String(monday.getMonth()+1).padStart(2,'0')+'-'+String(monday.getDate()).padStart(2,'0');
 const monthStart=day.slice(0,8)+'01';
 const d=periodTotals(day,day),w=periodTotals(weekStart,day),m=periodTotals(monthStart,day);
 const goal=(key,actual)=>{const target=Math.max(0,Number(goals[key])||0),pct=target?Math.min(100,actual/target*100):0;return '<div class="goal-row"><div><span>'+({daily:'Hoje',weekly:'Esta semana',monthly:'Este mês'}[key])+'</span><strong>'+money(actual)+' / '+money(target)+'</strong></div><div class="goal-track"><i style="width:'+pct+'%"></i></div><small>'+Math.round(pct)+'% da meta</small></div>'};
 $('goalProgress').innerHTML=goal('daily',d.net)+goal('weekly',w.net)+(premium()?goal('monthly',m.net):'<p class="feature-lock">Meta mensal e projeção financeira completa no Premium.</p>');
 $('goalDaily').value=goals.daily??100;$('goalWeekly').value=goals.weekly??600;$('goalMonthly').value=goals.monthly??2500;$('goalMonthly').disabled=!premium();
 const daysLeft=Math.max(1,new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate());
 const avg=m.net/Math.max(1,now.getDate()),projection=avg*(now.getDate()+daysLeft);
 $('monthlyProjection').textContent=premium()?'Projeção de lucro no mês: '+money(projection):'Projeção mensal disponível no Premium.';
}
function renderVehicles(){
 const select=$('activeVehicle');if(!select)return;
 select.innerHTML=vehicles.map(v=>'<option value="'+v.id+'">'+escapeText(v.name)+'</option>').join('');
 select.value=activeVehicleId;
 $('vehicleList').innerHTML=vehicles.map(v=>'<div class="vehicle-row"><div><strong>'+escapeText(v.name)+'</strong><small>'+Number(v.consumption).toLocaleString('pt-BR')+' km/L · '+money(v.fuelPrice)+'/L</small></div><span>'+(v.id===activeVehicleId?'Em uso':'Cadastrada')+'</span></div>').join('');
 $('vehiclePremiumLock').hidden=premium();
 $('vehicleForm').hidden=!premium();
}
function escapeText(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function currentOdometer(){
 const vehicleTrips=trips().filter(t=>!t.vehicleId||t.vehicleId===activeVehicleId);
 const fromTrips=vehicleTrips.reduce((m,t)=>Math.max(m,Number(t.endKm)||0),0);
 const fromMaintenance=maintenance.filter(x=>!x.vehicleId||x.vehicleId===activeVehicleId).reduce((m,x)=>Math.max(m,Number(x.odometer)||0),0);
 const shift=read('rnl_active_shift',{}),fromShift=shift&&(!shift.vehicleId||shift.vehicleId===activeVehicleId)?Number(shift.startKm)||0:0;
 return Math.max(fromTrips,fromMaintenance,fromShift);
}
function renderMaintenance(){
 const list=$('maintenanceList');if(!list)return;
 const current=currentOdometer();
 list.innerHTML=maintenance.filter(item=>!item.vehicleId||item.vehicleId===activeVehicleId).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(item=>{
  const due=Number(item.intervalKm)>0?Number(item.odometer)+Number(item.intervalKm):0;
  const remaining=due?due-current:null;
  const status=remaining===null?'Sem intervalo':remaining<=0?'Revisão vencida':remaining<=300?'Próxima revisão':'Em dia';
  return '<article class="maintenance-item"><div><strong>'+escapeText(item.item)+'</strong><small>'+escapeText(item.date)+' · '+money(item.cost)+'</small></div><b>'+status+'</b><small>'+(due?'Próxima aos '+due.toLocaleString('pt-BR')+' km ('+(remaining>0?remaining+' km restantes':'ultrapassou '+Math.abs(remaining)+' km')+')':'')+'</small></article>';
 }).join('')||'<div class="empty">Nenhuma manutenção cadastrada.</div>';
 $('maintenanceLock').hidden=premium();
 $('maintenanceForm').hidden=!premium();
}
function renderInsights(){
 const list=trips(),byDay=Array.from({length:7},()=>({net:0,count:0}));
 const now=new Date(),monthStart=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-01';
 const previousEnd=new Date(now.getFullYear(),now.getMonth(),0),previousStart=new Date(previousEnd.getFullYear(),previousEnd.getMonth(),1);
 const current=periodTotals(monthStart,today()),previous=periodTotals(previousStart.getFullYear()+'-'+String(previousStart.getMonth()+1).padStart(2,'0')+'-01',previousEnd.getFullYear()+'-'+String(previousEnd.getMonth()+1).padStart(2,'0')+'-'+String(previousEnd.getDate()).padStart(2,'0'));
 const change=previous.net?((current.net-previous.net)/Math.abs(previous.net))*100:null;
 list.forEach(t=>{const d=new Date(t.date+'T12:00:00').getDay();byDay[d].net+=Number(t.net)||0;byDay[d].count++});
 const labels=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
 const best=byDay.map((x,i)=>({...x,label:labels[i]})).filter(x=>x.count).sort((a,b)=>b.net-a.net)[0];
 $('insightSummary').textContent=(best?'Seu melhor dia registrado é '+best.label+', com '+money(best.net)+' de lucro acumulado em '+best.count+' turno(s).':'Registre mais turnos para descobrir seus melhores dias.')+' '+(change===null?'Ainda não há mês anterior comparável.':'Neste mês, o lucro está '+(change>=0?'+' : '')+change.toFixed(1).replace('.',',')+'% em relação ao mês anterior ('+money(previous.net)+').');
}
function renderAll(){goals=read('rnl_goals',goals);vehicles=read('rnl_vehicles',vehicles);maintenance=read('rnl_maintenance',maintenance);activeVehicleId=localStorage.getItem('rnl_active_vehicle_id')||activeVehicleId;ensureVehicle();renderGoals();renderVehicles();renderMaintenance();renderInsights()}
function renderHistoryFilter(){
 const q=$('historySearch')?.value?.trim().toLocaleLowerCase('pt-BR')||'';
 const from=$('historyFrom')?.value||'',to=$('historyTo')?.value||'';
 searchText=q;searchFrom=from;searchTo=to;
 const clear=$('historyClear');if(clear)clear.hidden=!(q||from||to);
}
window.rnlFilterTrips = list => list.filter(t=>{
 const hay=[t.date,t.notes,t.vehicleName,t.vehicleId].join(' ').toLocaleLowerCase('pt-BR');
 return (!searchText||hay.includes(searchText))&&(!searchFrom||t.date>=searchFrom)&&(!searchTo||t.date<=searchTo);
}).sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
window.rnlRenderAdvancedHistory=renderHistoryFilter;
window.rnlUpdateActiveVehicle=updateVehicleSettings;
window.rnlRenderAdvanced=renderAll;
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function exportFullBackup(){
 const status=$('backupStatus');if(status)status.textContent='Preparando seu arquivo de backup...';
 const keys=['rnl_trips','rnl_settings','rnl_active_shift','rnl_active_shift_updated_at','rnl_weather_enabled','rnl_deleted_trip_ids','rnl_local_updated_at','rnl_vehicles','rnl_active_vehicle_id','rnl_goals','rnl_maintenance'];
 const data={app:'Roda no Lucro Motoboy',version:2,exportedAt:new Date().toISOString(),data:{}};
 keys.forEach(k=>{data.data[k]=localStorage.getItem(k)});
 download('backup-roda-no-lucro-'+today()+'.json',new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 if(status)status.textContent='Backup criado em '+new Date().toLocaleString('pt-BR')+'. Confira a pasta Downloads e guarde uma cópia fora do celular.';
 toast('Backup completo criado. Guarde o arquivo em outro local.');
}
function importBackup(file){
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const data=JSON.parse(reader.result);
   if(data.app!=='Roda no Lucro Motoboy')throw new Error('Este arquivo não é um backup válido do Roda no Lucro.');
   if(!data.data&&Array.isArray(data.trips)){data.data={'rnl_trips':JSON.stringify(data.trips),'rnl_settings':JSON.stringify(data.settings||{}),'rnl_active_shift':null};}
   if(!data.data||typeof data.data!=='object')throw new Error('O backup não contém dados reconhecidos.');
   const keys=['rnl_trips','rnl_settings','rnl_active_shift','rnl_active_shift_updated_at','rnl_weather_enabled','rnl_deleted_trip_ids','rnl_local_updated_at','rnl_vehicles','rnl_active_vehicle_id','rnl_goals','rnl_maintenance'];
   const incoming=data.data;
   if(!Array.isArray(JSON.parse(incoming.rnl_trips||'[]')))throw new Error('O histórico do backup está inválido.');
   if(!confirm('Importar o backup? Os registros serão mesclados com os dados atuais. Nenhum turno atual será apagado.'))return;
   const existing={};keys.forEach(k=>existing[k]=localStorage.getItem(k));
   keys.forEach(k=>{if(incoming[k]!==undefined&&incoming[k]!==null)localStorage.setItem(k,incoming[k])});
   const currentTrips=JSON.parse(existing.rnl_trips||'[]'),restoredTrips=JSON.parse(incoming.rnl_trips||'[]'),tripMap=new Map([...restoredTrips,...currentTrips].map(t=>[String(t.id),t]));
   localStorage.setItem('rnl_trips',JSON.stringify([...tripMap.values()]));
   const mergeArray=(key)=>{const before=JSON.parse(existing[key]||'[]'),fromBackup=JSON.parse(incoming[key]||'[]'),map=new Map([...fromBackup,...before].map(x=>[String(x.id),x]));localStorage.setItem(key,JSON.stringify([...map.values()]));};
   ['rnl_vehicles','rnl_maintenance'].forEach(mergeArray);
   const deleted=[...new Set([...JSON.parse(incoming.rnl_deleted_trip_ids||'[]'),...JSON.parse(existing.rnl_deleted_trip_ids||'[]')].map(String))];
   localStorage.setItem('rnl_deleted_trip_ids',JSON.stringify(deleted));
   if(existing.rnl_active_shift)localStorage.setItem('rnl_active_shift',existing.rnl_active_shift);else if(existing.rnl_active_shift_updated_at)localStorage.removeItem('rnl_active_shift');
   if(existing.rnl_active_shift_updated_at)localStorage.setItem('rnl_active_shift_updated_at',existing.rnl_active_shift_updated_at);
   if(existing.rnl_goals)localStorage.setItem('rnl_goals',existing.rnl_goals);
   if(existing.rnl_active_vehicle_id)localStorage.setItem('rnl_active_vehicle_id',existing.rnl_active_vehicle_id);
   goals=read('rnl_goals',goals);vehicles=read('rnl_vehicles',vehicles);maintenance=read('rnl_maintenance',maintenance);
   ensureVehicle();applyVehicle();renderAll();window.dispatchEvent(new CustomEvent('rnl:advanced-updated'));
   if($('backupStatus'))$('backupStatus').textContent='Backup restaurado e mesclado em '+new Date().toLocaleString('pt-BR')+'.';
   toast('Backup importado e mesclado. Confira o histórico.');
   setTimeout(()=>location.reload(),500);
  }catch(error){toast(error.message||'Não foi possível importar o backup.')}
 };
 reader.readAsText(file);
}
function exportExcel(){
 if(!premium()){toast('Exportação Excel é exclusiva do Premium.');return}
 const rows=[['Data','Veículo','Distância km','Faturamento','Gasolina','Óleo','Manutenção','Custos totais','Lucro líquido','Observações'],...trips().map(t=>[t.date,t.vehicleName||t.vehicleId||'',t.km,t.revenue,t.fuel,t.oil,t.maintenance,t.total,t.net,t.notes||''])];
 const xml='<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Turnos"><Table>'+rows.map(r=>'<Row>'+r.map(v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+escapeText(v)+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
 download('roda-no-lucro-relatorio.xls',new Blob([xml],{type:'application/vnd.ms-excel'}));
}
function exportPdf(){
 if(!premium()){toast('Relatório PDF é exclusivo do Premium.');return}
 const panel=$('reportPanel');if(!panel)return;
 const old=document.title;document.title='Relatorio-Roda-no-Lucro-'+today();
 document.body.classList.add('print-report');window.print();document.body.classList.remove('print-report');document.title=old;
}
function voiceEntry(){
 if(!premium()){toast('Lançamento por voz é exclusivo do Premium.');return}
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){toast('Reconhecimento de voz não está disponível neste aparelho.');return}
 const rec=new Recognition();rec.lang='pt-BR';rec.interimResults=false;rec.maxAlternatives=1;
 toast('Fale a distância e o faturamento. Ex.: rodei 80 quilômetros e ganhei 150 reais.');
 rec.onresult=e=>{
  const said=e.results[0][0].transcript.toLocaleLowerCase('pt-BR');
  const nums=(said.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>Number(x.replace(',','.')));
  if(nums.length<2){toast('Não identifiquei distância e faturamento. Tente novamente.');return}
  const km=nums[0],revenue=nums[1];
  $('distance').value=km;$('revenue').value=revenue;
  $('distance').dispatchEvent(new Event('input',{bubbles:true}));
  $('revenue').dispatchEvent(new Event('input',{bubbles:true}));
  toast('Valores preenchidos. Confira antes de salvar.');
 };
 rec.onerror=()=>toast('Não foi possível reconhecer a fala. Verifique a permissão do microfone.');
 rec.start();
}
function addMaintenance(e){
 e.preventDefault();if(!premium()){toast('Oficina inteligente é exclusiva do Premium.');return}
 const item=$('maintenanceItem').value.trim(),date=$('maintenanceDate').value,cost=Number($('maintenanceCostInput').value),odometer=Number($('maintenanceOdometer').value),intervalKm=Number($('maintenanceInterval').value)||0;
 if(!item||!date||cost<0||odometer<0){toast('Preencha os dados da manutenção.');return}
 maintenance.push({id:Date.now(),item,date,cost,odometer,intervalKm,vehicleId:activeVehicleId,vehicleName:vehicles.find(v=>v.id===activeVehicleId)?.name||'Minha moto'});
 write('rnl_maintenance',maintenance);$('maintenanceForm').reset();renderMaintenance();toast('Manutenção registrada.');
}
function addVehicle(e){
 e.preventDefault();if(!premium()){toast('Cadastro de várias motos é exclusivo do Premium.');return}
 const name=$('vehicleName').value.trim(),fuelPrice=Number($('vehicleFuel').value),consumption=Number($('vehicleConsumption').value),oilPerKm=Number($('vehicleOil').value),maintenancePerKm=Number($('vehicleReserve').value);
 if(!name||fuelPrice<=0||consumption<=0){toast('Confira nome, combustível e consumo.');return}
 const v={id:'vehicle-'+Date.now(),name,fuelPrice,consumption,oilPerKm,maintenancePerKm,createdAt:new Date().toISOString()};
 vehicles.push(v);activeVehicleId=v.id;localStorage.setItem('rnl_active_vehicle_id',activeVehicleId);write('rnl_vehicles',vehicles);applyVehicle();renderVehicles();toast('Moto cadastrada e selecionada.');
}
function init(){
 ensureVehicle();applyVehicle();renderAll();
 $('goalForm').addEventListener('submit',e=>{e.preventDefault();goals={daily:Number($('goalDaily').value)||0,weekly:Number($('goalWeekly').value)||0,monthly:Number($('goalMonthly').value)||0};write('rnl_goals',goals);renderGoals();toast('Metas atualizadas.')});
 $('activeVehicle').addEventListener('change',e=>{if(read('rnl_active_shift',null)){e.target.value=activeVehicleId;toast('Encerre o turno antes de trocar de moto.');return}if(!premium()&&vehicles.length>1){e.target.value=activeVehicleId;toast('Troca entre várias motos é exclusiva do Premium.');return}activeVehicleId=e.target.value;localStorage.setItem('rnl_active_vehicle_id',activeVehicleId);applyVehicle();renderVehicles();toast('Moto ativa alterada. Os próximos turnos usarão seus custos.')});
 $('vehicleForm').addEventListener('submit',addVehicle);
 $('maintenanceForm').addEventListener('submit',addMaintenance);
 $('historySearch').addEventListener('input',()=>{renderHistoryFilter();if(window.rnlRenderApp)window.rnlRenderApp()});
 ['historyFrom','historyTo'].forEach(id=>$(id).addEventListener('change',()=>{renderHistoryFilter();if(window.rnlRenderApp)window.rnlRenderApp()}));
 $('historyClear').addEventListener('click',()=>{$('historySearch').value='';$('historyFrom').value='';$('historyTo').value='';renderHistoryFilter();if(window.rnlRenderApp)window.rnlRenderApp()});
 const backupButtons=[$('backupBtn'),$('backupBtnSettings')].filter(Boolean);backupButtons.forEach(btn=>btn.addEventListener('click',exportFullBackup));
 const restoreButtons=[$('restoreBtn'),$('restoreBtnSettings')].filter(Boolean);restoreButtons.forEach(btn=>btn.addEventListener('click',()=>{const picker=btn.id==='restoreBtnSettings'?$('restoreFileSettings'):$('restoreFile');picker?.click()}));
 [$('restoreFile'),$('restoreFileSettings')].filter(Boolean).forEach(picker=>picker.addEventListener('change',e=>{if(e.target.files?.[0])importBackup(e.target.files[0]);e.target.value=''}));
 $('syncNowBtn')?.addEventListener('click',async()=>{const status=$('backupStatus');if(status)status.textContent='Solicitando sincronização com a nuvem...';if(typeof window.rnlSyncNow==='function'){await window.rnlSyncNow();if(status)status.textContent='Solicitação de sincronização concluída. Confira também o status da conta acima.'}else{if(status)status.textContent='Entre na sua conta para sincronizar os dados.';toast('Entre na sua conta para sincronizar.')}});
 $('excelBtn').addEventListener('click',exportExcel);
 $('pdfBtn').addEventListener('click',exportPdf);
 $('voiceEntryBtn').addEventListener('click',voiceEntry);
 window.addEventListener('rnl:vehicle-settings',e=>{const s=e.detail; if(!s)return; localStorage.setItem('rnl_settings',JSON.stringify({fuelPrice:s.fuelPrice,consumption:s.consumption,oilPerKm:s.oilPerKm,maintenancePerKm:s.maintenancePerKm}));});
 window.addEventListener('rnl:advanced-updated',()=>{if(typeof window.rnlScheduleCloudSync==='function')window.rnlScheduleCloudSync()});
 renderHistoryFilter();renderAll();
}
document.addEventListener('DOMContentLoaded',init);
