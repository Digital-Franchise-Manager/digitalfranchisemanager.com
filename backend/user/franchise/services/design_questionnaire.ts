export const logoTypes=['mascot-wordmark','lettermark','wordmark','mascot','minimalist'] as const;
export const crestShapes=['automatic','shield','round','diamond','hexagon','traditional'] as const;
export const personalities=['Aggressive','Powerful','Proud and courageous','Friendly but competitive','Traditional','AI Choice'] as const;
export const details=['Highly detailed','Modern sporting illustration','Traditional heritage','Clean and simplified','AI Choice'] as const;
export const typographyChoices=['Bold sporting','Angular athletic','Traditional collegiate','Custom script','Modern clean','AI Choice'] as const;
export type DesignBrief={logo_type:typeof logoTypes[number];crest:boolean;crest_shape:typeof crestShapes[number]|null;mascot:string;personality:typeof personalities[number];detail:typeof details[number];typography:typeof typographyChoices[number];extra_wording:string;direction:string};
export const usesMascot=(t:DesignBrief['logo_type'])=>['mascot-wordmark','mascot','minimalist'].includes(t);
export const usesText=(t:DesignBrief['logo_type'])=>t!=='mascot';
export const defaultBrief=(mascot=''):DesignBrief=>({logo_type:'mascot-wordmark',crest:false,crest_shape:null,mascot,personality:'AI Choice',detail:'Modern sporting illustration',typography:'AI Choice',extra_wording:'',direction:''});
export function normalizeBrief(b:DesignBrief):DesignBrief{return {...b,crest_shape:b.crest?(b.crest_shape??'automatic'):null,mascot:usesMascot(b.logo_type)?b.mascot.trim():'',personality:usesMascot(b.logo_type)?b.personality:'AI Choice',typography:usesText(b.logo_type)?b.typography:'AI Choice',extra_wording:usesText(b.logo_type)?b.extra_wording.trim():'',direction:b.direction.trim()};}
export function validBrief(value:unknown):value is DesignBrief{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;const b=value as DesignBrief;
 return Object.keys(b).length===9&&logoTypes.includes(b.logo_type)&&typeof b.crest==='boolean'&&(b.crest?b.crest_shape!==null&&crestShapes.includes(b.crest_shape):b.crest_shape===null)&&typeof b.mascot==='string'&&b.mascot.length<=240&&(!usesMascot(b.logo_type)||b.mascot.trim().length>0)&&personalities.includes(b.personality)&&details.includes(b.detail)&&typographyChoices.includes(b.typography)&&typeof b.extra_wording==='string'&&b.extra_wording.length<=36&&typeof b.direction==='string'&&b.direction.length<=300;
}
export const maxImages=3;
export const remainingImages=(used:number)=>Math.max(0,maxImages-Math.max(0,Math.floor(used)));
