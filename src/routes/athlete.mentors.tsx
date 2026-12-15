import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn, Star } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { MENTORS } from "@/lib/mentors";

export const Route = createFileRoute("/athlete/mentors")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "企業教練團｜SecondHalf" },
      { name: "description", content: "預約具備第二專長的退役學長姐與企業導師，諮詢後雙向評鑑。" },
      { property: "og:title", content: "企業教練團｜SecondHalf" },
      { property: "og:description", content: "學長姐導師為你的職涯解惑。" },
    ],
  }),
  component: Mentors,
});

const DAYS = ["10/14 (三)", "10/15 (四)", "10/16 (五)", "10/19 (一)", "10/20 (二)"];
const TIMES = ["10:00", "14:00", "16:00", "19:00", "20:30"];
const BUSY = new Set(["0-1", "1-3", "2-0", "3-2", "4-4", "1-0"]);
const FEEDBACK = ["熱心指導", "精準解決盲點", "敷衍了事"];

function Mentors() {
  const { reviewMentor, reviewed, bookings: booked, bookMentor, showToast } = useStore();
  const [openId, setOpenId] = useState<number | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [review, setReview] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);

  const book = (id: number) => {
    if (!slot) return;
    const [d = 0, t = 0] = slot.split("-").map(Number);
    bookMentor(id, `${DAYS[d]} ${TIMES[t]}`);
    setSlot(null);
    setOpenId(null);
    showToast(`預約成功！${DAYS[d]} ${TIMES[t]}`);
  };

  const submit = () => {
    if (review === null) return;
    reviewMentor(review);
    setReview(null); setStars(0); setTags([]);
    showToast("感謝回饋！已獲得 50 EXP");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-widest text-primary">MENTORSHIP</p>
          <h1 className="page-title text-4xl font-bold md:text-5xl">企業教練團</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost" className="btn-ghost text-sm">
            <Link to="/coach">
              <LogIn className="mr-2 h-4 w-4" />
              教練帳號
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="btn-ghost text-sm"
            disabled={reviewed.includes(1)}
            onClick={() => setReview(1)}
          >
            ⏱ 模擬諮詢結束
          </Button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {MENTORS.map((m) => {
          const open = openId === m.id;
          return (
            <div key={m.id} className={`panel p-6 transition ${open ? "border-primary" : ""}`}>
              <Button variant="ghost" className="h-auto w-full items-start justify-start gap-4 whitespace-normal p-0 text-left" onClick={() => { setOpenId(open ? null : m.id); setSlot(null); }}>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent font-display text-2xl font-bold text-primary">{m.ini}</div>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold">{m.name}</h3>
                  <p className="text-sm text-muted-foreground">{m.past} → <span className="text-foreground">{m.now}</span></p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.tags.map((t) => <span key={t} className="rounded bg-secondary px-2 py-0.5 text-xs">{t}</span>)}
                  </div>
                </div>
              </Button>
              {booked[m.id] && <p className="mt-3 text-sm font-bold text-primary">✓ 已預約：{booked[m.id]}</p>}
              {open && (
                <div className="mt-5 border-t pt-5 animate-in fade-in">
                  <p className="mb-3 text-sm font-semibold">選擇空閒時段</p>
                  <div className="overflow-x-auto">
                    <div className="grid min-w-[420px] grid-cols-5 gap-2">
                      {DAYS.map((d, di) => (
                        <div key={d} className="space-y-2">
                          <div className="text-center text-xs text-muted-foreground">{d}</div>
                          {TIMES.map((t, ti) => {
                            const k = `${di}-${ti}`;
                            const busy = BUSY.has(k);
                            return (
                              <Button variant="ghost" key={k} disabled={busy} onClick={() => setSlot(k)}
                                className={`w-full rounded-md py-1.5 text-xs transition ${busy ? "bg-muted/40 text-muted-foreground line-through" : slot === k ? "bg-primary font-bold text-primary-foreground" : "bg-secondary hover:bg-accent"}`}>
                                {t}
                              </Button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                  <Button variant="ghost" className="btn-primary mt-4 w-full" disabled={!slot} onClick={() => book(m.id)}>確認預約</Button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={review !== null} closable={false}>
        <h2 className="text-3xl font-bold">360° 雙向評鑑</h2>
        <p className="mt-1 text-sm text-muted-foreground">本次與 {MENTORS.find((m) => m.id === review)?.name} 的諮詢已結束，請完成評分。</p>
        <div className="my-6 flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Button variant="ghost" size="icon" key={n} onClick={() => setStars(n)} onMouseEnter={() => setHover(n)} aria-label={`${n} 星`}>
              <Star className={`h-9 w-9 transition ${(hover || stars) >= n ? "fill-gold text-gold" : "text-muted-foreground"}`} />
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {FEEDBACK.map((f) => {
            const on = tags.includes(f);
            return (
              <Button variant="ghost" key={f} onClick={() => setTags(on ? tags.filter((x) => x !== f) : [...tags, f])}
                className={`rounded-full border px-4 py-1.5 text-sm transition ${on ? "border-primary bg-primary/15 text-primary" : "hover:border-primary/60"}`}>
                {f}
              </Button>
            );
          })}
        </div>
        <Button variant="ghost" className="btn-primary mt-6 w-full" disabled={stars === 0} onClick={submit}>
          {stars === 0 ? "請先完成評分" : "提交並獲取 50 EXP"}
        </Button>
      </Modal>
    </div>
  );
}
