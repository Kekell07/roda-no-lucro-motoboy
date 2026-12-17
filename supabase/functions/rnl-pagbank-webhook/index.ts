import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const json = (data: unknown, status=200) => new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json"}});
Deno.serve(async (req: Request) => {
  if(req.method!=="POST") return json({error:"Método não permitido."},405);
  try {
    const url=Deno.env.get("SUPABASE_URL")!;
    const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";
    const pagbankToken=Deno.env.get("PAGBANK_ACCESS_TOKEN");
    if(!serviceKey||!pagbankToken) return json({error:"Configuração ausente."},503);
    const payload=await req.json().catch(()=>({}));
    const orderId=payload.id||payload.order?.id||payload.data?.id;
    if(typeof orderId!=="string"||!orderId.startsWith("ORDE_")) return json({received:true,ignored:true});
    const provider=await fetch("https://sandbox.api.pagseguro.com/orders/"+encodeURIComponent(orderId),{headers:{Authorization:"Bearer "+pagbankToken,Accept:"application/json"}});
    if(!provider.ok) return json({error:"Não foi possível validar o pedido."},502);
    const order=await provider.json(), ref=order.reference_id;
    const charge=(order.charges||[]).find((c:any)=>c.status==="PAID");
    if(!ref||!charge||Number(charge.amount?.value)!==1490||charge.amount?.currency!=="BRL") return json({received:true,paid:false});
    const admin:Record<string,string>={apikey:serviceKey,"Content-Type":"application/json"};
    if(!serviceKey.startsWith("sb_secret_")) admin.Authorization="Bearer "+serviceKey;
    const lookup=await fetch(url+"/rest/v1/rnl_pix_payments?id=eq."+encodeURIComponent(ref)+"&provider_order_id=eq."+encodeURIComponent(orderId)+"&select=id,user_id,status,amount_minor,currency",{headers:admin});
    if(!lookup.ok) throw new Error("Falha ao localizar pagamento.");
    const payment=(await lookup.json())?.[0];
    if(!payment||payment.amount_minor!==1490||payment.currency!=="BRL") return json({received:true,paid:false,ignored:true});
    const paidAt=charge.paid_at||new Date().toISOString();
    if(payment.status!=="paid"){
      const update=await fetch(url+"/rest/v1/rnl_pix_payments?id=eq."+encodeURIComponent(payment.id),{method:"PATCH",headers:admin,body:JSON.stringify({status:"paid",paid_at:paidAt})});
      if(!update.ok) throw new Error("Falha ao atualizar pagamento.");
    }
    const entitlement=await fetch(url+"/rest/v1/rnl_entitlements",{method:"POST",headers:{...admin,Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({user_id:payment.user_id,premium_active:true,source_payment_id:payment.id,granted_at:paidAt,updated_at:new Date().toISOString()})});
    if(!entitlement.ok) throw new Error("Falha ao liberar Premium.");
    return json({received:true,paid:true});
  } catch(error) { console.error("rnl-pagbank-webhook",error); return json({error:"Falha ao processar notificação."},500); }
});