import { ArrowUpRight, Gamepad2, Sparkles, Timer, Trophy, QrCode, MonitorPlay } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";

const offers = [
  {
    id: "experience",
    name: "PUBLICALLE EXPERIENCE",
    title: "Experiencias que hacen vivir la marca.",
    description: "Diseñamos activaciones y experiencias presenciales o interactivas alrededor del objetivo de cada anunciante. No vendemos un formato único: construimos la experiencia adecuada para la marca, el público y el presupuesto.",
    points: ["Activaciones BTL y lanzamientos", "Experiencias interactivas y físico-digitales", "Dinámicas, promotores y producción en campo"],
    Icon: Sparkles,
    tag: "Diseño a la medida",
  },
  {
    id: "play",
    name: "PUBLICALLE PLAY",
    title: "Juegos publicitarios listos para activar.",
    description: "Un catálogo de juegos cortos y reutilizables que se personalizan por campaña. La marca y el nombre del anunciante permanecen visibles durante toda la experiencia, especialmente en la pantalla LED P5.",
    points: ["Encuéntralo · Atrapa la Oferta · Memoria Flash", "Rondas breves de menos de 2–3 minutos", "Participación por QR, móvil, LED y animador", "Activaciones diarias y dinámicas tipo torneo"],
    Icon: Gamepad2,
    tag: "Catálogo de juegos",
  },
];

export function CommercialExperiences() {
  return (
    <section aria-labelledby="experiencias-comerciales" className="relative mt-20 border-t border-line pt-20 md:mt-28 md:pt-28">
      <div className="mx-auto max-w-3xl">
        <SectionHeading id="experiencias-comerciales" index="02B" eyebrow="Nuevas experiencias comerciales" title="Más que publicidad: participación y conexión con tu marca." body="Dos líneas comerciales que se integran a la misma campaña, cotización, agenda, ejecución y reporte de Publicalle." align="center" />
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {offers.map(({ id, name, title, description, points, Icon, tag }) => (
          <article key={id} className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-[linear-gradient(145deg,rgb(21_96_200/0.16),rgb(10_19_38/0.96)_55%)] p-7 ring-1 ring-inset ring-line transition-colors hover:ring-brand-green/40 md:p-9">
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-green/10 text-brand-green-light ring-1 ring-inset ring-brand-green/20"><Icon className="size-6" aria-hidden /></span>
              <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs font-semibold text-brand-green-light">{tag}</span>
            </div>
            <p className="type-eyebrow mt-7 text-xs text-muted">{name}</p>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-white md:text-3xl">{title}</h3>
            <p className="mt-4 leading-relaxed text-brand-white/75">{description}</p>
            <ul className="mt-6 grid gap-3">
              {points.map((point) => <li key={point} className="flex items-start gap-2.5 text-sm text-brand-white/85"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-green" aria-hidden />{point}</li>)}
            </ul>
            {id === "play" && <div className="mt-7 grid grid-cols-3 gap-2 border-t border-line pt-5 text-center text-xs text-muted"><span className="grid justify-items-center gap-1"><Timer className="size-4 text-brand-green-light" aria-hidden />Rápido</span><span className="grid justify-items-center gap-1"><QrCode className="size-4 text-brand-green-light" aria-hidden />QR + móvil</span><span className="grid justify-items-center gap-1"><MonitorPlay className="size-4 text-brand-green-light" aria-hidden />LED P5</span></div>}
            <a href="#contacto" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-green-light hover:text-brand-white">Diseñar esta experiencia <ArrowUpRight className="size-4" aria-hidden /></a>
          </article>
        ))}
      </div>
    </section>
  );
}
