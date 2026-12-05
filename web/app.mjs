import {accounts} from './accounts.mjs?v=2';
import {el,fmt,options,source,table,start} from './ui.mjs?v=2';
import {relativeDay,km,key,selectRows} from './model.mjs?v=2';

start(data=>{
  options('kind',['All','Before','Same day','After'].map(v=>[v,v]));
  const reviewed = data.rows.map(row => accounts[key(row)]).filter(Boolean);
  const prior = reviewed.filter(account => account.timing === 'Before').length;
  const after = reviewed.filter(account => account.timing === 'After').length;
  el('scope').textContent = 'Each month we check JPL for passes since 2000 within ' +
    fmt(km(data.limitAU),0)+' km of Earth’s centre ('+data.surveyCount+' passes here). We also keep '+
    (data.count-data.surveyCount)+' wider examples.';
  source('survey',data.survey);
  el('sample-result').textContent = 'Across the full edition, published accounts place discovery before ' +
    prior + ' passes and after ' + after + '. These selected accounts cannot tell us the overall detection rate.';
  const urlFor = row => {
    const url = new URL(location.href);
    url.search = new URLSearchParams({pass:key(row)});
    url.hash = 'pass';
    return url.href;
  };
  function show(){
    const current=data.rows.find(r=>key(r)===el('object').value);
    el('pass').hidden=!current;
    for(const link of el('rows').querySelectorAll('a')){
      if(link.dataset.key===el('object').value) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    if(!current) return;
    const timing=relativeDay(current.first,current.passTime);
    el('name').textContent=current.name+' · '+current.passTime.slice(0,10);
    el('permalink').href=urlFor(current);
    el('result').textContent=timing.days===0?'First observation and encounter on the same calendar day':
      'First observation '+fmt(Math.abs(timing.days),0)+' calendar '+(Math.abs(timing.days)===1?'day':'days')+' '+timing.kind.toLowerCase()+' the encounter';
    const account=accounts[key(current)];
    el('evidence').textContent=account?.detail || 'No separate discovery account has been reviewed for this pass. The earliest measurement may have been recognized later.';
    el('discovery-report').hidden=!account;
    if(account) source('discovery-report',account.source);
    const distance=km(current.distance);
    const limit=Math.max(30000,Math.ceil(km(current.high)/10000)*10000);
    el('distance').textContent=fmt(distance,0)+' km from Earth’s centre · '+fmt(distance/6371,2)+' Earth radii';
    el('earth').style.width=(6371/limit*100)+'%';
    el('range').style.left=(km(current.low)/limit*100)+'%';
    el('range').style.width=(km(current.high-current.low)/limit*100)+'%';
    el('marker').style.left=(distance/limit*100)+'%';
    el('limit').textContent=fmt(limit,0)+' km';
    table('facts',['Record','Published value'],[
      ['Closest approach to Earth (TDB)',current.passTime.replace('T',' ')],
      ['Time uncertainty (JPL, ±)',current.timeUncertainty],['First observation used for orbit',current.first],
      ['Discovery date in SBDB',current.discovery??'Unreported'],['Orbit solution date (JPL)',current.solution],
      ['Nominal distance, centre to centre',fmt(distance,0)+' km'],
      ['3σ distance range',fmt(km(current.low),0)+'–'+fmt(km(current.high),0)+' km'],
      ['Relative speed at encounter',fmt(current.speed,2)+' km/s']]);
    source('cad',current.cad);source('orbit',current.orbit);
  }
  function filter(selected){
    const items=selectRows(data.rows,{
      query:el('query').value,kind:el('kind').value,order:el('order').value,reviewed:el('reviewed').checked
    },accounts);
    const counts={'Before':0,'Same day':0,'After':0};
    for(const row of items) counts[relativeDay(row.first,row.passTime).kind]++;
    el('breakdown').textContent=items.length
      ? 'Earliest measurement in the current orbit for the selected passes · '+counts.Before+' before · '+
        counts['Same day']+' on the same day · '+counts.After+' after. An old image can enter the orbit years after observers took it.'
      : 'No passes match these filters.';
    el('matches').textContent=items.length ? items.length+' of '+data.count+' passes.' : 'No matching passes. Try a shorter search or reset the filters.';
    if(items.length){
      const jump=document.createElement('a');
      jump.href='#compare';
      jump.textContent='Compare these passes ↓';
      el('matches').append(' ',jump);
    }
    options('object',items.map(r=>[key(r),r.name+' · '+r.passTime.slice(0,10)]),selected);
    el('object').disabled=!items.length;
    table('rows',['Asteroid','Pass (TDB)','Distance (km)','Speed (km/s)','First observation','Observation vs pass','Discovery vs pass'],items.map(r=>[r.name,r.passTime.slice(0,10),fmt(km(r.distance),0),fmt(r.speed,2),r.first,relativeDay(r.first,r.passTime).kind,accounts[key(r)]?.timing ?? 'Unreviewed']));
    el('rows').querySelectorAll('tbody tr').forEach((tr,i)=>{
      const row=items[i], link=document.createElement('a');
      link.href=urlFor(row);
      link.textContent=row.name;
      link.dataset.key=key(row);
      link.setAttribute('aria-label','Open '+row.name+' on '+row.passTime.slice(0,10));
      link.onclick=event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
        event.preventDefault();
        el('object').value=key(row);
        show();
        el('name').focus({preventScroll:true});
        el('pass').scrollIntoView();
      };
      tr.cells[0].replaceChildren(link);
    });
    show();
  }
  el('kind').onchange=el('order').onchange=el('reviewed').onchange=el('query').oninput=()=>filter();
  el('object').onchange=show;
  el('reset').onclick=()=>{
    el('kind').value='All';
    el('order').value='featured';
    el('reviewed').checked=false;
    el('query').value='';
    filter();
  };
  const selected=new URLSearchParams(location.search).get('pass');
  filter(selected);
  if(selected && location.hash==='#pass') el('pass').scrollIntoView();
});
