import { z } from "zod";
export const FOLLOW_UP_DAYS = 1;
export const STALE_OPPORTUNITY_DAYS = 7;
const DAY = 86_400_000;
export type Activity = { id: string; entity_type: string; entity_id: string; kind: string; subject: string | null; body: string | null; due_at: string | null; completed_at: string | null; created_at: string };
export const activityInput = z.discriminatedUnion("kind", [
  z.object({kind:z.literal("contact"),person:z.string().uuid(),subject:z.string().trim().min(1).max(120),body:z.string().trim().max(5000)}).strict(),
  z.object({kind:z.literal("task"),person:z.string().uuid(),subject:z.string().trim().min(1).max(120),body:z.string().trim().max(5000),due_at:z.string().datetime({offset:true})}).strict(),
  z.object({kind:z.literal("complete"),id:z.string().uuid()}).strict(),
]);
export function customerFollowUp(person: {id:string;created_at:string}, activities: Activity[], now: number) {
  const contacts = activities.filter(a=>a.entity_type==="people"&&a.entity_id===person.id&&a.kind==="contact"&&a.completed_at);
  const last = contacts.reduce<string|null>((latest,a)=>!latest||Date.parse(a.completed_at!)>Date.parse(latest)?a.completed_at:latest,null);
  const tasks = activities.filter(a=>a.entity_type==="people"&&a.entity_id===person.id&&a.kind==="task"&&!a.completed_at).sort((a,b)=>Date.parse(a.due_at??"")-Date.parse(b.due_at??""));
  const due = Date.parse(last??person.created_at)+FOLLOW_UP_DAYS*DAY;
  return {lastContact:last,needsReturn:now>=due,next:tasks[0]??null,overdue:tasks.filter(a=>a.due_at&&Date.parse(a.due_at)<=now)};
}
export function isStaleOpportunity(o:{stage_id:string;updated_at:string},stages:{id:string;key:string}[],now:number) {
  const stage=stages.find(s=>s.id===o.stage_id);
  return !!stage&&!['venda_ganha','venda_perdida'].includes(stage.key)&&now-Date.parse(o.updated_at)>=STALE_OPPORTUNITY_DAYS*DAY;
}
export function commercialReport(data:{stages:{id:string;key:string;label:string}[];opportunities:{stage_id:string;amount_cents:number}[];proposals:{status:string;total_cents:number}[];conversations:{status:string}[]}) {
  const stages=data.stages.map(s=>({...s,count:data.opportunities.filter(o=>o.stage_id===s.id).length,amount:data.opportunities.filter(o=>o.stage_id===s.id).reduce((v,o)=>v+o.amount_cents,0)}));
  return {stages,openAmount:stages.filter(s=>!['venda_ganha','venda_perdida'].includes(s.key)).reduce((v,s)=>v+s.amount,0),pendingProposals:data.proposals.filter(p=>!['accepted','rejected','cancelled','expired'].includes(p.status)),openService:data.conversations.filter(c=>c.status!=="closed").length};
}
