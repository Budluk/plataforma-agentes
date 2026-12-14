import { describe,expect,it } from 'vitest';
import { customerFollowUp,commercialReport,isStaleOpportunity,activityInput,type Activity } from '@/lib/core/followUp';
const person={id:'00000000-0000-4000-8000-000000000001',created_at:'2026-12-01T12:00:00Z'};
const activity:Activity={id:'a',entity_type:'people',entity_id:person.id,kind:'contact',subject:'Contato',body:null,due_at:null,completed_at:'2026-12-10T12:00:00Z',created_at:'2026-12-10T12:00:00Z'};
describe('daily commercial follow-up',()=>{
 it('requires return exactly one day after contact',()=>{expect(customerFollowUp(person,[activity],Date.parse('2026-12-11T11:59:59Z')).needsReturn).toBe(false);expect(customerFollowUp(person,[activity],Date.parse('2026-12-11T12:00:00Z')).needsReturn).toBe(true)});
 it('uses creation when no contact has been recorded',()=>{expect(customerFollowUp(person,[],Date.parse('2026-12-02T12:00:00Z')).needsReturn).toBe(true)});
 it('does not treat a note or task as customer contact',()=>{expect(customerFollowUp(person,[{...activity,kind:'task'}],Date.parse('2026-12-10T13:00:00Z')).lastContact).toBe(null)});
 it('does not mix customers and excludes completed tasks',()=>{expect(customerFollowUp(person,[{...activity,entity_id:'other'},{...activity,kind:'task',due_at:'2026-12-09T12:00:00Z'}],Date.parse('2026-12-10T13:00:00Z')).next).toBe(null)});
 it('counts overdue open tasks',()=>{expect(customerFollowUp(person,[{...activity,kind:'task',completed_at:null,due_at:'2026-12-10T12:00:00Z'}],Date.parse('2026-12-10T12:00:00Z')).overdue).toHaveLength(1)});
 it('marks an open opportunity exactly after seven days',()=>{const o={stage_id:'s',updated_at:'2026-12-01T12:00:00Z'},stages=[{id:'s',key:'negociacao'}];expect(isStaleOpportunity(o,stages,Date.parse('2026-12-08T11:59:59Z'))).toBe(false);expect(isStaleOpportunity(o,stages,Date.parse('2026-12-08T12:00:00Z'))).toBe(true)});
 it('excludes won and lost opportunities from stagnation',()=>{expect(isStaleOpportunity({stage_id:'s',updated_at:person.created_at},[{id:'s',key:'venda_ganha'}],Date.parse('2026-12-10T12:00:00Z'))).toBe(false)});
 it('reports recorded amounts and excludes closed negotiations',()=>{expect(commercialReport({stages:[{id:'a',key:'negociacao',label:'Negociação'},{id:'b',key:'venda_perdida',label:'Perdida'}],opportunities:[{stage_id:'a',amount_cents:1990},{stage_id:'b',amount_cents:1000}],proposals:[{status:'draft',total_cents:1990}],conversations:[{status:'open'},{status:'closed'}]})).toMatchObject({openAmount:1990,openService:1,pendingProposals:[{status:'draft',total_cents:1990}]})});
 it('rejects caller identity and actions that send messages',()=>{expect(activityInput.safeParse({kind:'contact',person:person.id,subject:'Contato',body:'',owner_user_id:'other'}).success).toBe(false);expect(activityInput.safeParse({kind:'send',person:person.id}).success).toBe(false)});
});
