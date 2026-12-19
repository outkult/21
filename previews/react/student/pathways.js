// Follow the released figure's own paths. Each tuple selects a role,
// subpath and optional time window, so branches can run concurrently.
export function pathways(id,figure){
  const paths=role=>figure.paths.filter(p=>p.role===role).flatMap(p=>p.d.split(/(?=M)/).filter(s=>s.trim()))
  const a=paths('accent'),v=paths('vein'),r=paths('artery'),k=paths('ink')
  switch(id){
    case '3.18':return [[a[0],0,.38],[a[1],.38,1]]
    case '3.20':case '3.34':return [[a[0]]]
    case '3.33':return [[a[0],0,.88],['M197 77 V182',.88,1]]
    case '5.3':return [[a[0],0,.1],[a[1],.1,.28],[a[2],.28,.4],[a[3],.4,.78],[a[4],.52,.78],
      ...[5,6,7,8,9,10].map(i=>[a[i],(i===5||i===8) ? .78 : .89,1])]
    case '5.4':return [v[0],v[2],k[2],r[0],r[2],r[4],k[5],v[4]].map((d,i)=>[d,i/8,(i+1)/8,i===6])
    case '5.20':return [[v[0],0,.5],[v[1],0,.5],[v[2],.5,1],[v[3],.8,1]]
    case '5.31':return [[a[0]],[a[2],.7,1]]
    case '6.17':return [[a[2],0,.23],[a[3],0,.23],[a[6],.23,.42],[a[7],.42,.64],
      [a[9],.64,.8],[a[10],.8,1],[a[11],.8,1],[a[12],.8,1]]
    case '6.26':return [[a[0]],[a[1]],[v[0]],[v[1],0,.65],[v[2],.65,1]]
    case '6.27':return [[v[0]]]
    case '14':return [[a[0]]]
    default:return []
  }
}

export function progress(value,start=0,end=1,reverse=false){
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)))
  return reverse?1-t:t
}

export function shorten(figure,amount){
  // The two Z discs and thin filaments move inwards. Thick filaments
  // keep their length and position. Move the origins of the guide lines too.
  const shift=amount*12
  const paths=figure.paths.map((path,i)=>{
    if(i<=5)return {...path,d:path.d.replace(/M16 /,'M'+(16+shift)+' ').replace(/M127 /,'M'+(127-shift)+' ')}
    if(i===11||i===12)return {...path,d:path.d.replace(/^M(\d+)/,(_,x)=>'M'+(Number(x)-shift))}
    return path
  })
  return {...figure,paths}
}

export function cycleProgress(value,elapsed){
  return (value+elapsed/4800)%1
}
