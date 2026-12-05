export function relativeDay(first,passTime){
  const days=Math.round((Date.parse(first+'T00:00:00Z')-Date.parse(passTime.slice(0,10)+'T00:00:00Z'))/86400000);
  return {days,kind:days===0?'Same day':days<0?'Before':'After'};
}
export const km=au=>au*149597870.7;

// A returning asteroid can have multiple passes. Keep each account tied to its date.
export const key = row => row.name + '@' + row.passTime.slice(0,10);
export const compact = value => value.toLowerCase().replace(/\s/g,'');
export function selectRows(rows,{query,kind,order,reviewed},accounts){
  const selected = rows.filter(row =>
    compact(row.name+' '+row.passTime.slice(0,10)).includes(compact(query)) &&
    (kind==='All' || relativeDay(row.first,row.passTime).kind===kind) &&
    (!reviewed || Object.hasOwn(accounts,key(row))));
  if(order==='near') selected.sort((a,b)=>a.distance-b.distance);
  if(order==='new') selected.sort((a,b)=>b.passTime.localeCompare(a.passTime));
  if(order==='fast') selected.sort((a,b)=>b.speed-a.speed);
  return selected;
}
