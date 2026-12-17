export const logoTypes=['mascot','mascot-typography','lettermark-numerical','geographical','minimalist','crested','dynamic'] as const;
export const letteringTypes=['initials','numerical','abbreviation'] as const;
export const crestShapes=['flat-top','round-top','round-cutout-top-corners','square-cutout-top-corners','classic-shield','angular-shield','circular','hexagonal','diamond','traditional'] as const;
export const personalities=['Aggressive','Powerful','Proud and courageous','Friendly but competitive','Traditional','AI Choice'] as const;
export const details=['Highly detailed','Modern sporting illustration','Traditional heritage','Clean and simplified','AI Choice'] as const;
export const typographyChoices=['Bold sporting','Angular athletic','Traditional collegiate','Custom script','Modern clean','AI Choice'] as const;
export type DesignBrief={
 logo_type:typeof logoTypes[number];
 lettering_type:typeof letteringTypes[number]|null;
 crest:boolean;
 crest_shape:typeof crestShapes[number]|null;
 mascot:string;
 personality:typeof personalities[number];
 detail:typeof details[number];
 typography:typeof typographyChoices[number];
 extra_wording:string;
 direction:string;
};
export const usesMascot=(t:DesignBrief['logo_type'])=>['mascot','mascot-typography','dynamic'].includes(t);
export const usesText=(t:DesignBrief['logo_type'])=>['mascot-typography','lettermark-numerical','geographical','crested','dynamic'].includes(t);
export const defaultBrief=(mascot=''):DesignBrief=>({logo_type:'mascot-typography',lettering_type:null,crest:false,crest_shape:null,mascot,personality:'AI Choice',detail:'Modern sporting illustration',typography:'AI Choice',extra_wording:'',direction:''});
export function normalizeBrief(b:DesignBrief):DesignBrief{
 const crest=b.logo_type==='crested';
 const lettering=b.logo_type==='lettermark-numerical';
 // Build a fresh, fixed-shape object instead of spreading form state. This guarantees
 // the RPC receives only the ten keys accepted by dfm_valid_design_brief().
 return {
  logo_type:b.logo_type,
  lettering_type:lettering?(b.lettering_type??'initials'):null,
  crest,
  crest_shape:crest?(b.crest_shape??'classic-shield'):null,
  mascot:usesMascot(b.logo_type)?b.mascot.trim():'',
  personality:usesMascot(b.logo_type)?b.personality:'AI Choice',
  detail:b.detail,
  typography:usesText(b.logo_type)?b.typography:'AI Choice',
  extra_wording:usesText(b.logo_type)?b.extra_wording.trim():'',
  direction:b.direction.trim()
 };
}
export function validBrief(value:unknown):value is DesignBrief{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const b=value as DesignBrief;
 return Object.keys(b).length===10&&logoTypes.includes(b.logo_type)&&
 (b.logo_type==='crested'?(b.crest===true&&b.crest_shape!==null&&crestShapes.includes(b.crest_shape)):(b.crest===false&&b.crest_shape===null))&&
 (b.logo_type==='lettermark-numerical'?(b.lettering_type!==null&&letteringTypes.includes(b.lettering_type)):(b.lettering_type===null))&&
 typeof b.mascot==='string'&&b.mascot.length<=240&&(!usesMascot(b.logo_type)||b.mascot.trim().length>0)&&
 personalities.includes(b.personality)&&details.includes(b.detail)&&typographyChoices.includes(b.typography)&&
 typeof b.extra_wording==='string'&&b.extra_wording.length<=36&&typeof b.direction==='string'&&b.direction.length<=300;
}
export const maxImages=3;
export const remainingImages=(used:number)=>Math.max(0,maxImages-Math.max(0,Math.floor(used)));
