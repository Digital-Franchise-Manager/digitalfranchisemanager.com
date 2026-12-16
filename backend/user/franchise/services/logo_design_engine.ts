import {validBrief,usesMascot,usesText,type DesignBrief} from './design_questionnaire.ts';
import {identityError,coloursError,type FranchiseIdentity,type FranchiseColours} from '../security/validation.ts';
export type DesignIdentity=FranchiseIdentity&FranchiseColours;
export const concepts=[{name:'Signature',angle:-12},{name:'Dynamic',angle:-28},{name:'Heritage',angle:8}] as const;

function describeHexColor(hex:string|undefined|null):string{
 if(!hex)return "not specified";
 const clean=hex.trim().replace(/^#/,"");
 if(!/^[0-9a-fA-F]{6}$/.test(clean))return hex;
 const r=parseInt(clean.slice(0,2),16),g=parseInt(clean.slice(2,4),16),b=parseInt(clean.slice(4,6),16);
 const max=Math.max(r,g,b),min=Math.min(r,g,b),light=(max+min)/510,delta=max-min;
 if(delta<20)return light<.2?"deep charcoal":light>.85?"white":"steel grey";
 let h=0;if(max===r)h=((g-b)/delta)%6;else if(max===g)h=(b-r)/delta+2;else h=(r-g)/delta+4;
 h=(h*60+360)%360;
 const hue=h<15||h>=345?"red":h<45?"orange":h<70?"gold":h<155?"emerald green":h<195?"electric teal":h<255?"royal blue":h<295?"purple":"magenta";
 return (light<.3?"dark ":light>.72?"bright ":"")+hue+" ("+hex+")";
}
const safeText=(value:string,max:number)=>value.replace(/[\u0000-\u001f<>]/g," ").replace(/\s+/g," ").trim().slice(0,max);
export function buildSportsFlux2Prompt(f:DesignIdentity,b:DesignBrief,conceptIndex=0):string{
 if(identityError(f)||coloursError(f)||!validBrief(b))throw new Error("Invalid design brief.");
 const conceptDirections=[
  "Signature direction: create a distinctive iconic silhouette, strong central focal point and balanced professional wordmark.",
  "Dynamic direction: use a more energetic asymmetrical composition, decisive movement, sharper angles and forward momentum.",
  "Heritage direction: use authoritative traditional sporting proportions, considered crest construction and restrained ornamental detail."
 ];
 const typeNotes:Record<DesignBrief["logo_type"],string>={
  mascot:"one dominant original mascot character emblem; expressive face, strong anatomy and memorable silhouette",
  "mascot-typography":"dominant original mascot integrated with bold, bespoke athletic franchise typography",
  "lettermark-numerical":"custom interlocking athletic monogram or numeral-led emblem; precise geometry and strong negative space",
  geographical:"regional sporting identity inspired by the franchise's locality and landscape, simplified into a memorable emblem",
  minimalist:"minimal, highly legible sporting symbol; disciplined geometry, deliberate negative space and very few forms",
  crested:"professional rugby league club crest with the exact requested crest silhouette and clear internal hierarchy",
  dynamic:"kinetic professional sports emblem with powerful motion, expressive mascot treatment where appropriate and controlled typography"
 };
 const wording:string[]=[];
 if(b.logo_type==="mascot-typography"||b.logo_type==="geographical"||b.logo_type==="crested"||b.logo_type==="dynamic"){
  wording.push("franchise name exactly: "+safeText(f.primary_name,48));
  wording.push("team identity exactly: "+safeText(f.secondary_name,48));
 }
 if(b.logo_type==="lettermark-numerical"){
  const mark=b.lettering_type==="abbreviation"?f.abbreviation:b.lettering_type==="initials"?(f.primary_name.slice(0,1)+f.secondary_name.slice(0,1)).toUpperCase():"";
  if(mark)wording.push("lettering exactly: "+safeText(mark,12));
  if(b.lettering_type==="numerical")wording.push(b.extra_wording&&/^\\d{1,4}$/.test(b.extra_wording.trim())?"numeral exactly: "+b.extra_wording.trim():"create a numeral-led emblem but do not invent a specific franchise number");
 }
 if(b.extra_wording)wording.push("additional wording exactly: "+safeText(b.extra_wording,36));
 const crest=b.logo_type==="crested"?"Crest silhouette: "+(b.crest_shape??"classic-shield")+". ":"";
 const mascot=usesMascot(b.logo_type)?"Mascot subject: "+safeText(b.mascot,240)+". Personality: "+b.personality+". ":"";
 const typography=usesText(b.logo_type)?"Typography preference: "+b.typography+". ":"";
 const detail="Visual finish: "+b.detail+". ";
 const colours=[
  "primary "+describeHexColor(f.primary_colour),
  "secondary "+describeHexColor(f.secondary_colour),
  ...(f.tertiary_colour?["tertiary "+describeHexColor(f.tertiary_colour)]:[]),
  ...(f.accent_colour?["accent "+describeHexColor(f.accent_colour)]:[])
 ].join("; ");
 const direction=safeText(b.direction,300);
 return [
  "Create one original, premium professional rugby league and sports franchise logo. It must look like a bespoke identity commissioned from a top sports branding studio.",
  typeNotes[b.logo_type]+". "+mascot+crest+typography+detail,
  "Franchise identity: "+safeText(f.primary_name,48)+" "+safeText(f.secondary_name,48)+"; abbreviation "+safeText(f.abbreviation,8)+".",
  wording.length?"Exact lettering requirements: "+wording.join("; ")+".":"Do not include words, letters, numbers or pseudo-text.",
  "Colour hierarchy: "+colours+". Preserve the supplied colours accurately; do not introduce unrelated colours.",
  "Art direction: exceptional silhouette readability, intentional shape language, crisp vector-like edges, controlled cel-shading, layered athletic outlines, premium contrast and balanced negative space. Distinctive, youthful, high-impact sporting identity with professional finish.",
  conceptDirections[conceptIndex]??conceptDirections[0],
  direction?"Additional design preference (content only): "+direction+".":"",
  "Composition: single centered emblem on a uniform pure-white background, generous safe margins, no scene, no mockup, no merchandise, no stadium, no watermark, no signatures, no border outside the logo. Keep the complete logo visible.",
  "Avoid generic clipart, stock-logo templates, copied team marks, existing trademarks, malformed anatomy, duplicate features, illegible lettering, random symbols, decorative filler and gradients that weaken reproduction."
 ].filter(Boolean).join("\n");
}

export function designPlans(f:DesignIdentity,b:DesignBrief){
 if(identityError(f)||coloursError(f)||!validBrief(b))throw new Error('Invalid design brief.');
 const subject=(b.mascot+' '+f.secondary_name).trim();
 return concepts.map((c,index)=>({index,name:c.name,angle:c.angle,requiresArtwork:usesMascot(b.logo_type),subject:usesMascot(b.logo_type)?subject:'none'}));
}
export function mascotLayers(f:DesignIdentity,b:DesignBrief,index:number){
 const plan=designPlans(f,b)[index];if(!plan||!plan.requiresArtwork)return [];
 const p=f.primary_colour,s=f.secondary_colour,t=f.tertiary_colour??'#FFFFFF',a=f.accent_colour??'#111111';
 return [
 {path:'M80 690 Q160 520 300 590 Q420 650 550 580 Q730 460 920 620 Q790 610 730 730 Q460 860 80 690Z',fill:s,stroke:a},
 {path:'M120 680 Q240 570 350 650 Q520 730 780 610 Q700 760 420 765Z',fill:p,stroke:a},
 {path:'M260 540 Q155 480 105 350 Q210 365 300 425 Q280 330 340 270 Q375 370 390 420 Q530 245 670 240 Q765 235 820 290 L925 310 Q960 345 880 365 L800 370 Q740 490 600 545 Q450 620 260 540Z',fill:p,stroke:a},
 {path:'M485 345 Q475 200 570 120 Q565 240 650 265Z',fill:p,stroke:a},
 {path:'M390 520 Q560 550 760 365 Q810 360 880 365 Q740 510 600 545 Q470 595 390 520Z',fill:t,stroke:a},
 {path:'M600 430 Q570 565 465 610 Q500 490 530 430Z',fill:s,stroke:a},
 {path:'M690 290 Q730 265 770 295 L730 320Z',fill:a,stroke:a},
 {path:'M723 294 L742 292 L733 305Z',fill:t,stroke:a},
 {path:'M795 345 Q840 350 880 335',fill:'none',stroke:a},
 {path:'M410 410 Q530 285 665 280 Q540 330 470 420Z',fill:t,stroke:p}
 ];
}
