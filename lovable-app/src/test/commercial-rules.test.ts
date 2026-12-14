import { describe, expect, it } from "vitest";
import { commercialRecordSchema, parseMoney, validateDocument, attachmentPath, SIGNED_ATTACHMENT_SECONDS, ATTACHMENT_MAX_BYTES, summarizePipeline } from "@/lib/core/commercial";
import { ToolMonitor } from "@/lib/core/toolMonitor";
import { REGISTRY } from "@/lib/core/toolRegistry";
describe("commercial application boundaries",()=>{
  it("stores monetary inputs in integer cents",()=>{expect(parseMoney("19,90")).toBe(1990);expect(()=>parseMoney("19,901")).toThrow();});
  it("does not accept caller ownership or plaintext documents in generic records",()=>{expect(commercialRecordSchema.safeParse({kind:"person",name:"Ana",email:"",owner_user_id:"someone"}).success).toBe(false);expect(commercialRecordSchema.safeParse({kind:"person",name:"Ana",email:"",document:"52998224725"}).success).toBe(false);});
  it("validates CPF checksums",()=>{expect(validateDocument("529.982.247-25").kind).toBe("cpf");expect(()=>validateDocument("52998224726")).toThrow();});
  it("validates CNPJ checksums",()=>{expect(validateDocument("11.222.333/0001-81").kind).toBe("cnpj");expect(()=>validateDocument("11.222.333/0001-82")).toThrow();});
  it("rejects repeated digit documents",()=>{expect(()=>validateDocument("11111111111")).toThrow();});
  it("uses organization/user/file paths and rejects traversal",()=>{const org="00000000-0000-4000-8000-000000000001",user="00000000-0000-4000-8000-000000000002",file="00000000-0000-4000-8000-000000000003";expect(attachmentPath(org,user,file)).toBe(`${org}/${user}/${file}`);expect(()=>attachmentPath(org,user,"../file")).toThrow();});
  it("keeps temporary attachment links short lived",()=>{expect(SIGNED_ATTACHMENT_SECONDS).toBe(60);expect(ATTACHMENT_MAX_BYTES).toBe(10485760);});
  it("summarizes recorded values without inventing payments",()=>{expect(summarizePipeline([{count:2,amount_cents:1990,key:"venda_ganha"},{count:1,amount_cents:500,key:"negociacao"}])).toMatchObject({opportunities:3,amount_cents:2490,won_cents:1990});});
  it("does not accept workflows with execution steps",()=>{expect(commercialRecordSchema.safeParse({kind:"workflow",key:"follow-up",trigger:"lead",steps:["send_whatsapp"]}).success).toBe(false);});
  it("routes the commercial tool through the existing monitor and execution veto",()=>{const entry=Object.entries(REGISTRY).find(([,s])=>s.group==="commercial");if(!entry)throw new Error("registry missing");expect(new ToolMonitor().check({agent:"funnel_agent",tool:entry[0],params:{organization_id:"org"}},[]).allowed).toBe(true);expect(new ToolMonitor().check({agent:"funnel_agent",tool:"send_whatsapp",params:{}},[]).allowed).toBe(false);});
});