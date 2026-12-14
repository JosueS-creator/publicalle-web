import { useState } from "react";
import { CheckCircle2, FileText, XCircle } from "lucide-react";
import { sb } from "../supabase";
import { fecha } from "../labels";
import { Badge, Btn, Card, Empty, ErrorBox, Loading, OkBox, must, useAsync } from "../ui";

type Concepto = { concepto?: string; descripcion?: string | null; cantidad?: number; unidad?: string; precio_unitario?: number; subtotal?: number };
type Cotizacion = {
  id: string; campania_id: string; campania: string; numero: string; version: number; estado: string;
  fecha_emision: string | null; fecha_vencimiento: string | null; moneda: string;
  snapshot: { proyecto?: string; conceptos?: Concepto[]; totales?: { subtotal?: number; descuento_total?: number; impuesto_total?: number; impuesto_porcentaje?: number; total?: number }; condiciones?: string } | null;
  respuesta: { respuesta: "aprobada" | "rechazada"; comentario: string | null; respondido_en: string } | null;
  puede_responder: boolean;
};

const money = (v: number | undefined, moneda: string) =>
  new Intl.NumberFormat("es-HN", { style: "currency", currency: moneda || "HNL" }).format(Number(v ?? 0));

export default function CotizacionesCliente() {
  const { data, error, loading, reload } = useAsync(async () => {
    const raw = must(await sb.rpc("mis_cotizaciones_cliente"));
    return (raw ?? []) as unknown as Cotizacion[];
  }, []);
  const [comentarios, setComentarios] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState("");
  const [ok, setOk] = useState("");

  async function responder(c: Cotizacion, respuesta: "aprobada" | "rechazada") {
    const confirmacion = respuesta === "aprobada"
      ? "¿Confirmas que apruebas esta cotización? El proyecto pasará a la etapa de programación."
      : "¿Confirmas que rechazas esta cotización? El equipo de Publicalle recibirá tu respuesta.";
    if (!window.confirm(confirmacion)) return;
    setBusy(c.id); setErrorAccion(""); setOk("");
    try {
      must(await sb.rpc("responder_cotizacion_cliente", {
        p_cotizacion: c.id, p_respuesta: respuesta, p_comentario: comentarios[c.id] ?? null,
      }));
      setOk(respuesta === "aprobada" ? "Cotización aprobada. El equipo de Publicalle podrá continuar con la programación." : "Respuesta enviada. El equipo de Publicalle dará seguimiento.");
      await reload();
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : "No se pudo registrar la respuesta.");
    } finally { setBusy(null); }
  }

  if (loading) return <Card title="Cotizaciones"><Loading /></Card>;
  if (error) return <Card title="Cotizaciones"><ErrorBox msg={error} /></Card>;
  if (!data?.length) return null;

  return (
    <Card title="Mis cotizaciones" actions={<Badge tone="blue">{data.length} {data.length === 1 ? "cotización" : "cotizaciones"}</Badge>}>
      <ErrorBox msg={errorAccion} /><OkBox msg={ok} />
      <div className="grid gap-4">
        {data.map((c) => {
          const snap = c.snapshot;
          const total = snap?.totales?.total;
          return (
            <article key={c.id} className="rounded-xl bg-white/[0.025] p-4 ring-1 ring-inset ring-line">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{snap?.proyecto || c.campania}</h3>
                  <p className="mt-1 text-xs text-muted">{c.numero} · Versión {c.version} · Emitida {c.fecha_emision ? fecha(c.fecha_emision) : "—"}</p>
                  {c.fecha_vencimiento && <p className="text-xs text-muted">Válida hasta {fecha(c.fecha_vencimiento)}</p>}
                </div>
                {c.respuesta ? <Badge tone={c.respuesta.respuesta === "aprobada" ? "green" : "red"}>{c.respuesta.respuesta === "aprobada" ? "Aprobada" : "Rechazada"}</Badge>
                  : c.puede_responder ? <Badge tone="amber">Esperando tu respuesta</Badge>
                  : <Badge tone="blue">{c.estado === "vencida" ? "Vencida" : "No disponible para respuesta"}</Badge>}
              </div>
              {!!snap?.conceptos?.length && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-sm">
                    <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2">Concepto</th><th className="py-2 text-right">Cant.</th><th className="py-2 text-right">Subtotal</th></tr></thead>
                    <tbody>{snap.conceptos.map((x, i) => <tr key={i} className="border-b border-line/60"><td className="py-2"><p>{x.concepto}</p>{x.descripcion && <p className="text-xs text-muted">{x.descripcion}</p>}</td><td className="py-2 text-right">{x.cantidad} {x.unidad}</td><td className="py-2 text-right">{money(x.subtotal, c.moneda)}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
              {total !== undefined && <div className="mt-3 flex justify-end"><p className="text-right"><span className="block text-xs text-muted">Total cotizado</span><strong className="text-xl">{money(total, c.moneda)}</strong></p></div>}
              {snap?.condiciones && <p className="mt-3 whitespace-pre-line text-xs text-muted">{snap.condiciones}</p>}
              {c.respuesta?.comentario && <p className="mt-3 rounded-lg bg-white/[0.04] p-3 text-sm">Tu comentario: {c.respuesta.comentario}</p>}
              {c.puede_responder && (
                <div className="mt-4 grid gap-3">
                  <label className="grid gap-1 text-sm"><span className="font-medium">Comentario (opcional)</span><textarea maxLength={1500} rows={2} value={comentarios[c.id] ?? ""} onChange={(e) => setComentarios((v) => ({ ...v, [c.id]: e.target.value }))} placeholder="Añade una observación o condición..." className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-brand-green" /></label>
                  <div className="flex flex-wrap gap-2">
                    <Btn loading={busy === c.id} disabled={!!busy} onClick={() => responder(c, "aprobada")} icon={<CheckCircle2 className="size-4" aria-hidden />}>Aprobar cotización</Btn>
                    <Btn variant="secondary" disabled={!!busy} onClick={() => responder(c, "rechazada")} icon={<XCircle className="size-4" aria-hidden />}>Rechazar</Btn>
                  </div>
                </div>
              )}
              {!snap && <p className="mt-3 flex items-center gap-2 text-xs text-muted"><FileText className="size-4" /> Documento no disponible.</p>}
            </article>
          );
        })}
      </div>
    </Card>
  );
}
