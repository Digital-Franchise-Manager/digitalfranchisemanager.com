import {validBrief,usesMascot,type DesignBrief} from './design_questionnaire.ts';
import {identityError,coloursError,type FranchiseIdentity,type FranchiseColours} from '../security/validation.ts';
export type DesignIdentity=FranchiseIdentity&FranchiseColours;
export const concepts=[{name:'Signature',angle:-12},{name:'Dynamic',angle:-28},{name:'Heritage',angle:8}] as const;
export function designPlans(f:DesignIdentity,b:DesignBrief){
 if(identityError(f)||coloursError(f)||!validBrief(b))throw new Error('Invalid design brief.');
 const subject=(b.mascot+' '+f.secondary_name).toLowerCase();
 const supported=/\bdolphins?\b/.test(subject);
 if(usesMascot(b.logo_type)&&!supported)throw new Error('This internal engine currently supports dolphin mascots only. Other mascots require additional illustration modules.');
 return concepts.map((c,index)=>({index,name:c.name,angle:c.angle,requiresArtwork:usesMascot(b.logo_type),subject:supported?'dolphin':'none'}));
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
