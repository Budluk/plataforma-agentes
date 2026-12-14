import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Pencil, Eye, Play, Pause, Music2 } from "lucide-react";
import { runMusic } from "@/lib/api/agents.functions";
import { Outcome } from "@/components/console";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/core/pageHead";
import { firstChord, isChordLine, transposeChord, transposeSheet } from "@/lib/core/chords";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/musica")({
  head: () => pageHead("Música — CentralIA", "Cifras com troca de tom, rolagem automática e ferramentas de acordes."),
  component: Musica,
});

const SAMPLE = `[Intro] C  G  Am  F

[Primeira parte]
C                G
  Escreva aqui a letra da música
Am               F
  com os acordes logo acima de cada sílaba

[Refrão]
F        G         C
  Troque o tom nos botões ao lado
F        G         C
  e o violão acompanha`;

function Musica() {
  const [title, setTitle] = useState("Minha música");
  const [artist, setArtist] = useState("Artista");
  const [sheet, setSheet] = useState(SAMPLE);
  const [shift, setShift] = useState(0);
  const [size, setSize] = useState(16);
  const [editing, setEditing] = useState(false);
  const [scroll, setScroll] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scroll) return;
    const id = window.setInterval(() => window.scrollBy({ top: 1 }), 60);
    return () => window.clearInterval(id);
  }, [scroll]);

  const shown = transposeSheet(sheet, shift);
  const key = firstChord(sheet);
  const chords = [...new Set(shown.split("\n").filter(isChordLine).flatMap((l) => l.trim().split(/\s+/)))];

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_20rem]">
      <article className="min-w-0">
        <header className="mb-6 border-b border-border pb-5">
          <p className="eyebrow mb-2">cifra</p>
          {editing ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label htmlFor="title">Música</Label><Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div className="space-y-1"><Label htmlFor="artist">Artista</Label><Input id="artist" value={artist} onChange={(e) => setArtist(e.target.value)} /></div>
            </div>
          ) : (
            <><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1><p className="mt-1 text-lg text-primary">{artist}</p></>
          )}
        </header>

        <div className="sticky top-16 z-10 -mx-1 mb-6 flex flex-wrap items-center gap-2 border-b border-border bg-background/95 px-1 py-3 backdrop-blur">
          <ToolGroup label="Tom">
            <Button size="icon" variant="outline" aria-label="Meio tom abaixo" onClick={() => setShift(shift - 1)}><Minus /></Button>
            <span className="readout min-w-12 text-center text-lg font-semibold text-primary">{key ? transposeChord(key, shift) : "—"}</span>
            <Button size="icon" variant="outline" aria-label="Meio tom acima" onClick={() => setShift(shift + 1)}><Plus /></Button>
            {shift ? <Button size="sm" variant="ghost" onClick={() => setShift(0)}>Tom original</Button> : null}
          </ToolGroup>
          <ToolGroup label="Texto">
            <Button size="icon" variant="outline" aria-label="Diminuir texto" onClick={() => setSize(Math.max(12, size - 2))}>A-</Button>
            <Button size="icon" variant="outline" aria-label="Aumentar texto" onClick={() => setSize(Math.min(28, size + 2))}>A+</Button>
          </ToolGroup>
          <Button variant={scroll ? "signal" : "outline"} onClick={() => setScroll(!scroll)}>{scroll ? <Pause /> : <Play />}Rolagem</Button>
          <Button variant="outline" onClick={() => { setEditing(!editing); setScroll(false); }}>{editing ? <><Eye />Ver cifra</> : <><Pencil />Editar</>}</Button>
        </div>

        {editing ? (
          <div className="space-y-2">
            <Label htmlFor="sheet">Cifra (acordes numa linha, letra na linha de baixo)</Label>
            <Textarea id="sheet" rows={20} className="readout text-sm" value={sheet} onChange={(e) => setSheet(e.target.value)} />
          </div>
        ) : (
          <div ref={sheetRef} className="overflow-x-auto pb-10">
            <pre className="readout leading-relaxed" style={{ fontSize: size }}>
              {shown.split("\n").map((line, i) => (
                <div key={i} className={cn(isChordLine(line) && "font-semibold text-primary", /^\[.*\]/.test(line.trim()) && "mt-4 font-semibold text-muted-foreground")}>{line || " "}</div>
              ))}
            </pre>
          </div>
        )}
      </article>

      <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
        <section className="panel p-4">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Music2 className="size-4 text-primary" />Acordes desta cifra</h2>
          {chords.length ? <ul className="flex flex-wrap gap-2">{chords.map((c) => <li key={c} className="readout rounded-md border border-border bg-secondary px-3 py-1.5 font-semibold text-primary">{c}</li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhum acorde encontrado.</p>}
        </section>
        <MidiTools />
      </aside>
    </div>
  );
}

function ToolGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1"><span className="mr-1 text-xs font-medium text-muted-foreground">{label}</span>{children}</div>;
}

function MidiTools() {
  const music = useServerFn(runMusic);
  const [action, setAction] = useState<"identify_chord" | "transpose" | "tab">("identify_chord");
  const [notes, setNotes] = useState("60 64 67");
  const [semitones, setSemitones] = useState("2");
  const [text, setText] = useState("");
  const m = useMutation({ mutationFn: (d: Parameters<typeof music>[0]["data"]) => music({ data: d }) });
  const run = () => m.mutate({ request: { action, notes: notes.split(/[\s,]+/).filter(Boolean).map(Number), semitones: action === "transpose" ? Number(semitones) : 0 } });
  return (
    <section className="panel space-y-4 p-4">
      <div><h2 className="font-semibold">Agente de música</h2><p className="text-xs text-muted-foreground">Descubra acordes, transponha notas ou gere tablatura. Notas MIDI: C4 = 60.</p></div>
      <div className="grid grid-cols-3 gap-1">
        {(["identify_chord", "transpose", "tab"] as const).map((a) => (
          <Button key={a} size="sm" variant={action === a ? "signal" : "outline"} onClick={() => setAction(a)}>{a === "identify_chord" ? "Acorde" : a === "transpose" ? "Transpor" : "Tablatura"}</Button>
        ))}
      </div>
      <div className="space-y-1"><Label htmlFor="notes">Notas MIDI</Label><Input id="notes" className="readout" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
      {action === "transpose" ? <div className="space-y-1"><Label htmlFor="semi">Semitons</Label><Input id="semi" className="readout" value={semitones} onChange={(e) => setSemitones(e.target.value)} /></div> : null}
      <Button className="w-full" variant="signal" onClick={run} disabled={m.isPending}>{m.isPending ? "Calculando…" : "Calcular"}</Button>
      <div className="space-y-2 border-t border-border pt-4">
        <Label htmlFor="music-text">Ou pergunte</Label>
        <Textarea id="music-text" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: que acorde é 60 64 67?" />
        <Button size="sm" variant="outline" disabled={m.isPending || !text.trim()} onClick={() => m.mutate({ text })}>Enviar</Button>
      </div>
      {m.error ? <p className="text-sm text-destructive">{(m.error as Error).message}</p> : null}
      <Outcome result={m.data} />
    </section>
  );
}
