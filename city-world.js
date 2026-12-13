// Lebanon coastal corridor: Tripoli, Batroun, Byblos, Jounieh, Beirut, Baabda and Sidon.
const DISTRICTS=[
 {name:"Tripoli & Batroun",minZ:0,maxZ:1,height:1.05,palette:0},
 {name:"Byblos",minZ:2,maxZ:2,height:1.12,palette:2},
 {name:"Jounieh Bay",minZ:3,maxZ:4,height:1.2,palette:1},
 {name:"Beirut & Mar Mikhael",minZ:5,maxZ:5,height:1.42,palette:3},
 {name:"Baabda Foothills",minZ:6,maxZ:6,height:1.08,palette:4},
 {name:"Sidon Coast",minZ:7,maxZ:7,height:.98,palette:5}
];
export function createLebanonDistrict(){
 const blocks=[];
 for(let gz=0;gz<8;gz++){const d=DISTRICTS.find(v=>gz>=v.minZ&&gz<=v.maxZ)||DISTRICTS[0];
  for(let gx=0;gx<10;gx++){const seed=gx*17+gz*31+11,inland=gx>6,h=(8+seed%13)*d.height*(inland?1.12:1),style=(gx*5+gz*3+d.palette)%6;
   blocks.push({id:`${gx}-${gz}`,x:gx,z:gz,district:inland&&gz>=3&&gz<=6?"Mount Lebanon Foothills":d.name,height:Math.max(7,h),width:21.2+seed%4*.55,depth:21.2+(seed*3)%4*.55,style,floors:Math.max(2,Math.floor(h/2.7)),balconies:style===0||style===2||style===4,rooftop:seed%3!==0,storefront:gz>3||style===1||style===5});
  }
 }
 return {name:"Lebanon Coastal Highway",districts:DISTRICTS.map(v=>v.name).concat("Mount Lebanon Foothills"),blocks};
}
