import {accounts} from './accounts.mjs?v=3';
import {el,fmt,options,source,table,start} from './ui.mjs?v=2';
import {relativeDay,km,key,selectRows,examples} from './model.mjs?v=3';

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
  const date = value => new Date(value.slice(0,10)+'T00:00:00Z').toLocaleDateString('en-CA',
    {year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  const passLink = row => {
    const a=document.createElement('a');
    a.href=urlFor(row);
    a.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||a.search!==location.search) return;
      el('reset').click();
      filter(key(row));
      el('name').focus({preventScroll:true});
    };
    a.textContent=row.name+' · '+date(row.passTime);
    return a;
  };
  for (const [question,row] of examples(data.rows,accounts)) {
    const a=passLink(row), label=document.createElement('strong');
    label.textContent=question;
    a.prepend(label);
    el('examples').append(a);
  }
  el('examples').hidden=!el('examples').childElementCount;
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
    el('verdict').textContent=account
      ? account.timing==='Before' ? 'Discovered before closest approach' : 'Discovered after closest approach'
      : 'We haven’t checked the discovery timing for this pass';
    el('evidence').textContent=account?.detail || 'Flyby Files has no reviewed discovery account for this pass. The orbit record below shows when someone made a measurement.';
    el('first-date').textContent=date(current.first);
    el('pass-date').textContent=date(current.passTime);
    el('meaning').textContent=timing.days===0
      ? 'The dates alone cannot tell us which happened first.' + (account ? ' The published account above gives the order.' : '')
      : timing.days<0
        ? 'Astronomers can use an earlier image to refine an orbit after discovery. This gap alone tells us nothing about how much warning they had.'
        : 'The earliest measurement in this orbit came after the pass. The discovery account, when available, tells us when observers recognized the asteroid.';
    const others=data.rows.filter(row=>row.name===current.name && key(row)!==key(current));
    el('other-passes').hidden=!others.length;
    el('other-passes').replaceChildren('Other passes by this asteroid');
    for(const row of others) el('other-passes').append(' · ',passLink(row));
    el('discovery-report').hidden=!account;
    if(account) source('discovery-report',account.source);
    const distance=km(current.distance);
    const limit=Math.max(30000,Math.ceil(km(current.high)/10000)*10000);
    el('height').textContent='About '+fmt(distance-6371,0)+' km above Earth’s surface at closest approach. Subtract Earth’s average radius (6,371 km) from the centre-to-centre distance for this estimate.';
    el('distance').textContent=fmt(distance,0)+' km from Earth’s centre · '+fmt(distance/6371,2)+' Earth radii';
    el('earth').style.width=(6371/limit*100)+'%';
    el('range').style.left=(km(current.low)/limit*100)+'%';
    el('range').style.width=(km(current.high-current.low)/limit*100)+'%';
    el('marker').style.left=(distance/limit*100)+'%';
    el('limit').textContent=fmt(limit,0)+' km';
    table('facts',['Record','Published value'],[
      ['Closest approach to Earth (TDB)',current.passTime.replace('T',' ')],
      ['Time uncertainty (JPL, ±)',current.timeUncertainty],['First observation used for orbit',current.first],
      ['Discovery date in SBDB',current.discovery??'No date in this field'],['Orbit solution date (JPL)',current.solution],
      ['Nominal distance, centre to centre',fmt(distance,0)+' km'],
      ['JPL distance uncertainty range (3σ)',fmt(km(current.low),0)+'–'+fmt(km(current.high),0)+' km'],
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
    table('rows',['Asteroid','Pass (TDB)','Distance (km)','Speed (km/s)','Earliest measurement','Measurement vs pass','Discovery vs pass'],items.map(r=>[r.name,r.passTime.slice(0,10),fmt(km(r.distance),0),fmt(r.speed,2),r.first,relativeDay(r.first,r.passTime).kind,accounts[key(r)]?.timing ?? 'Unreviewed']));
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
  if(selected && location.hash==='#pass' && el('object').value===selected){
    el('name').focus({preventScroll:true});
    el('pass').scrollIntoView();
  }
});
