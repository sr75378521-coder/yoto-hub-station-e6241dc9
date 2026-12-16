import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, FileDown, Loader2, Music, Printer } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { ConnectYotoCard } from "@/components/app/ConnectYotoCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  CARDS_PER_SHEET,
  assertPrintableSelection,
  type PaperSize,
} from "@/lib/card-labels/layout";
import { createCardLabelPdf, type CardLabelData } from "@/lib/card-labels/create-card-label-pdf";
import {
  getPlaylistArtworkData,
  getPlaylistDetails,
  getPlaylistsData,
} from "@/lib/players.functions";

export const Route = createFileRoute("/_authenticated/card-labels")({
  head: () => ({
    meta: [
      { title: "Printable Card Labels · Yoto Control Center" },
      {
        name: "description",
        content: "Turn Yoto playlists into print-ready MYO card artwork and tracklist sheets.",
      },
      { property: "og:title", content: "Printable Card Labels · Yoto Control Center" },
      {
        property: "og:description",
        content: "Create correctly sized MYO card fronts and tracklist backs as a printable PDF.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardLabelsPage,
});

function CardLabelsPage() {
  const fetchPlaylists = useServerFn(getPlaylistsData);
  const fetchDetails = useServerFn(getPlaylistDetails);
  const fetchArtwork = useServerFn(getPlaylistArtworkData);
  const { data, isLoading } = useQuery({
    queryKey: ["playlists"],
    queryFn: () => fetchPlaylists(),
    staleTime: 60_000,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [paper, setPaper] = useState<PaperSize>("a4");
  const [includeBacks, setIncludeBacks] = useState(true);
  const [cropGuides, setCropGuides] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  const playlists = useMemo(() => data?.playlists ?? [], [data]);
  const chosen = selected
    .map((id) => playlists.find((playlist) => playlist.playlistId === id))
    .filter((playlist) => playlist !== undefined);

  const toggle = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= CARDS_PER_SHEET) {
        toast.info(`You can print up to ${CARDS_PER_SHEET} cards per sheet`);
        return current;
      }
      return [...current, id];
    });
  };

  const download = async () => {
    try {
      assertPrintableSelection(selected.length);
      setBusy(true);
      const cards: CardLabelData[] = [];
      for (let i = 0; i < chosen.length; i++) {
        const playlist = chosen[i]!;
        setProgress(`Reading ${playlist.name} (${i + 1}/${chosen.length})…`);
        const result = await fetchDetails({ data: { playlistId: playlist.playlistId } });
        const raw = (result.playlist ?? {}) as any;
        const card = raw.card ?? raw;
        const artwork = await fetchArtwork({ data: { playlistId: playlist.playlistId } });
        const chapters = Array.isArray(card.content?.chapters) ? card.content.chapters : [];
        const tracks = chapters.flatMap((chapter: any, chapterIndex: number) => {
          if (Array.isArray(chapter.tracks) && chapter.tracks.length) {
            return chapter.tracks.map(
              (track: any, trackIndex: number) =>
                track.title ?? chapter.title ?? `Track ${chapterIndex + trackIndex + 1}`,
            );
          }
          return [chapter.title ?? `Track ${chapterIndex + 1}`];
        });
        cards.push({
          id: playlist.playlistId,
          title: playlist.name,
          artwork: artwork ?? "",
          tracks,
        });
      }
      await createCardLabelPdf(cards, {
        paper,
        includeBacks,
        cropGuides,
        onProgress: (done, total) => setProgress(`Preparing artwork ${done}/${total}…`),
      });
      toast.success("Your printable card sheet is ready");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the PDF");
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  return (
    <AppShell title="Card Labels">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="overflow-hidden rounded-3xl bg-[image:var(--gradient-player)] p-6 sm:p-8">
          <Badge variant="secondary" className="mb-3">
            Print at home
          </Badge>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            From playlist to physical card.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Pick your playlists and download a print-ready PDF with real MYO-sized artwork, optional
            tracklist backs, and cutting guides.
          </p>
        </section>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border p-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading your playlists…
          </div>
        ) : !data?.connected ? (
          <ConnectYotoCard />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>1. Choose your cards</CardTitle>
                    <CardDescription>
                      {selected.length}/{CARDS_PER_SHEET} selected · click a card to add or remove
                      it
                    </CardDescription>
                  </div>
                  {selected.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                      Clear
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {playlists.length === 0 ? (
                  <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                    Create a playlist first, then come back to print its label.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {playlists.map((playlist) => {
                      const isSelected = selected.includes(playlist.playlistId);
                      return (
                        <button
                          key={playlist.playlistId}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggle(playlist.playlistId)}
                          className={`group relative overflow-hidden rounded-2xl border-2 bg-card text-left transition-all hover:-translate-y-0.5 ${
                            isSelected ? "border-primary shadow-md" : "border-border/60"
                          }`}
                        >
                          <div className="aspect-[85.6/54] bg-muted">
                            {playlist.artwork ? (
                              <img
                                src={playlist.artwork}
                                alt=""
                                className="size-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center">
                                <Music className="size-10 text-muted-foreground/50" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <p className="line-clamp-2 text-sm font-semibold">{playlist.name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {playlist.trackCount ?? 0} tracks
                            </p>
                          </div>
                          {isSelected && (
                            <span className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                              <Check className="size-4" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6 lg:sticky lg:top-20">
              <Card>
                <CardHeader>
                  <CardTitle>2. Set up your sheet</CardTitle>
                  <CardDescription>Cards print at exactly 54 × 85.6 mm.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <Label>Paper size</Label>
                    <Select value={paper} onValueChange={(value) => setPaper(value as PaperSize)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="a4">A4 · 210 × 297 mm</SelectItem>
                        <SelectItem value="letter">US Letter · 8.5 × 11 in</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="backs" className="cursor-pointer">
                      Tracklist backs
                      <span className="block text-xs font-normal text-muted-foreground">
                        Adds a second page for each sheet
                      </span>
                    </Label>
                    <Switch id="backs" checked={includeBacks} onCheckedChange={setIncludeBacks} />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor="guides" className="cursor-pointer">
                      Cutting guides
                    </Label>
                    <Switch id="guides" checked={cropGuides} onCheckedChange={setCropGuides} />
                  </div>
                  <Button
                    className="w-full"
                    size="lg"
                    disabled={!selected.length || busy}
                    onClick={() => void download()}
                  >
                    {busy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <FileDown className="size-4" />
                    )}
                    Download printable PDF
                  </Button>
                  {progress && (
                    <p className="text-center text-xs text-muted-foreground">{progress}</p>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-secondary/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Printer className="size-4 text-primary" /> Best results
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs leading-5 text-muted-foreground">
                  <p>
                    Print at <strong className="text-foreground">100% / Actual size</strong>, not
                    “Fit to page”.
                  </p>
                  <p>
                    For backs, use double-sided printing and flip on the long edge. Test on plain
                    paper first.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
