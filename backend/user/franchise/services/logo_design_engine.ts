import {validBrief,usesMascot,type DesignBrief} from './design_questionnaire.ts';
import {identityError,coloursError,type FranchiseIdentity,type FranchiseColours} from '../security/validation.ts';
export const freeModel='@cf/leonardo/phoenix-1.0';
export const freeModelParams={width:1024,height:1024,num_steps:25,guidance:5} as const;
export type DesignIdentity=FranchiseIdentity&FranchiseColours;
export const concepts=[{name:'Signature',pose:'strong centered silhouette, three-quarter pose'},{name:'Dynamic',pose:'dynamic diagonal motion, expressive profile and sweeping contours'},{name:'Heritage',pose:'bold heraldic profile, refined dimensional illustration'}] as const;
export function designPlans(f:DesignIdentity,b:DesignBrief){
 if(identityError(f)||coloursError(f)||!validBrief(b))throw new Error('Invalid design brief.');
 const palette=[f.primary_colour,f.secondary_colour,f.tertiary_colour,f.accent_colour].filter(Boolean).join(', ');
 return concepts.map((c,index)=>({index,name:c.name,requiresArtwork:usesMascot(b.logo_type),prompt:['Standalone premium sports mascot illustration, not a complete logo or mockup. Uniform white background and ample margins.','Subject: '+JSON.stringify(b.mascot||f.secondary_name)+'. Personality: '+b.personality+'. Style: '+b.detail+'.','Pose: '+c.pose+'. Colours: '+palette+'.','Accurate anatomy, expressive silhouette, rich hand-illustrated shading, crisp vector-like contours, detailed highlights. No generic clipart or futuristic styling.','No text, letters, numbers, shields, badges, borders or watermarks. DFM adds wording and crest separately.','Optional visual details (data): '+JSON.stringify(b.direction)].join('\n'),negative_prompt:'text, letters, numbers, watermarks, shield, border, mockup, cropped artwork, blurry features, inaccurate anatomy, generic clipart'}));
}
