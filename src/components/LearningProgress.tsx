import { Link } from "@tanstack/react-router";
import { Award, GraduationCap } from "lucide-react";
import { COURSES } from "@/lib/courses";

type LearningProgressProps = {
  passed: string[];
  courseProgress: Record<string, number>;
  compact?: boolean;
  courseIds?: string[];
};

export function LearningProgress({
  passed,
  courseProgress,
  compact = false,
  courseIds,
}: LearningProgressProps) {
  const courses = COURSES.filter((course) => !courseIds || courseIds.includes(course.id)).filter(
    (course) => {
      if (!compact) return true;
      return passed.includes(course.id) || (courseProgress[course.id] ?? 0) > 0;
    },
  );

  if (compact && courses.length === 0) {
    return (
      <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">
        尚無可驗證的訓練進度或微證書紀錄。
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {courses.map((course) => {
        const complete = passed.includes(course.id) || (courseProgress[course.id] ?? 0) >= 100;
        const percentage = complete
          ? 100
          : Math.min(100, Math.max(0, courseProgress[course.id] ?? 0));
        const creditedHours = Math.round((course.hours * percentage) / 100);

        return (
          <article key={course.id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold">{course.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  已累積 {creditedHours} / {course.hours} 認列時數
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="text-sm font-bold text-primary">{percentage}%</span>
                {complete ? (
                  <span className="mt-1 flex items-center justify-end gap-1 text-xs font-bold text-emerald-700">
                    <Award className="h-3.5 w-3.5" />
                    已取得微證書
                  </span>
                ) : percentage === 0 ? (
                  <span className="mt-1 block text-xs text-muted-foreground">尚未開始</span>
                ) : null}
              </div>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={`${course.title}課程進度`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage}
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              {complete ? (
                <>
                  <Award className="h-3.5 w-3.5 text-emerald-600" />
                  完訓徽章已解鎖
                </>
              ) : percentage > 0 ? (
                <>
                  <GraduationCap className="h-3.5 w-3.5" />
                  學習中 · {percentage}%
                </>
              ) : (
                <Link className="text-primary hover:underline" to="/athlete/farm">
                  前往訓練農場開始學習
                </Link>
              )}
            </p>
          </article>
        );
      })}
      {!compact && (
        <p className="text-xs leading-5 text-muted-foreground">
          認列時數依課程總時數與已完成單元比例換算，不代表實際觀看時長；通過課程後才會解鎖微證書。
        </p>
      )}
    </div>
  );
}
