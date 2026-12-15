import { useEffect,useState } from 'react';
import { AuthLayout,Feedback,useTask } from '../components/auth_layout';
import { loadStep,saveFranchise } from '../services/franchise_service';
import { identityError } from '../security/validation';
import { go,paths } from '../security/auth_guard';
export function FranchiseIdentityPage(){
  const [location,setLocation]=useState('');const [mascot,setMascot]=useState('');const [abbr,setAbbr]=useState('');const [ready,setReady]=useState(false);const task=useTask();
  useEffect(()=>{void task.run(async()=>{const f=await loadStep(paths.identity);if(!f)return;setLocation(f.primary_name??'');setMascot(f.secondary_name??'');setAbbr(f.abbreviation??'');setReady(true);});},[]);
  return <AuthLayout title="Franchise identity" subtitle="Choose your location, mascot and abbreviation.">
    {ready&&<form onSubmit={e=>task.submit(e,async()=>{const input={primary_name:location.trim(),secondary_name:mascot.trim(),abbreviation:abbr};const error=identityError(input);if(error)throw new Error(error);await saveFranchise(input);go(paths.colours);})}>
      <label htmlFor="franchise-location">Franchise Primary Name (Location)</label><input id="franchise-location" required maxLength={60} value={location} onChange={e=>setLocation(e.target.value)}/>
      <label htmlFor="franchise-mascot">Franchise Secondary Name (Mascot)</label><input id="franchise-mascot" required maxLength={60} value={mascot} onChange={e=>setMascot(e.target.value)}/>
      <label htmlFor="franchise-abbr">Franchise Abbreviation</label><input id="franchise-abbr" required minLength={3} maxLength={4} pattern="[A-Z]{3,4}" value={abbr} onChange={e=>setAbbr(e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4))}/>
      <p className="hint">3–4 letters only.</p><button disabled={task.busy}>Continue to colours</button>
    </form>}<Feedback error={task.error}/><a className="action secondary" href={paths.security}>Back</a>
  </AuthLayout>;
}
