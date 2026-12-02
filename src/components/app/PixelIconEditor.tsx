import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Brush,
  Copy,
  Download,
  Eraser,
  Image as ImageIcon,
  ListMusic,
  Loader2,
  Monitor,
  Pipette,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { downloadBlob } from "@/lib/download";
import { getPlaylistsData } from "@/lib/players.functions";
import { uploadIcon } from "@/lib/yoto/icons.functions";
import { applyIconToPlaylist } from "@/lib/yoto/myo.functions";

const SIZE = 16;
const CELLS = SIZE * SIZE;
const EMPTY = "";

const PALETTE = [
  "#ffffff",
  "#c9ced6",
  "#8a929e",
  "#4b5563",
  "#1f2937",
  "#000000",
  "#ff4d4f",
  "#ff7a45",
  "#ffc53d",
  "#ffe58f",
  "#95de64",
  "#52c41a",
  "#13c2c2",
  "#40a9ff",
  "#2f54eb",
  "#9254de",
  "#f759ab",
  "#a0522d",
];

type Frame = string[];

const blankFrame = (): Frame => Array<string>(CELLS).fill(EMPTY);

function frameToPngDataUrl(frame: Frame, scale = 1): string {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE * scale;
  canvas.height = SIZE * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  frame.forEach((color, i) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect((i % SIZE) * scale, Math.floor(i / SIZE) * scale, scale, scale);
  });
  return canvas.toDataURL("image/png");
}

function frameToRgba(frame: Frame): Uint8ClampedArray {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  frame.forEach((color, index) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(index % SIZE, Math.floor(index / SIZE), 1, 1);
  });
  return ctx.getImageData(0, 0, SIZE, SIZE).data;
}

async function imageFileToFrame(file: File): Promise<Frame> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image"));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, SIZE, SIZE);
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    const frame = blankFrame();
    for (let i = 0; i < CELLS; i++) {
      const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
      frame[i] =
        a < 40 ? EMPTY : `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    }
    return frame;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function safeFilename(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-z0-9_-]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "my-icon"
  );
}

export function PixelIconEditor({
  onSaved,
  compact = false,
}: {
  onSaved?: (ref: string) => void;
  compact?: boolean;
}) {
  const qc = useQueryClient();
  const doUploadIcon = useServerFn(uploadIcon);
  const doApplyIcon = useServerFn(applyIconToPlaylist);
  const fetchPlaylists = useServerFn(getPlaylistsData);
  const importRef = useRef<HTMLInputElement>(null);

  const [frames, setFrames] = useState<Frame[]>([blankFrame()]);
  const [history, setHistory] = useState<Frame[][]>([]);
  const [active, setActive] = useState(0);
  const [color, setColor] = useState(PALETTE[10]!);
  const [tool, setTool] = useState<"brush" | "eraser" | "picker">("brush");
  const [name, setName] = useState("my-icon");
  const [saving, setSaving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [fps, setFps] = useState(5);
  const [savedRef, setSavedRef] = useState("");
  const [playlistId, setPlaylistId] = useState("");
  const [applying, setApplying] = useState(false);
  const painting = useRef(false);

  const frame = frames[active] ?? blankFrame();
  const { data: playlistData } = useQuery({
    queryKey: ["playlists"],
    queryFn: () => fetchPlaylists(),
    enabled: Boolean(savedRef),
    staleTime: 60_000,
  });
  const editablePlaylists = (playlistData?.playlists ?? []).filter(
    (playlist) => playlist.isEditable,
  );

  const checkpoint = useCallback(() => {
    setHistory((current) => [...current.slice(-29), frames.map((item) => [...item])]);
  }, [frames]);

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setFrames(previous);
    setHistory((current) => current.slice(0, -1));
    setActive((current) => Math.min(current, previous.length - 1));
  };

  useEffect(() => {
    const up = () => (painting.current = false);
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);

  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const id = setInterval(() => setActive((current) => (current + 1) % frames.length), 1000 / fps);
    return () => clearInterval(id);
  }, [playing, frames.length, fps]);

  const paint = useCallback(
    (index: number) => {
      setFrames((prev) =>
        prev.map((item, frameIndex) => {
          if (frameIndex !== active) return item;
          const next = [...item];
          next[index] = tool === "eraser" ? EMPTY : color;
          return next;
        }),
      );
    },
    [active, color, tool],
  );

  const handleCell = (index: number) => {
    if (tool === "picker") {
      const picked = frame[index];
      if (picked) setColor(picked);
      setTool("brush");
      return;
    }
    checkpoint();
    paint(index);
  };

  const preview = useMemo(() => frameToPngDataUrl(frame, 8), [frame]);

  const handleImport = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const imported = await imageFileToFrame(file);
      checkpoint();
      setFrames((prev) => prev.map((item, index) => (index === active ? imported : item)));
      toast.success("Converted to 16×16 pixel art");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import failed");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      let firstRef = "";
      for (let i = 0; i < frames.length; i++) {
        const dataUrl = frameToPngDataUrl(frames[i]!, 1);
        const blob = await (await fetch(dataUrl)).blob();
        const filename = frames.length > 1 ? `${name}-${i + 1}.png` : `${name}.png`;
        const form = new FormData();
        form.append("file", new File([blob], filename, { type: "image/png" }));
        const result = await doUploadIcon({ data: form });
        if (!result.success || !result.icon) throw new Error(result.error ?? "Couldn't save icon");
        if (i === 0) firstRef = result.icon.ref;
      }
      setSavedRef(firstRef);
      onSaved?.(firstRef);
      toast.success(
        frames.length > 1
          ? `Saved ${frames.length} frames to your Yoto icons`
          : "Saved to your Yoto icons",
      );
      await qc.invalidateQueries({ queryKey: ["yoto-icons"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save icon");
    } finally {
      setSaving(false);
    }
  };

  const downloadPng = async () => {
    const blob = await (await fetch(frameToPngDataUrl(frame, 16))).blob();
    downloadBlob(blob, `${safeFilename(name)}.png`);
  };

  const downloadGif = async () => {
    if (frames.length < 2) {
      await downloadPng();
      return;
    }
    const { GIFEncoder, applyPalette, quantize } = await import("gifenc");
    const gif = GIFEncoder();
    for (const item of frames) {
      const data = frameToRgba(item);
      const palette = quantize(data, 256);
      const indexed = applyPalette(data, palette);
      gif.writeFrame(indexed, SIZE, SIZE, {
        palette,
        delay: Math.round(1000 / fps),
        repeat: 0,
      });
    }
    gif.finish();
    downloadBlob(
      new Blob([gif.bytes() as BlobPart], { type: "image/gif" }),
      `${safeFilename(name)}.gif`,
    );
    toast.success("Animated GIF downloaded");
  };

  const applyToPlaylist = async () => {
    if (!savedRef || !playlistId) return;
    setApplying(true);
    try {
      const result = await doApplyIcon({ data: { cardId: playlistId, iconRef: savedRef } });
      if (!result.success) throw new Error(result.error ?? "Could not update that playlist");
      toast.success(`Icon added to ${result.trackCount ?? 0} tracks`);
      await qc.invalidateQueries({ queryKey: ["playlist-details", playlistId] });
      await qc.invalidateQueries({ queryKey: ["card-edit", playlistId] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update that playlist");
    } finally {
      setApplying(false);
    }
  };

  const tools: { id: typeof tool; label: string; icon: typeof Brush }[] = [
    { id: "brush", label: "Paintbrush", icon: Brush },
    { id: "eraser", label: "Eraser", icon: Eraser },
    { id: "picker", label: "Color picker", icon: Pipette },
  ];

  return (
    <TooltipProvider delayDuration={200}>
      <Card className={compact ? "border-none shadow-none" : undefined}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Brush className="size-4 text-primary" /> Pixel art &amp; animation studio
          </CardTitle>
          <CardDescription>
            Draw or convert a 16×16 icon, preview it on a player, animate it, then save or export
            it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-5 xl:flex-row">
            <div
              className="grid aspect-square w-full max-w-sm shrink-0 select-none overflow-hidden rounded-2xl border-2 border-border bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] bg-[length:16px_16px]"
              style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
              onPointerDown={() => (painting.current = true)}
            >
              {frame.map((cellColor, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`pixel ${index}`}
                  className="border-[0.5px] border-border/25"
                  style={cellColor ? { backgroundColor: cellColor } : undefined}
                  onPointerDown={() => handleCell(index)}
                  onPointerEnter={() => painting.current && tool !== "picker" && paint(index)}
                />
              ))}
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {tools.map((item) => (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>
                      <Button
                        size="icon"
                        variant={tool === item.id ? "default" : "outline"}
                        onClick={() => setTool(item.id)}
                      >
                        <item.icon className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{item.label}</TooltipContent>
                  </Tooltip>
                ))}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="icon" variant="outline" disabled={!history.length} onClick={undo}>
                      <Undo2 className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Undo</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        checkpoint();
                        setFrames((prev) =>
                          prev.map((item, index) => (index === active ? blankFrame() : item)),
                        );
                      }}
                    >
                      <Square className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Clear canvas</TooltipContent>
                </Tooltip>
                <input
                  ref={importRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => void handleImport(event.target.files)}
                />
                <Button size="sm" variant="outline" onClick={() => importRef.current?.click()}>
                  <ImageIcon className="size-4" /> Image → pixels
                </Button>
              </div>

              <div
                className="rounded-2xl border-2 border-dashed border-border p-4 text-center text-xs text-muted-foreground"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void handleImport(event.dataTransfer.files);
                }}
              >
                Drag an image here to convert it into pixel art
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Palette</Label>
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE.map((paletteColor) => (
                    <button
                      key={paletteColor}
                      type="button"
                      aria-label={paletteColor}
                      onClick={() => {
                        setColor(paletteColor);
                        setTool("brush");
                      }}
                      className={`size-6 rounded-md border-2 transition hover:scale-110 ${
                        color === paletteColor ? "border-primary" : "border-border/60"
                      }`}
                      style={{ backgroundColor: paletteColor }}
                    />
                  ))}
                  <input
                    type="color"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                    className="size-6 cursor-pointer rounded-md border-2 border-border/60 bg-transparent p-0"
                    aria-label="Custom color"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-40 flex-1 space-y-1.5">
                  <Label htmlFor="icon-name" className="text-xs">
                    Icon name
                  </Label>
                  <Input
                    id="icon-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>
                <Button onClick={() => void save()} disabled={saving || !name.trim()}>
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  Save to Yoto
                </Button>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-center justify-center rounded-3xl border border-primary/20 bg-primary/10 p-5 xl:w-56">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Monitor className="size-4" /> Live player preview
              </div>
              <div className="rounded-[2rem] border-8 border-primary/20 bg-card p-5 shadow-lg">
                <div className="flex size-32 items-center justify-center rounded-xl border-4 border-border bg-background p-4">
                  <img
                    src={preview}
                    alt="Current icon on the player screen"
                    className="pixel-icon size-full"
                  />
                </div>
                <div className="mx-auto mt-4 h-2 w-14 rounded-full bg-muted" />
              </div>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                16 × 16 pixels · frame {active + 1}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-border/60 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label className="text-xs">Animation frames</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={playing ? "default" : "outline"}
                  onClick={() => setPlaying((value) => !value)}
                  disabled={frames.length < 2}
                >
                  <Play className="size-4" /> {playing ? "Stop" : "Preview"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    checkpoint();
                    setFrames((prev) => [...prev, [...(prev[active] ?? blankFrame())]]);
                    setActive(frames.length);
                  }}
                >
                  <Copy className="size-4" /> Duplicate frame
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    checkpoint();
                    setFrames((prev) => [...prev, blankFrame()]);
                    setActive(frames.length);
                  }}
                >
                  <Plus className="size-4" /> Blank frame
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-48 flex-1 space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Animation speed</span>
                  <span>{fps} frames/sec</span>
                </div>
                <Slider
                  value={[fps]}
                  min={1}
                  max={12}
                  step={1}
                  onValueChange={([value]) => setFps(value ?? 5)}
                />
              </div>
              <Button size="sm" variant="outline" onClick={() => void downloadPng()}>
                <Download className="size-4" /> PNG
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={frames.length < 2}
                onClick={() => void downloadGif()}
              >
                <Download className="size-4" /> Animated GIF
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {frames.map((item, index) => (
                <div key={index} className="relative">
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    className={`flex size-14 items-center justify-center rounded-xl border-2 bg-secondary/60 ${
                      index === active ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <img
                      src={frameToPngDataUrl(item, 4)}
                      alt={`Frame ${index + 1}`}
                      className="pixel-icon size-10"
                    />
                  </button>
                  {frames.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete frame ${index + 1}`}
                      className="absolute -right-1 -top-1 rounded-full bg-destructive p-0.5 text-destructive-foreground"
                      onClick={() => {
                        checkpoint();
                        setFrames((prev) => prev.filter((_, frameIndex) => frameIndex !== index));
                        setActive((current) => Math.max(0, current - (index <= current ? 1 : 0)));
                      }}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {savedRef && (
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ListMusic className="size-4 text-primary" /> Add this icon to a playlist
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Apply your saved icon to every track. You can still change individual tracks later
                in the playlist editor.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Select value={playlistId} onValueChange={setPlaylistId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a playlist" />
                  </SelectTrigger>
                  <SelectContent>
                    {editablePlaylists.map((playlist) => (
                      <SelectItem key={playlist.playlistId} value={playlist.playlistId}>
                        {playlist.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  className="shrink-0"
                  disabled={!playlistId || applying}
                  onClick={() => void applyToPlaylist()}
                >
                  {applying ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ListMusic className="size-4" />
                  )}
                  Apply to all tracks
                </Button>
              </div>
              {playlistData && !editablePlaylists.length && (
                <p className="mt-2 text-xs text-muted-foreground">
                  No editable MYO playlists found.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
